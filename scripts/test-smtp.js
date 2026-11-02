const fs = require("fs")
const path = require("path")

// Read .env
const envPath = path.join(__dirname, "..", ".env")
let env = {}
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf8")
  content.split("\n").forEach((line) => {
    const trimmed = line.trim()
    if (trimmed && !trimmed.startsWith("#")) {
      const idx = trimmed.indexOf("=")
      if (idx !== -1) {
        const k = trimmed.slice(0, idx).trim()
        const v = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "")
        env[k] = v
      }
    }
  })
}

const apiKey = process.env.RESEND_API_KEY || env.RESEND_API_KEY || env.SMTP_PASS
const targetEmail = process.argv[2] || "patrickkirui413@gmail.com"
const sender = env.SMTP_SENDER || "notifications@bambiproxy.com"
const companyName = env.COMPANY_NAME || "Bambi Proxy"

console.log("=== Testing Resend Transactional Email Delivery ===")
console.log(`API Key: ${apiKey ? apiKey.slice(0, 7) + "..." : "MISSING"}`)
console.log(`Sender: ${companyName} <${sender}>`)
console.log(`Recipient: ${targetEmail}`)

if (!apiKey) {
  console.error("❌ Error: RESEND_API_KEY is not defined in .env")
  process.exit(1)
}

fetch("https://api.resend.com/emails", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    from: `${companyName} <${sender}>`,
    to: [targetEmail],
    subject: `948201 is your ${companyName} verification code`,
    html: `
      <div style="font-family: sans-serif; background-color: #0B0E14; padding: 30px;">
        <div style="background-color: #ffffff; border-radius: 14px; max-width: 500px; margin: 0 auto; padding: 24px;">
          <img src="https://www.bambiproxy.com/email-logo.png" style="display:block;margin:0 auto 20px;max-width:160px;" alt="${companyName}" />
          <h2 style="color: #111827; text-align: center;">Verify Your Email Address</h2>
          <p style="color: #4B5563; text-align: center;">Use the code below to complete your setup on ${companyName}:</p>
          <div style="text-align: center; margin: 20px 0; background: #F0F5FF; border: 1.5px dashed #245BDB; border-radius: 10px; padding: 15px;">
            <span style="font-size: 32px; font-weight: 800; letter-spacing: 6px; color: #245BDB;">948201</span>
          </div>
          <p style="font-size: 12px; color: #9CA3AF; text-align: center;">&copy; ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
        </div>
      </div>
    `,
  }),
})
  .then(async (res) => {
    const data = await res.json()
    if (res.ok) {
      console.log("\n✅ Email successfully dispatched via Resend REST API!")
      console.log("Resend Message ID:", data.id)
      process.exit(0)
    } else {
      console.error(`\n❌ Resend returned HTTP ${res.status}:`, data.message || data)
      process.exit(1)
    }
  })
  .catch((err) => {
    console.error("\n❌ Network Error:", err.message)
    process.exit(1)
  })
