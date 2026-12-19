// Sends transactional email through Resend's HTTP API (https://resend.com). No SDK needed.
// Env: RESEND_API_KEY, EMAIL_FROM (e.g. "Biyahe ni Ray <no-reply@yourdomain.ph>"), APP_URL.

export const appUrl = () => (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/$/, '');

export async function sendEmail(to: string, subject: string, text: string, html: string): Promise<void> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    // Not configured: print the message so links can still be tested locally.
    console.warn(`[email not configured] To: ${to}\nSubject: ${subject}\n${text}`);
    return;
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, subject, text, html }),
  });
  if (!res.ok) throw new Error(`Email send failed (${res.status}): ${await res.text()}`);
}

const layout = (heading: string, body: string, cta: string, url: string) => `
<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1b241e">
  <p style="font-size:18px;margin:0 0 16px">${heading}</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 24px">${body}</p>
  <a href="${url}" style="display:inline-block;background:#183a2b;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px">${cta}</a>
  <p style="font-size:12px;color:#667068;margin:24px 0 0">If the button doesn't work, open this link: ${url}</p>
</div>`;

export function verifyEmailMessage(name: string, url: string) {
  const body = 'Confirm your email so we can send booking updates and trail advisories.';
  return {
    subject: 'Confirm your email for Biyahe ni Ray',
    text: `Hi ${name},\n\n${body}\n\n${url}\n\nThis link expires in 24 hours.`,
    html: layout(`Hi ${name},`, `${body} This link expires in 24 hours.`, 'Confirm email', url),
  };
}

export function otpMessage(name: string, code: string, minutes: number) {
  return {
    subject: `${code} is your Biyahe ni Ray code`,
    text: `Hi ${name},\n\nYour verification code is ${code}.\n\nIt expires in ${minutes} minutes. If you didn't sign up, ignore this email.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1b241e">
  <p style="font-size:18px;margin:0 0 16px">Hi ${name},</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 20px">Enter this code to confirm your email. It expires in ${minutes} minutes.</p>
  <p style="font-size:34px;letter-spacing:10px;font-weight:700;margin:0 0 24px;color:#183a2b">${code}</p>
  <p style="font-size:12px;color:#667068;margin:0">If you didn't sign up, ignore this email.</p>
</div>`,
  };
}

export function resetPasswordMessage(name: string, url: string) {
  const body = 'Someone asked to reset the password for your account. If it was you, choose a new one below. If not, ignore this email.';
  return {
    subject: 'Reset your Biyahe ni Ray password',
    text: `Hi ${name},\n\n${body}\n\n${url}\n\nThis link expires in 1 hour.`,
    html: layout(`Hi ${name},`, `${body} This link expires in 1 hour.`, 'Choose a new password', url),
  };
}

// --- Notification emails (src/backend/services/notify.ts) ---

/** Escape text for HTML. Titles, trip names and admin-written reasons go into emails. */
export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** One template for every in-app notification that is also emailed. */
export function notificationEmail(name: string, title: string, message: string, url?: string) {
  const settings = `${appUrl()}/settings`;
  const button = url
    ? `<a href="${escapeHtml(url)}" style="display:inline-block;background:#183a2b;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px">Open in Biyahe ni Ray</a>`
    : '';
  return {
    subject: title,
    text: `Hi ${name},\n\n${message}\n\n${url ? `${url}\n\n` : ''}Choose which emails you get: ${settings}`,
    html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;color:#1b241e">
  <p style="font-size:18px;margin:0 0 16px">Hi ${escapeHtml(name)},</p>
  <p style="font-size:16px;font-weight:700;margin:0 0 8px">${escapeHtml(title)}</p>
  <p style="font-size:14px;line-height:1.6;margin:0 0 24px">${escapeHtml(message)}</p>
  ${button}
  <p style="font-size:12px;color:#667068;margin:24px 0 0">Choose which emails you get in <a href="${escapeHtml(settings)}" style="color:#667068">your settings</a>.</p>
</div>`,
  };
}

const BATCH_SIZE = 100; // Resend's limit per batch request

/** Sends many emails with Resend's batch endpoint. Logs failures; never throws. */
export async function sendEmails(list: OutgoingEmail[]): Promise<void> {
  if (!list.length) return;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    for (const m of list) console.warn(`[email not configured] To: ${m.to}\nSubject: ${m.subject}\n${m.text}`);
    return;
  }
  for (let i = 0; i < list.length; i += BATCH_SIZE) {
    if (i) await new Promise((r) => setTimeout(r, 600)); // Resend allows about 2 requests a second
    const chunk = list.slice(i, i + BATCH_SIZE).map((m) => ({ from, ...m }));
    try {
      const res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(chunk),
      });
      if (!res.ok) console.error(`Email batch failed (${res.status}): ${await res.text()}`);
    } catch (err) {
      console.error('Email batch failed:', err);
    }
  }
}
