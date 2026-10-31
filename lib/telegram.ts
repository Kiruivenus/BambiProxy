import { getDb } from "./mongodb"

export async function sendTelegramAlert(message: string): Promise<boolean> {
  try {
    const db = await getDb()
    const settings = await db.collection("website_settings").findOne({})

    const botToken = settings?.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN
    const chatId = settings?.telegramChatId || process.env.TELEGRAM_CHAT_ID

    if (!botToken || !chatId) {
      return false
    }

    const url = `https://api.telegram.org/bot${botToken}/sendMessage`
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    })

    if (!response.ok) {
      const errText = await response.text()
      console.error("[Telegram Alert] Failed to send:", errText)
      return false
    }

    return true
  } catch (error) {
    console.error("[Telegram Alert] Error:", error)
    return false
  }
}

export async function checkAndNotifyLowStock(country: string, category: string = "residential") {
  try {
    const db = await getDb()
    const categoryFilter: any =
      category === "static_isp"
        ? { category: "static_isp" }
        : { $or: [{ category: "residential" }, { category: { $exists: false } }, { category: null }] }

    const remaining = await db.collection("proxies").countDocuments({
      country,
      ...categoryFilter,
      isActive: true,
      status: { $nin: ["expired", "dead"] },
      expiresAt: { $gt: new Date() },
      $expr: { $lt: ["$currentUsage", "$maxUsage"] },
    })

    if (remaining <= 5) {
      await sendTelegramAlert(
        `⚠️ <b>BAMBI PROXY — LOW INVENTORY ALERT</b>\n\n` +
          `<b>Category:</b> ${category === "static_isp" ? "Static ISP" : "Residential"}\n` +
          `<b>Country:</b> ${country}\n` +
          `<b>Remaining Stock:</b> ${remaining} proxy(s)\n\n` +
          `Please upload fresh inventory via the Admin Dashboard.`
      )
    }
  } catch (err) {
    console.error("[Low Stock Check] Error:", err)
  }
}

