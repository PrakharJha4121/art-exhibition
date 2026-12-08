import type { Order, ArtistProfile } from "./catalogue/types"

/** Emails the artist about a new order request. Uses Resend when RESEND_API_KEY is set; otherwise logs. */
export async function notifyNewOrder(order: Order, artist: ArtistProfile, titles: string[]) {
  const text = [
    `New order request ${order.id}`,
    `Works: ${titles.join(", ")}`,
    `Total: INR ${order.totalInr}`,
    `Customer: ${order.customer.name} <${order.customer.email}> ${order.customer.phone}`,
    `Address: ${order.customer.address}`,
  ].join("\n")
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.log("[order] (no RESEND_API_KEY, email skipped)\n" + text)
    return
  }
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.ORDER_FROM_EMAIL ?? "Orders <onboarding@resend.dev>",
        to: [artist.email],
        reply_to: order.customer.email,
        subject: `New order request: ${titles.join(", ").slice(0, 60)}`,
        text,
      }),
    })
  } catch (e) {
    console.error("[order] email failed", e)
  }
}
