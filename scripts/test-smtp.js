const nodemailer = require("nodemailer")

// Read settings from process.env or fallback to command-line argument
const host = process.env.SMTP_HOST || "das131.truehost.cloud"
const port = Number(process.env.SMTP_PORT) || 465
const user = process.env.SMTP_USER || "notifications@bambiproxy.com"
const pass = process.argv[2] || process.env.SMTP_PASS || ""
const sender = process.env.SMTP_SENDER || user
const isSecure = port === 465

console.log("=== Testing Truehost SMTP Connection ===")
console.log(`Host: ${host}`)
console.log(`Port: ${port}`)
console.log(`User: ${user}`)
console.log(`Secure: ${isSecure}`)
console.log(`Password Provided: ${pass ? "YES (length " + pass.length + ")" : "NO"}`)

if (!pass) {
  console.log("\n[INFO] Please enter your password in .env (SMTP_PASS=...) or pass as argument:")
  console.log("node scripts/test-smtp.js \"your_password_here\"\n")
  process.exit(1)
}

const transporter = nodemailer.createTransport({
  host,
  port,
  secure: isSecure,
  auth: {
    user,
    pass,
  },
  tls: {
    rejectUnauthorized: false,
  },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
})

transporter.verify((err, success) => {
  if (err) {
    console.error("\n❌ SMTP Authentication Failed:")
    console.error(err.message)
    process.exit(1)
  }
  console.log("\n✅ SMTP Authentication Successful!")
  console.log("Truehost mail server is connected and ready to send emails.")
  process.exit(0)
})
