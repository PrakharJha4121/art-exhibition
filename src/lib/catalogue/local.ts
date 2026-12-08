import { randomUUID } from "node:crypto"
import type {
  ArtistProfile, Catalogue, Collection, NewWork, Order, OrderStatus, Settings, Work,
} from "./types"

const DEFAULT_ARTIST: ArtistProfile = {
  name: "The Artist",
  tagline: "Painter & storyteller",
  bio: "Replace this with the artist's biography from the admin dashboard.",
  statement: "Replace this with the artist's statement.",
  email: "artist@example.com",
}

export interface LocalState {
  collections: Collection[]
  works: Work[]
  orders: Order[]
  artist: ArtistProfile
  settings: Settings
}

export function emptyState(): LocalState {
  return {
    collections: [],
    works: [],
    orders: [],
    artist: { ...DEFAULT_ARTIST },
    settings: { onlinePaymentsEnabled: false },
  }
}

/** In-memory adapter; `persist` lets a file-backed wrapper save after each write. */
export function createLocalCatalogue(
  state: LocalState = emptyState(),
  persist: (s: LocalState) => void = () => {},
): Catalogue {
  const hiddenSlugs = () => new Set(state.collections.filter((c) => !c.visible).map((c) => c.slug))
  const save = () => persist(state)
  const sku = () => "ART-" + randomUUID().slice(0, 8).toUpperCase()

  return {
    async listCollections({ includeHidden = false } = {}) {
      return state.collections
        .filter((c) => includeHidden || c.visible)
        .sort((a, b) => a.order - b.order)
        .map((c) => ({ ...c }))
    },
    async createCollection(c) {
      state.collections.push({ ...c })
      save()
      return { ...c }
    },
    async updateCollection(slug, patch) {
      const c = state.collections.find((x) => x.slug === slug)
      if (!c) throw new Error(`Collection not found: ${slug}`)
      Object.assign(c, patch)
      save()
      return { ...c }
    },
    async deleteCollection(slug) {
      if (state.works.some((w) => w.collection === slug)) throw new Error("This collection still has works. Move or delete them first.")
      const i = state.collections.findIndex((x) => x.slug === slug)
      if (i < 0) throw new Error(`Collection not found: ${slug}`)
      state.collections.splice(i, 1)
      save()
    },

    async listWorks(q = {}) {
      const hidden = q.includeHidden ? new Set<string>() : hiddenSlugs()
      const term = q.search?.toLowerCase()
      return state.works
        .filter((w) => !hidden.has(w.collection))
        .filter((w) => q.collection === undefined || w.collection === q.collection)
        .filter((w) => q.status === undefined || w.status === q.status)
        .filter((w) => q.featured === undefined || w.featured === q.featured)
        .filter((w) => !term || w.title.toLowerCase().includes(term))
        .map((w) => ({ ...w }))
    },
    async getWork(id) {
      const w = state.works.find((x) => x.id === id)
      return w ? { ...w } : null
    },
    async createWork(input: NewWork) {
      const w: Work = { status: "available", featured: false, ...input, id: randomUUID(), sku: sku() }
      state.works.push(w)
      save()
      return { ...w }
    },
    async updateWork(id, patch) {
      const w = state.works.find((x) => x.id === id)
      if (!w) throw new Error(`Work not found: ${id}`)
      Object.assign(w, patch)
      save()
      return { ...w }
    },
    async deleteWork(id) {
      const i = state.works.findIndex((x) => x.id === id)
      if (i < 0) throw new Error(`Work not found: ${id}`)
      state.works.splice(i, 1)
      save()
    },

    async getArtist() {
      return { ...state.artist }
    },
    async updateArtist(patch) {
      Object.assign(state.artist, patch)
      save()
      return { ...state.artist }
    },

    async createOrder({ workIds, customer }) {
      const works = workIds.map((id) => state.works.find((w) => w.id === id))
      for (const w of works) {
        if (!w) throw new Error("Work not found")
        if (w.status !== "available") throw new Error(`"${w.title}" is not available`)
      }
      const order: Order = {
        id: randomUUID(),
        workIds: [...workIds],
        customer: { ...customer },
        totalInr: works.reduce((s, w) => s + (w as Work).priceInr, 0),
        status: "new",
        createdAt: new Date().toISOString(),
      }
      state.orders.push(order)
      save()
      return { ...order }
    },
    async listOrders() {
      return [...state.orders].reverse().map((o) => ({ ...o }))
    },
    async updateOrderStatus(id, status: OrderStatus) {
      const o = state.orders.find((x) => x.id === id)
      if (!o) throw new Error(`Order not found: ${id}`)
      o.status = status
      save()
      return { ...o }
    },
    async deleteOrder(id) {
      const i = state.orders.findIndex((x) => x.id === id)
      if (i < 0) throw new Error(`Order not found: ${id}`)
      state.orders.splice(i, 1)
      save()
    },

    async getSettings() {
      return { ...state.settings }
    },
    async updateSettings(patch) {
      Object.assign(state.settings, patch)
      save()
      return { ...state.settings }
    },
  }
}
