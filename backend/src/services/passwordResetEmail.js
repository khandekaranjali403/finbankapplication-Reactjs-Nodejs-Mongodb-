import nodemailer from 'nodemailer'

export function isEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM)
}

export async function sendPasswordResetEmail(email, token) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  })
  const resetUrl = new URL('/', process.env.CLIENT_URL || 'http://localhost:5173')
  resetUrl.searchParams.set('resetToken', token)

  await transporter.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject: 'Reset your Finabank password',
    text: `Use this link to reset your Finabank password. It expires in 15 minutes:\n\n${resetUrl}`,
    html: `<p>Use the link below to reset your Finabank password. It expires in 15 minutes.</p><p><a href="${resetUrl}">Reset password</a></p>`,
  })
}
