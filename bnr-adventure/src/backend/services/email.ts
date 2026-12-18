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

export function resetPasswordMessage(name: string, url: string) {
  const body = 'Someone asked to reset the password for your account. If it was you, choose a new one below. If not, ignore this email.';
  return {
    subject: 'Reset your Biyahe ni Ray password',
    text: `Hi ${name},\n\n${body}\n\n${url}\n\nThis link expires in 1 hour.`,
    html: layout(`Hi ${name},`, `${body} This link expires in 1 hour.`, 'Choose a new password', url),
  };
}
