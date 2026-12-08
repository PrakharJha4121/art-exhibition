export type WorkStatus = "available" | "sold"
export type OrderStatus = "new" | "contacted" | "paid" | "shipped" | "cancelled"

export interface Collection {
  slug: string
  name: string
  visible: boolean
  order: number
  description?: string
}

export interface Work {
  id: string
  sku: string
  collection: string
  title: string
  image: string
  thumb?: string
  priceInr: number
  dimensions?: string
  medium?: string
  year?: number
  status: WorkStatus
  featured: boolean
}

export interface ArtistProfile {
  name: string
  tagline: string
  bio: string
  statement: string
  email: string
  phone?: string
  portrait?: string
  logo?: string
}

export interface Customer {
  name: string
  email: string
  phone: string
  address: string
}

export interface Order {
  id: string
  workIds: string[]
  customer: Customer
  totalInr: number
  status: OrderStatus
  createdAt: string
}

export interface Curation {
  heroWorkIds?: string[]
  exhibitionWorkIds?: string[]
  folderWorkIds?: Record<string, string[]>
  artistWorkIds?: string[]
}

export interface Settings {
  onlinePaymentsEnabled: boolean
  curation?: Curation
}

export type NewWork = Pick<Work, "collection" | "title" | "image" | "priceInr"> &
  Partial<Omit<Work, "id" | "sku" | "collection" | "title" | "image" | "priceInr">>

export interface WorkQuery {
  collection?: string
  status?: WorkStatus
  featured?: boolean
  search?: string
  includeHidden?: boolean
}

/** The single seam: every adapter (local, Supabase) implements this. */
export interface Catalogue {
  listCollections(opts?: { includeHidden?: boolean }): Promise<Collection[]>
  createCollection(c: Collection): Promise<Collection>
  updateCollection(slug: string, patch: Partial<Collection>): Promise<Collection>
  /** Fails while the collection still has works; move or delete them first. */
  deleteCollection(slug: string): Promise<void>

  listWorks(q?: WorkQuery): Promise<Work[]>
  getWork(id: string): Promise<Work | null>
  createWork(w: NewWork): Promise<Work>
  updateWork(id: string, patch: Partial<Omit<Work, "id" | "sku">>): Promise<Work>
  deleteWork(id: string): Promise<void>

  getArtist(): Promise<ArtistProfile>
  updateArtist(patch: Partial<ArtistProfile>): Promise<ArtistProfile>

  createOrder(input: { workIds: string[]; customer: Customer }): Promise<Order>
  listOrders(): Promise<Order[]>
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order>
  deleteOrder(id: string): Promise<void>

  getSettings(): Promise<Settings>
  updateSettings(patch: Partial<Settings>): Promise<Settings>
}
