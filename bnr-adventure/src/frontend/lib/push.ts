// Browser side of web push: turn it on or off for this device. The service worker is public/sw.js;
// the server side is src/backend/services/push.ts.
import { PUSH_ENABLED, VAPID_PUBLIC_KEY } from '@/shared/config/features';
import { createPushSubscription, deletePushSubscription } from '@/frontend/data/client';

export type PushSupport = 'ok' | 'not-configured' | 'unsupported' | 'needs-install';
export type PushState = 'on' | 'off' | 'blocked';

const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/** Whether this device can turn push on, and if not, why. Call in the browser only. */
export function pushSupport(): PushSupport {
  if (!PUSH_ENABLED) return 'not-configured';
  const hasApi = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  if (hasApi) return 'ok';
  // iPhone and iPad offer push only to the app opened from the Home Screen (iOS 16.4 and later).
  return isIos() ? 'needs-install' : 'unsupported';
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration('/');
  return reg ? reg.pushManager.getSubscription() : null;
}

function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = (base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

function sameKey(a: ArrayBuffer | null | undefined, b: Uint8Array): boolean {
  if (!a || a.byteLength !== b.byteLength) return false;
  const x = new Uint8Array(a);
  return x.every((v, i) => v === b[i]);
}

async function saveOnServer(sub: PushSubscription) {
  const json = sub.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) throw new Error('This browser returned an incomplete push subscription.');
  await createPushSubscription({ endpoint: json.endpoint, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } });
}

/**
 * State for this device. When it is on, the subscription is saved again, so the server links this device
 * to whoever is signed in now.
 */
export async function pushState(): Promise<PushState> {
  if (Notification.permission === 'denied') return 'blocked';
  if (Notification.permission !== 'granted') return 'off';
  const sub = await currentSubscription();
  if (!sub) return 'off';
  await saveOnServer(sub).catch(() => {});
  return 'on';
}

/** Asks for permission, subscribes this device, and saves it on the server. Throws a message to show. */
export async function enablePush(): Promise<void> {
  const permission = await Notification.requestPermission();
  if (permission === 'denied') throw new Error('Notifications are blocked for this site. Allow them in your browser’s site settings, then try again.');
  if (permission !== 'granted') throw new Error('Allow notifications when your browser asks, to turn this on.');

  const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
  await navigator.serviceWorker.ready;
  const key = keyBytes(VAPID_PUBLIC_KEY);
  let sub = await reg.pushManager.getSubscription();
  if (sub && !sameKey(sub.options.applicationServerKey, key)) {
    // Made with an older server key: it can no longer receive messages.
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await saveOnServer(sub);
}

/** Stops push on this device. */
export async function disablePush(): Promise<void> {
  const sub = await currentSubscription();
  if (!sub) return;
  await deletePushSubscription(sub.endpoint).catch(() => {});
  await sub.unsubscribe();
}
