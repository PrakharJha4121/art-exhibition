import { NextResponse } from "next/server"
import { getCatalogue } from "@/lib/catalogue"
import { parseOrderInput } from "@/lib/orders"
import { notifyNewOrder } from "@/lib/notify"

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const parsed = parseOrderInput(body)
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const c = getCatalogue()
  try {
    const order = await c.createOrder(parsed.value)
    const works = await Promise.all(order.workIds.map((id) => c.getWork(id)))
    await notifyNewOrder(order, await c.getArtist(), works.map((w) => w?.title ?? ""))
    return NextResponse.json({ ok: true, orderId: order.id, totalInr: order.totalInr })
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not place order" }, { status: 409 })
  }
}
