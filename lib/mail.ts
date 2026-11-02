import nodemailer from "nodemailer"
import path from "path"
import fs from "fs"
import crypto from "crypto"
import { getDb } from "./mongodb"

interface SendEmailOptions {
  to: string
  subject: string
  html: string
  text?: string
}

/**
 * Converts HTML content into clean plain text for spam-free multipart/alternative delivery.
 */
function htmlToPlainText(html: string): string {
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*[\/]?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/div>/gi, "\n")
    .replace(/<\/h[1-6]>/gi, "\n\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<\/li>/gi, "\n")
    .replace(/<[^>]+>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export async function sendEmail({ to, subject, html, text }: SendEmailOptions): Promise<boolean> {
  // 1. Fetch environment variables (primary source of truth)
  const envHost = process.env.SMTP_HOST
  const envPort = process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined
  const envUser = process.env.SMTP_USER || process.env.GMAIL_USER
  const envPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD
  const envSender = process.env.SMTP_SENDER || process.env.SMTP_FROM

  // 2. Fallback to database website_settings if any variable is missing
  let smtpSettings: any = null
  try {
    const db = await getDb()
    smtpSettings = await db.collection("website_settings").findOne({})
  } catch (e) {
    console.error("Failed to fetch SMTP settings from DB:", e)
  }

  // Use Truehost credentials as defaults
  const host = envHost || smtpSettings?.smtpHost || "das131.truehost.cloud"
  const port = envPort || (smtpSettings?.smtpPort ? Number(smtpSettings.smtpPort) : 465)
  const user = envUser || smtpSettings?.smtpUser || "notifications@bambiproxy.com"
  const pass = envPass || smtpSettings?.smtpPass || ""
  const sender = envSender || smtpSettings?.smtpSender || user || "notifications@bambiproxy.com"
  const companyName = process.env.COMPANY_NAME || smtpSettings?.companyName || "Bambi Proxy"
  const isSecure = port === 465 || process.env.SMTP_SECURE === "true"

  // 3. Fallback to debug log if password is fully missing
  if (!pass) {
    console.warn("\n=========================================")
    console.warn(`[SMTP WARNING] SMTP_PASS is missing in .env for user "${user}".`)
    console.warn("Please add your Truehost email password in .env (SMTP_PASS=...) to send live emails.")
    console.warn(`To: ${to}`)
    console.warn(`Subject: ${subject}`)
    console.warn("=========================================\n")
    return false
  }

  // 4. Create transporter with Truehost SSL/TLS settings
  try {
    const dynamicTransporter = nodemailer.createTransport({
      host,
      port,
      secure: isSecure,
      auth: {
        user,
        pass,
      },
      tls: {
        rejectUnauthorized: false, // Ensures reliable SSL handshaking on cPanel/Truehost mail servers
      },
      connectionTimeout: 12000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    })

    // Inline CID logo attachment so the logo loads instantly without requiring users to click "show images"
    const logoPath = path.join(process.cwd(), "public", "email-logo.png")
    const hasLogo = fs.existsSync(logoPath)

    const attachments = hasLogo
      ? [
          {
            filename: "bambi-logo.png",
            path: logoPath,
            cid: "bambi-logo",
            contentDisposition: "inline" as const,
          },
        ]
      : []

    // Aligned sender domain for RFC 5322 Message-ID to ensure maximum spam-free deliverability
    const senderDomain = sender.includes("@") ? sender.split("@")[1] : "bambiproxy.com"
    const messageId = `<${Date.now()}.${crypto.randomBytes(6).toString("hex")}@${senderDomain}>`

    const plainTextBody = text || htmlToPlainText(html)

    const mailOptions: nodemailer.SendMailOptions = {
      from: `"${companyName}" <${sender}>`,
      to,
      replyTo: `"${companyName} Support" <${sender}>`,
      subject,
      text: plainTextBody,
      html,
      messageId,
      headers: {
        "X-Mailer": "Bambi Proxy Mail Engine",
        "X-Entity-Ref-ID": crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
        "Auto-Submitted": "auto-generated",
        "X-Auto-Response-Suppress": "All",
        Precedence: "bulk",
      },
      attachments,
    }

    const info = await dynamicTransporter.sendMail(mailOptions)
    console.log(`[SMTP SUCCESS] Email sent to ${to} (Message-ID: ${info.messageId})`)
    return true
  } catch (error: any) {
    console.error(`[SMTP ERROR] Failed to send email to ${to}:`, error?.message || error)
    return false
  }
}

export function getStyledEmailTemplate(
  title: string,
  content: string,
  footerText: string,
  companyName: string = "Bambi Proxy",
  _companyLogoUrl: string = ""
) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${title}</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      line-height: 1.6;
      color: #1F2937;
      background-color: #0B0E14;
      margin: 0;
      padding: 0;
      width: 100% !important;
    }
    .wrapper {
      width: 100%;
      background-color: #0B0E14;
      padding: 36px 12px;
    }
    .card {
      max-width: 540px;
      margin: 0 auto;
      background-color: #FFFFFF;
      border-radius: 18px;
      overflow: hidden;
      border: 1px solid #1E2430;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
    }
    .header-banner {
      background: linear-gradient(180deg, #05070A 0%, #0F131C 100%);
      padding: 28px 20px;
      text-align: center;
      border-bottom: 2px solid #245BDB;
    }
    .logo-img {
      display: block;
      margin: 0 auto;
      max-width: 170px;
      width: 170px;
      height: auto;
    }
    .brand-fallback {
      font-size: 20px;
      font-weight: 800;
      color: #FFFFFF;
      letter-spacing: -0.5px;
      margin-top: 4px;
    }
    .content {
      padding: 32px 28px 24px 28px;
      color: #374151;
      font-size: 15px;
      line-height: 1.6;
      background-color: #FFFFFF;
    }
    .content h2 {
      color: #111827;
      font-size: 21px;
      font-weight: 800;
      margin: 0 0 14px 0;
      letter-spacing: -0.4px;
    }
    .content p {
      color: #4B5563;
      margin: 0 0 14px 0;
    }
    .code-box {
      background: linear-gradient(180deg, #F0F5FF 0%, #F8FAFC 100%);
      border: 1.5px dashed #245BDB;
      border-radius: 14px;
      padding: 22px 16px;
      text-align: center;
      margin: 22px 0;
    }
    .code {
      font-family: -apple-system, BlinkMacSystemFont, 'SFMono-Regular', Consolas, monospace;
      font-size: 38px;
      font-weight: 850;
      color: #245BDB;
      letter-spacing: 8px;
      line-height: 1;
    }
    .code-subtitle {
      font-size: 11px;
      font-weight: 700;
      color: #64748B;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-top: 10px;
    }
    .footer {
      padding: 22px 28px;
      text-align: center;
      background-color: #F9FAFB;
      border-top: 1px solid #E5E7EB;
      font-size: 12px;
      color: #6B7280;
    }
    .footer p {
      margin: 4px 0;
    }
    .footer a {
      color: #245BDB;
      text-decoration: none;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="card">
      <div class="header-banner">
        <!-- Embedded CID logo renders immediately without remote image blocking -->
        <img src="cid:bambi-logo" alt="${companyName}" class="logo-img" />
      </div>
      <div class="content">
        ${content}
      </div>
      <div class="footer">
        <p style="font-weight: 600; color: #374151;">${footerText}</p>
        <p style="color: #9CA3AF; font-size: 11px;">
          This is an official transactional message from <strong>${companyName}</strong>. Never share your verification codes or passwords.
        </p>
        <p style="color: #9CA3AF; font-size: 11px; margin-top: 8px;">
          &copy; ${new Date().getFullYear()} ${companyName} (<a href="https://bambiproxy.com">bambiproxy.com</a>). All rights reserved.
        </p>
      </div>
    </div>
  </div>
</body>
</html>`
}

export async function sendDepositPendingEmail(
  email: string,
  name: string,
  amount: number,
  reference: string
): Promise<boolean> {
  const companyName = process.env.COMPANY_NAME || "Bambi Proxy"

  const content = `
    <h2>Deposit Initiated</h2>
    <p>Hi ${name || "User"},</p>
    <p>A deposit of <strong>KES ${amount.toLocaleString()}</strong> has been initiated for your ${companyName} account. Please verify the details below:</p>
    <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 18px; margin: 18px 0; font-size: 14px;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Reference:</td>
          <td style="font-weight: 700; text-align: right; color: #0F172A;">${reference}</td>
        </tr>
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Amount:</td>
          <td style="font-weight: 700; text-align: right; color: #0F172A;">KES ${amount.toLocaleString()}</td>
        </tr>
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Status:</td>
          <td style="font-weight: 700; text-align: right; color: #F59E0B;">Pending M-Pesa PIN</td>
        </tr>
      </table>
    </div>
    <p>Check your M-Pesa phone for a prompt asking you to enter your secure PIN to complete this payment. If you did not initiate this request, you can ignore the prompt.</p>
  `
  const footerText = "Safe and Secure Payments."
  const html = getStyledEmailTemplate("Deposit Initiated", content, footerText, companyName)

  return await sendEmail({
    to: email,
    subject: `${companyName} - Deposit Initiated (KES ${amount.toLocaleString()})`,
    html,
  })
}

export async function sendDepositSuccessfulEmail(
  email: string,
  name: string,
  amount: number,
  reference: string,
  receiptNumber: string
): Promise<boolean> {
  const companyName = process.env.COMPANY_NAME || "Bambi Proxy"

  const content = `
    <div style="text-align: center; margin-bottom: 18px;">
      <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 50%; color: #FFFFFF; font-size: 22px; font-weight: bold; background-color: #10B981; text-align: center;">✓</div>
    </div>
    <h2>Deposit Successful!</h2>
    <p>Hi ${name || "User"},</p>
    <p>Your deposit has been completed successfully and credited to your wallet balance. Here is your transaction summary:</p>
    <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 18px; margin: 18px 0; font-size: 14px;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Reference:</td>
          <td style="font-weight: 700; text-align: right; color: #0F172A;">${reference}</td>
        </tr>
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Receipt Number:</td>
          <td style="font-weight: 700; text-align: right; color: #0F172A;">${receiptNumber}</td>
        </tr>
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Amount Credited:</td>
          <td style="font-weight: 700; text-align: right; color: #10B981;">KES ${amount.toLocaleString()}</td>
        </tr>
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Status:</td>
          <td style="font-weight: 700; text-align: right; color: #10B981;">Completed</td>
        </tr>
      </table>
    </div>
    <p>You can now use your updated balance to purchase proxies or email accounts directly from your dashboard.</p>
  `
  const footerText = "Thank you for using Bambi Proxy."
  const html = getStyledEmailTemplate("Deposit Successful", content, footerText, companyName)

  return await sendEmail({
    to: email,
    subject: `${companyName} - Deposit Successful (KES ${amount.toLocaleString()})`,
    html,
  })
}

export async function sendDepositFailedEmail(
  email: string,
  name: string,
  amount: number,
  reference: string,
  reason: string
): Promise<boolean> {
  const companyName = process.env.COMPANY_NAME || "Bambi Proxy"

  const content = `
    <div style="text-align: center; margin-bottom: 18px;">
      <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 50%; color: #FFFFFF; font-size: 22px; font-weight: bold; background-color: #EF4444; text-align: center;">✗</div>
    </div>
    <h2>Deposit Failed</h2>
    <p>Hi ${name || "User"},</p>
    <p>We are sorry, but your deposit request of <strong>KES ${amount.toLocaleString()}</strong> has failed. Details of the transaction are below:</p>
    <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 18px; margin: 18px 0; font-size: 14px;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Reference:</td>
          <td style="font-weight: 700; text-align: right; color: #0F172A;">${reference}</td>
        </tr>
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Amount:</td>
          <td style="font-weight: 700; text-align: right; color: #0F172A;">KES ${amount.toLocaleString()}</td>
        </tr>
        <tr>
          <td style="color: #64748B; padding: 5px 0;">Failure Reason:</td>
          <td style="font-weight: 700; text-align: right; color: #EF4444;">${reason || "Transaction cancelled by user or timed out."}</td>
        </tr>
      </table>
    </div>
    <p>No funds were deducted from your M-Pesa account. If funds were deducted, please contact support and provide the reference code above for prompt assistance.</p>
  `
  const footerText = "Need help? Contact Bambi Proxy Support."
  const html = getStyledEmailTemplate("Deposit Failed", content, footerText, companyName)

  return await sendEmail({
    to: email,
    subject: `${companyName} - Deposit Failed (KES ${amount.toLocaleString()})`,
    html,
  })
}

export async function sendTwoFactorCodeEmail(
  email: string,
  code: string,
  name?: string
): Promise<boolean> {
  const companyName = process.env.COMPANY_NAME || "Bambi Proxy"

  const content = `
    <div style="text-align: center; margin-bottom: 18px;">
      <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 50%; color: #FFFFFF; font-size: 22px; font-weight: bold; background-color: #245BDB; text-align: center;">🔒</div>
    </div>
    <h2>Two-Factor Verification Code</h2>
    <p>Hi ${name || "there"},</p>
    <p>A login request was received for your ${companyName} account. Please use the verification code below to complete your login:</p>
    <div class="code-box">
      <div class="code">${code}</div>
      <div class="code-subtitle">Verification Code</div>
    </div>
    <p style="color: #64748B; font-size: 13px; line-height: 1.5;">This verification code is valid for <strong>10 minutes</strong>. Never share this code with anyone. If you did not attempt to log in, please reset your password immediately to protect your account.</p>
  `
  const footerText = "Account Security Notification."
  const html = getStyledEmailTemplate("Your Login Verification Code", content, footerText, companyName)

  return await sendEmail({
    to: email,
    subject: `${code} is your ${companyName} verification code`,
    html,
  })
}

export async function sendRegistrationVerificationEmail(
  email: string,
  code: string,
  name?: string
): Promise<boolean> {
  const companyName = process.env.COMPANY_NAME || "Bambi Proxy"

  const content = `
    <div style="text-align: center; margin-bottom: 18px;">
      <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 50%; color: #FFFFFF; font-size: 22px; font-weight: bold; background-color: #245BDB; text-align: center;">✉</div>
    </div>
    <h2>Verify Your Email Address</h2>
    <p>Hi ${name || "there"},</p>
    <p>Thank you for creating an account with ${companyName}. Please enter or paste the 6-digit verification code below to confirm your email and activate your account:</p>
    <div class="code-box">
      <div class="code">${code}</div>
      <div class="code-subtitle">Activation Code</div>
    </div>
    <p style="color: #64748B; font-size: 13px; line-height: 1.5;">This verification code is valid for <strong>10 minutes</strong>. Never share this code with anyone. If you did not request to create an account, you can safely ignore this email.</p>
  `
  const footerText = "Welcome to Bambi Proxy."
  const html = getStyledEmailTemplate("Verify Your Email Address", content, footerText, companyName)

  return await sendEmail({
    to: email,
    subject: `${code} is your ${companyName} verification code`,
    html,
  })
}
