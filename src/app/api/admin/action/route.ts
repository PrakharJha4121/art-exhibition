import { NextResponse } from "next/server"
import { getCatalogue } from "@/lib/catalogue"
import { isAdmin } from "@/lib/admin-guard"
import type { OrderStatus } from "@/lib/catalogue/types"
import { applyPriceOp, type PriceOp } from "@/lib/bulk"
import { notifyNewOrder } from "@/lib/notify"

export const dynamic = "force-dynamic"

const ORDER_STATUSES: OrderStatus[] = ["new", "contacted", "paid", "shipped", "cancelled"]

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const c = getCatalogue()
  const [collections, works, orders, artist, settings] = await Promise.all([
    c.listCollections({ includeHidden: true }),
    c.listWorks({ includeHidden: true }),
    c.listOrders(),
    c.getArtist(),
    c.getSettings(),
  ])
  return NextResponse.json({ collections, works, orders, artist, settings })
}

/** One mutation endpoint; every action requires the admin session. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const c = getCatalogue()
  const a = await req.json().catch(() => null)
  try {
    switch (a?.type) {
      case "updateWork": {
        const { title, priceInr, dimensions, medium, year, status, featured, collection } = a.patch ?? {}
        const patch: Record<string, unknown> = {}
        if (typeof title === "string") patch.title = title
        if (Number.isFinite(priceInr) && priceInr >= 0) patch.priceInr = priceInr
        if (typeof dimensions === "string") patch.dimensions = dimensions
        if (typeof medium === "string") patch.medium = medium
        if (Number.isFinite(year)) patch.year = year
        if (status === "available" || status === "sold") patch.status = status
        if (typeof featured === "boolean") patch.featured = featured
        if (typeof collection === "string") patch.collection = collection
        return NextResponse.json(await c.updateWork(String(a.id), patch))
      }
      case "updateCollection": {
        const { name, visible, order, description } = a.patch ?? {}
        const patch: Record<string, unknown> = {}
        if (typeof name === "string" && name.trim()) patch.name = name.trim()
        if (typeof visible === "boolean") patch.visible = visible
        if (Number.isFinite(order)) patch.order = order
        if (typeof description === "string") patch.description = description
        return NextResponse.json(await c.updateCollection(String(a.slug), patch))
      }
      case "updateArtist": {
        const p = a.patch ?? {}
        const patch: Record<string, string> = {}
        for (const k of ["name", "tagline", "bio", "statement", "email", "phone", "portrait", "logo"])
          if (typeof p[k] === "string") patch[k] = p[k]
        return NextResponse.json(await c.updateArtist(patch))
      }
      case "updateSettings": {
        const p = a.patch ?? {}
        const patch: Record<string, unknown> = {}
        if (typeof p.onlinePaymentsEnabled === "boolean") patch.onlinePaymentsEnabled = p.onlinePaymentsEnabled
        if (p.curation && typeof p.curation === "object") {
          const cur = (await c.getSettings()).curation ?? {}
          const next = { ...cur }
          const strArr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : undefined)
          if ("heroWorkIds" in p.curation) next.heroWorkIds = strArr(p.curation.heroWorkIds) ?? []
          if ("exhibitionWorkIds" in p.curation) next.exhibitionWorkIds = strArr(p.curation.exhibitionWorkIds) ?? []
          if ("artistWorkIds" in p.curation) next.artistWorkIds = strArr(p.curation.artistWorkIds) ?? []
          if (p.curation.folderWorkIds && typeof p.curation.folderWorkIds === "object") {
            const folders = { ...(cur.folderWorkIds ?? {}) }
            for (const [slug, ids] of Object.entries(p.curation.folderWorkIds as Record<string, unknown>)) {
              folders[slug] = strArr(ids) ?? []
            }
            next.folderWorkIds = folders
          }
          patch.curation = next
        }
        return NextResponse.json(await c.updateSettings(patch))
      }
      case "updateOrderStatus":
        if (!ORDER_STATUSES.includes(a.status)) return NextResponse.json({ error: "Bad status" }, { status: 400 })
        return NextResponse.json(await c.updateOrderStatus(String(a.id), a.status))
      case "deleteWork":
        await c.deleteWork(String(a.id))
        return NextResponse.json({ ok: true })
      case "deleteCollection":
        await c.deleteCollection(String(a.slug))
        return NextResponse.json({ ok: true })
      case "deleteOrder":
        await c.deleteOrder(String(a.id))
        return NextResponse.json({ ok: true })
      case "emailOrder": {
        const orders = await c.listOrders()
        const order = orders.find((o) => o.id === String(a.id))
        if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 })
        const works = await Promise.all(order.workIds.map((id) => c.getWork(id)))
        const artist = await c.getArtist()
        const res = await notifyNewOrder(order, artist, works.map((w) => (w ? `${w.title} (${w.sku})` : "(deleted work)")))
        if (!res.ok) return NextResponse.json({ error: res.error }, { status: 502 })
        return NextResponse.json({ ok: true, to: artist.email })
      }
      case "createCollection": {
        const name = String(a.name ?? "").trim()
        if (!name) return NextResponse.json({ error: "Enter a name" }, { status: 400 })
        const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "collection"
        const existing = await c.listCollections({ includeHidden: true })
        const taken = new Set(existing.map((x) => x.slug))
        let slug = base
        for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`
        const order = existing.reduce((m, x) => Math.max(m, x.order), 0) + 1
        return NextResponse.json(await c.createCollection({ slug, name, visible: true, order }))
      }
      case "bulkWorks": {
        const ids: string[] = Array.isArray(a.ids) ? a.ids.map(String) : []
        const op = a.op ?? {}
        if (!ids.length) return NextResponse.json({ error: "Select at least one work" }, { status: 400 })
        for (const id of ids) {
          if (op.type === "delete") await c.deleteWork(id)
          else if (op.type === "price") {
            const w = await c.getWork(id)
            if (w && Number.isFinite(op.price?.value)) await c.updateWork(id, { priceInr: applyPriceOp(w.priceInr, op.price as PriceOp) })
          } else if (op.type === "move") await c.updateWork(id, { collection: String(op.collection) })
          else if (op.type === "status" && (op.status === "available" || op.status === "sold")) await c.updateWork(id, { status: op.status })
          else if (op.type === "feature") await c.updateWork(id, { featured: !!op.featured })
          else return NextResponse.json({ error: "Unknown bulk action" }, { status: 400 })
        }
        return NextResponse.json({ ok: true, count: ids.length })
      }
      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 })
    }
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed" }, { status: 400 })
  }
}
