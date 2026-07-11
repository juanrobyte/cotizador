// utils/mailer.js
const nodemailer = require("nodemailer");

function getTransporter() {
  const {
    MAIL_HOST,
    MAIL_PORT,
    MAIL_SECURE,
    MAIL_USER,
    MAIL_PASS,
  } = process.env;

  if (!MAIL_HOST || !MAIL_PORT || !MAIL_USER || !MAIL_PASS) {
    throw new Error("Faltan variables SMTP en .env (MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS)");
  }

  return nodemailer.createTransport({
    host: MAIL_HOST,
    port: Number(MAIL_PORT),
    secure: String(MAIL_SECURE).toLowerCase() === "true",
    auth: { user: MAIL_USER, pass: MAIL_PASS },
  });
}

async function sendMail({ to, subject, html, attachments = [] }) {
  const transporter = getTransporter();

  const from = process.env.MAIL_FROM || process.env.MAIL_USER;

  const info = await transporter.sendMail({
    from,
    to,
    subject,
    html,
    attachments,
  });

  return info;
}

module.exports = { sendMail };
