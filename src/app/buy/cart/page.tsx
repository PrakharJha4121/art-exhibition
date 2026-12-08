"use client"

import * as React from "react"
import Link from "next/link"
import { Trash2 } from "lucide-react"
import { useCart } from "@/components/cart/cart-context"
import { formatInr } from "@/lib/format"

export default function CartPage() {
  const { items, remove, clear, total } = useCart()
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState("")
  const [done, setDone] = React.useState<{ orderId: string; totalInr: number } | null>(null)
  const [paymentsOn, setPaymentsOn] = React.useState(false)

  React.useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((s) => setPaymentsOn(!!s.onlinePaymentsEnabled)).catch(() => {})
  }, [])

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError("")
    const f = new FormData(e.currentTarget)
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workIds: items.map((i) => i.id),
        customer: { name: f.get("name"), email: f.get("email"), phone: f.get("phone"), address: f.get("address") },
      }),
    })
    const data = await res.json()
    setBusy(false)
    if (!res.ok) return setError(data.error ?? "Something went wrong")
    setDone(data)
    clear()
  }

  if (done)
    return (
      <section className="px-6 py-20 text-center">
        <p className="mono text-xs text-[#737373]">ORDER REQUEST RECEIVED</p>
        <h1 className="mt-3 text-4xl font-bold">Thank you</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#525252]">
          The artist will contact you shortly to confirm availability, shipping and payment for <span className="mono">{formatInr(done.totalInr)}</span>.
        </p>
        <p className="mono mt-4 text-xs text-[#737373]">REF {done.orderId.slice(0, 8).toUpperCase()}</p>
        <Link href="/buy" className="btn btn-primary mt-8">Continue browsing</Link>
      </section>
    )

  return (
    <section className="grid lg:grid-cols-12">
      <div className="border-b border-[#e5e5e5] lg:col-span-7 lg:border-b-0 lg:border-r">
        <h1 className="px-6 py-8 text-3xl font-bold">Your cart</h1>
        {items.length === 0 && (
          <div className="border-t border-[#e5e5e5] px-6 py-12 text-sm text-[#737373]">
            Your cart is empty. <Link href="/buy" className="underline">Browse the shop</Link>
          </div>
        )}
        {items.map((i) => (
          <div key={i.id} className="flex items-center gap-4 border-t border-[#e5e5e5] px-6 py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.thumb} alt="" className="h-20 w-16 border border-[#e5e5e5] object-cover" />
            <div className="min-w-0 flex-1">
              <Link href={`/buy/${i.id}`} className="block truncate text-sm font-semibold">{i.title}</Link>
              <span className="mono text-[11px] text-[#737373]">{i.sku}</span>
            </div>
            <span className="mono text-sm">{formatInr(i.priceInr)}</span>
            <button onClick={() => remove(i.id)} aria-label={`Remove ${i.title}`} className="p-2 hover:bg-[#fafafa]"><Trash2 size={16} /></button>
          </div>
        ))}
        {items.length > 0 && (
          <div className="flex items-center justify-between border-t border-[#e5e5e5] px-6 py-5">
            <span className="mono text-xs uppercase text-[#737373]">Total</span>
            <span className="mono text-xl">{formatInr(total)}</span>
          </div>
        )}
      </div>

      <form onSubmit={submit} className="space-y-4 p-6 lg:col-span-5">
        <h2 className="text-xl font-bold">Send order request</h2>
        <p className="text-sm text-[#737373]">No payment now. The artist confirms and shares payment details.</p>
        <input name="name" required placeholder="Full name" className="field" autoComplete="name" />
        <input name="email" type="email" required placeholder="Email" className="field" autoComplete="email" />
        <input name="phone" type="tel" required placeholder="Phone (with country code)" className="field" autoComplete="tel" />
        <textarea name="address" required rows={3} placeholder="Shipping address" className="field" autoComplete="street-address" />
        {error && <p role="alert" className="border border-[#171717] p-3 text-sm">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy || items.length === 0}>{busy ? "Sending…" : "Send order request"}</button>
        <button type="button" className="btn btn-secondary w-full" disabled={!paymentsOn || items.length === 0} title={paymentsOn ? "" : "Online payment is not enabled yet"}>
          {paymentsOn ? "Pay online" : "Pay online (coming soon)"}
        </button>
      </form>
    </section>
  )
}
