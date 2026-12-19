// Web push (the browser's own notifications) with VAPID keys. Works in Chrome, Edge, Firefox, Safari on
// Mac, and on iPhone/iPad from the Home Screen app (iOS 16.4+). The service worker is public/sw.js.
// Env: NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY (make both with `npx web-push generate-vapid-keys`),
// VAPID_SUBJECT ("mailto:you@yourdomain.ph"; the address in EMAIL_FROM is used when empty).
// Keep the same keys forever: new keys cut off every device that already turned push on.
import webpush from 'web-push';
import { prisma } from '@/backend/db/prisma';

export interface OutgoingPush {
  userId: string;
  title: string;
  body: string;
  /** Page on this site to open when the notification is clicked. */
  url: string;
  /** Same tag replaces an older notification on the device instead of stacking. */
  tag?: string;
}

function vapidSubject(): string {
  const explicit = process.env.VAPID_SUBJECT?.trim();
  if (explicit) return explicit;
  const from = /<([^>]+)>/.exec(process.env.EMAIL_FROM || '')?.[1] || process.env.EMAIL_FROM?.trim();
  return from && from.includes('@') ? `mailto:${from}` : '';
}

let configuredWith = '';
/** True when the keys are set. Sets up web-push once. */
export function pushConfigured(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = vapidSubject();
  if (!publicKey || !privateKey || !subject) return false;
  const signature = `${publicKey}|${subject}`;
  if (configuredWith !== signature) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    configuredWith = signature;
  }
  return true;
}

/** Runs `work` over `items`, at most `limit` at a time. */
async function inPool<T>(items: T[], limit: number, work: (item: T) => Promise<void>) {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) await work(items[next++]);
  });
  await Promise.all(runners);
}

const MAX_BODY = 500;

/** Sends to every device of each user. Removes devices the push service says are gone. Never throws. */
export async function sendPushes(list: OutgoingPush[]): Promise<void> {
  if (!list.length) return;
  if (!pushConfigured()) {
    if (process.env.NODE_ENV !== 'production') console.warn(`[push not configured] ${list.length} notification(s) skipped`);
    return;
  }
  try {
    const subs = await prisma.pushSubscription.findMany({ where: { userId: { in: [...new Set(list.map((p) => p.userId))] } } });
    if (!subs.length) return;
    const byUser = new Map<string, typeof subs>();
    for (const s of subs) byUser.set(s.userId, [...(byUser.get(s.userId) || []), s]);

    const jobs = list.flatMap((p) => {
      const body = p.body.length > MAX_BODY ? `${p.body.slice(0, MAX_BODY - 1)}…` : p.body;
      const payload = JSON.stringify({ title: p.title, body, url: p.url, tag: p.tag });
      return (byUser.get(p.userId) || []).map((s) => ({ s, payload }));
    });

    const gone: string[] = [];
    await inPool(jobs, 10, async ({ s, payload }) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
          TTL: 24 * 3600, // drop it if the device stays offline for a day
          urgency: 'normal',
        });
      } catch (err: any) {
        if (err?.statusCode === 404 || err?.statusCode === 410) gone.push(s.endpoint);
        else console.error(`Push failed (${err?.statusCode ?? 'network'}):`, err?.body || err?.message || err);
      }
    });
    if (gone.length) await prisma.pushSubscription.deleteMany({ where: { endpoint: { in: gone } } });
  } catch (err) {
    console.error('Push sending failed:', err);
  }
}
