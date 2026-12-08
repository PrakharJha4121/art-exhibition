import type { Order, ArtistProfile } from "./catalogue/types"

export type NotifyResult = { ok: true } | { ok: false; error: string }

/** Emails the artist about a new order request. Uses Resend when RESEND_API_KEY is set; otherwise logs. */
export async function notifyNewOrder(order: Order, artist: ArtistProfile, titles: string[]): Promise<NotifyResult> {
  const text = [
    `New order request (Ref ${order.id.slice(0, 8).toUpperCase()})`,
    `Works: ${titles.join(", ")}`,
    `Total: INR ${order.totalInr}`,
    `Customer: ${order.customer.name} <${order.customer.email}> ${order.customer.phone}`,
    `Address: ${order.customer.address}`,
  ].join("\n")
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.log("[order] (no RESEND_API_KEY, email skipped)\n" + text)
    return { ok: false, error: "RESEND_API_KEY is not configured" }
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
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
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      const msg = (body as { message?: string }).message ?? `Resend HTTP ${res.status}`
      console.error("[order] email rejected", msg)
      return { ok: false, error: msg }
    }
    return { ok: true }
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Email request failed"
    console.error("[order] email failed", msg)
    return { ok: false, error: msg }
  }
}
