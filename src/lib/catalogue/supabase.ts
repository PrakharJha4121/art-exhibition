import { createClient, type SupabaseClient } from "@supabase/supabase-js"
import type {
  ArtistProfile, Catalogue, Collection, Order, OrderStatus, Settings, Work, WorkQuery,
} from "./types"

const DEFAULT_ARTIST: ArtistProfile = {
  name: "The Artist",
  tagline: "Painter & storyteller",
  bio: "Replace this with the artist's biography from the admin dashboard.",
  statement: "Replace this with the artist's statement.",
  email: "artist@example.com",
}

type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any

const toWork = (r: Row): Work => ({
  id: r.id, sku: r.sku, collection: r.collection, title: r.title, image: r.image,
  thumb: r.thumb ?? undefined, priceInr: r.price_inr, dimensions: r.dimensions ?? undefined,
  medium: r.medium ?? undefined, year: r.year ?? undefined, status: r.status, featured: r.featured,
})
const fromWork = (w: Partial<Work>): Row => {
  const m: Row = {}
  if (w.sku !== undefined) m.sku = w.sku
  if (w.collection !== undefined) m.collection = w.collection
  if (w.title !== undefined) m.title = w.title
  if (w.image !== undefined) m.image = w.image
  if (w.thumb !== undefined) m.thumb = w.thumb
  if (w.priceInr !== undefined) m.price_inr = w.priceInr
  if (w.dimensions !== undefined) m.dimensions = w.dimensions
  if (w.medium !== undefined) m.medium = w.medium
  if (w.year !== undefined) m.year = w.year
  if (w.status !== undefined) m.status = w.status
  if (w.featured !== undefined) m.featured = w.featured
  return m
}
const toCollection = (r: Row): Collection => ({ slug: r.slug, name: r.name, visible: r.visible, order: r.order, description: r.description ?? undefined })
const toOrder = (r: Row): Order => ({ id: r.id, workIds: r.work_ids, customer: r.customer, totalInr: r.total_inr, status: r.status, createdAt: r.created_at })

function ok<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

export function createSupabaseCatalogue(db: SupabaseClient): Catalogue {
  const hiddenSlugs = async () => ok(await db.from("collections").select("slug").eq("visible", false)).map((r: Row) => r.slug as string)

  return {
    async listCollections({ includeHidden = false } = {}) {
      let q = db.from("collections").select("*").order("order")
      if (!includeHidden) q = q.eq("visible", true)
      return ok(await q).map(toCollection)
    },
    async createCollection(c) {
      return toCollection(ok(await db.from("collections").insert(c).select().single()))
    },
    async updateCollection(slug, patch) {
      return toCollection(ok(await db.from("collections").update(patch).eq("slug", slug).select().single()))
    },
    async deleteCollection(slug) {
      const n = ok<Row[]>(await db.from("works").select("id").eq("collection", slug).limit(1))
      if (n.length) throw new Error("This collection still has works. Move or delete them first.")
      ok(await db.from("collections").delete().eq("slug", slug))
    },

    async listWorks(q: WorkQuery = {}) {
      let query = db.from("works").select("*").order("sku").range(0, 9999)
      if (q.collection) query = query.eq("collection", q.collection)
      if (q.status) query = query.eq("status", q.status)
      if (q.featured !== undefined) query = query.eq("featured", q.featured)
      if (q.search) query = query.ilike("title", `%${q.search.replace(/[%_]/g, "")}%`)
      if (!q.includeHidden) {
        const hidden = await hiddenSlugs()
        if (hidden.length) query = query.not("collection", "in", `(${hidden.map((h: string) => `"${h}"`).join(",")})`)
      }
      return ok(await query).map(toWork)
    },
    async getWork(id) {
      const r = ok(await db.from("works").select("*").eq("id", id).maybeSingle())
      return r ? toWork(r) : null
    },
    async createWork(w) {
      const sku = "ART-" + crypto.randomUUID().slice(0, 8).toUpperCase()
      return toWork(ok(await db.from("works").insert({ status: "available", featured: false, ...fromWork(w), sku }).select().single()))
    },
    async updateWork(id, patch) {
      return toWork(ok(await db.from("works").update(fromWork(patch)).eq("id", id).select().single()))
    },
    async deleteWork(id) {
      ok(await db.from("works").delete().eq("id", id))
    },

    async getArtist() {
      const r = ok<Row | null>(await db.from("artist").select("data").eq("id", 1).maybeSingle())
      return { ...DEFAULT_ARTIST, ...(r?.data ?? {}) }
    },
    async updateArtist(patch) {
      const next = { ...(await this.getArtist()), ...patch }
      ok(await db.from("artist").upsert({ id: 1, data: next }))
      return next
    },

    async createOrder({ workIds, customer }) {
      const works = ok(await db.from("works").select("*").in("id", workIds)).map(toWork)
      if (works.length !== workIds.length) throw new Error("Work not found")
      for (const w of works) if (w.status !== "available") throw new Error(`"${w.title}" is not available`)
      const total = works.reduce((s: number, w: Work) => s + w.priceInr, 0)
      return toOrder(ok(await db.from("orders").insert({ work_ids: workIds, customer, total_inr: total }).select().single()))
    },
    async listOrders() {
      return ok(await db.from("orders").select("*").order("created_at", { ascending: false })).map(toOrder)
    },
    async updateOrderStatus(id, status: OrderStatus) {
      return toOrder(ok(await db.from("orders").update({ status }).eq("id", id).select().single()))
    },
    async deleteOrder(id) {
      ok(await db.from("orders").delete().eq("id", id))
    },

    async getSettings() {
      const r = ok<Row | null>(await db.from("settings").select("data").eq("id", 1).maybeSingle())
      return { onlinePaymentsEnabled: false, ...(r?.data ?? {}) } as Settings
    },
    async updateSettings(patch) {
      const next = { ...(await this.getSettings()), ...patch }
      ok(await db.from("settings").upsert({ id: 1, data: next }))
      return next
    },
  }
}

export function supabaseFromEnv(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null
}

