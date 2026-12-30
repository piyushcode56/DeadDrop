// Email notifications, sent through Brevo's web API or SMTP. Neither set up? The email is printed in the terminal instead.
import nodemailer from 'nodemailer';

export const appUrl = (path) => `${process.env.APP_URL || 'http://localhost:4100'}${path}`;

// Over HTTPS, for hosts that block the SMTP ports (Render's free plan)
async function sendWithBrevo(to, subject, body) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || '';
  const address = from.match(/<(.+)>/)?.[1] || from; // accepts "Name <a@b.com>" or "a@b.com"
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ sender: { name: 'DeadDrop', email: address }, to: [{ email: to }], subject, textContent: body }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Brevo answered ${res.status}: ${await res.text()}`);
}

// Returns true when the email was handed over; a mail problem never breaks the request
export async function sendMail(to, subject, body) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

  if (!SMTP_HOST && !process.env.BREVO_API_KEY) {
    // Never write emails (they can contain share links) into the logs of a live server
    if (process.argv.includes('--production')) console.warn('Email NOT sent: set BREVO_API_KEY or SMTP_HOST');
    else console.log(`\n--- Email to ${to}: ${subject}\n${body}\n---\n`);
    return false;
  }

  try {
    if (process.env.BREVO_API_KEY) {
      await sendWithBrevo(to, subject, body);
      return true;
    }
    const port = Number(SMTP_PORT) || 587;
    const mailer = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await mailer.sendMail({ from: SMTP_FROM || SMTP_USER, to, subject, text: body });
    return true;
  } catch (err) {
    console.error('Email failed:', err.message);
    return false;
  }
}
