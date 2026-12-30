// Email notifications. No SMTP settings in .env? The email is printed in the terminal instead.
import nodemailer from 'nodemailer';

export const appUrl = (path) => `${process.env.APP_URL || 'http://localhost:4100'}${path}`;

// Returns true when the email was handed over; a mail problem never breaks the request
export async function sendMail(to, subject, body) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;

  if (!SMTP_HOST) {
    // Never write emails (they can contain share links) into the logs of a live server
    if (process.argv.includes('--production')) console.warn('Email NOT sent: set SMTP_HOST in .env');
    else console.log(`\n--- Email to ${to}: ${subject}\n${body}\n---\n`);
    return false;
  }

  try {
    const port = Number(SMTP_PORT) || 587;
    const mailer = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await mailer.sendMail({ from: SMTP_FROM || SMTP_USER, to, subject, text: body });
    return true;
  } catch (err) {
    console.error('Email failed:', err.message);
    return false;
  }
}
