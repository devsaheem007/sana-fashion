import nodemailer from 'nodemailer';

let transporter;
function getTransporter() {
  if (transporter) return transporter;
  if (process.env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  } else {
    // No SMTP configured: print emails to the console so flows are still testable.
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
}

export async function sendMail({ to, subject, html, text }) {
  try {
    const info = await getTransporter().sendMail({
      from: process.env.EMAIL_FROM || 'Sana Fashion <no-reply@sanafashion.example>',
      to,
      subject,
      html,
      text,
    });
    if (!process.env.SMTP_HOST) {
      console.log(`\n[email -> ${to}] ${subject}\n${text || ''}\n`);
    }
    return info;
  } catch (err) {
    // Email failure must never break the main request.
    console.error('Email failed:', err.message);
  }
}

const wrapHtml = (body) => `
<div style="font-family:Arial,sans-serif;background:#F8F7F3;padding:32px;color:#222">
  <div style="max-width:520px;margin:auto;background:#fff;padding:32px;border:1px solid #E9E3DA">
    <p style="letter-spacing:6px;font-size:18px;margin:0 0 24px"><b>SANA</b> FASHION</p>
    ${body}
  </div>
</div>`;

export const verifyEmail = (to, link) =>
  sendMail({
    to,
    subject: 'Verify your Sana Fashion account',
    text: `Welcome to Sana Fashion. Verify your email: ${link}`,
    html: wrapHtml(`<h2>Welcome to Sana Fashion</h2><p>Please verify your email address.</p><p><a href="${link}" style="background:#111;color:#fff;padding:12px 20px;text-decoration:none">Verify email</a></p>`),
  });

export const resetEmail = (to, link) =>
  sendMail({
    to,
    subject: 'Reset your Sana Fashion password',
    text: `Reset your password (valid 30 minutes): ${link}`,
    html: wrapHtml(`<h2>Reset your password</h2><p>This link is valid for 30 minutes.</p><p><a href="${link}" style="background:#111;color:#fff;padding:12px 20px;text-decoration:none">Choose a new password</a></p>`),
  });

export const orderEmail = (to, order) =>
  sendMail({
    to,
    subject: `Order ${order.orderNumber} received`,
    text: `Thank you for your order ${order.orderNumber}. Total: PKR ${order.total}.`,
    html: wrapHtml(`<h2>Thank you for your order</h2><p>Order <b>${order.orderNumber}</b> total <b>PKR ${order.total.toLocaleString()}</b>.</p>`),
  });
