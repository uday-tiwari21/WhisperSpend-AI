import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

//console.log('Sending from:', env.GMAIL_USER)
//console.log('only letters:', /^[a-z]{16}$/.test(env.GMAIL_APP_PASSWORD ?? ''))
export async function sendPasswordResetEmail(to: string, link: string) {

  if (!env.GMAIL_USER || !env.GMAIL_APP_PASSWORD) {
    console.log(`Password reset link for ${to}: ${link}`)
    return
  }

  const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
  })

  await transport.sendMail({
    from: `WhisperSpend-ai <${env.GMAIL_USER}>`,
    to,
    subject: 'Reset your WhisperSpend-ai password',
    html: `<p>We received a request to reset your password.</p>
<p><a href="${link}">Choose a new password</a></p>
<p>This link works once and expires in 15 minutes. If you didn't ask for it, ignore this email.</p>`,
  })
}