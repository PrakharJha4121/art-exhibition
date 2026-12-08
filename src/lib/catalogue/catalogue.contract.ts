import { describe, it, expect, beforeEach } from "vitest"
import type { Catalogue } from "./types"

/** Contract suite: run against every Catalogue adapter. */
export function catalogueContract(name: string, make: () => Promise<Catalogue>) {
  describe(`Catalogue contract: ${name}`, () => {
    let c: Catalogue

    beforeEach(async () => {
      c = await make()
      await c.createCollection({ slug: "blue", name: "Blue", visible: true, order: 2 })
      await c.createCollection({ slug: "red", name: "Red", visible: true, order: 1 })
      await c.createCollection({ slug: "hidden", name: "Hidden", visible: false, order: 3 })
    })

    it("lists only visible collections by order for the public", async () => {
      const list = await c.listCollections()
      expect(list.map((x) => x.slug)).toEqual(["red", "blue"])
    })

    it("lists hidden collections too when includeHidden is set", async () => {
      const list = await c.listCollections({ includeHidden: true })
      expect(list.map((x) => x.slug)).toEqual(["red", "blue", "hidden"])
    })

    it("creates a work with a generated SKU and defaults", async () => {
      const w = await c.createWork({ collection: "red", title: "Dawn", image: "/a.webp", priceInr: 5000 })
      expect(w.id).toBeTruthy()
      expect(w.sku).toMatch(/^[A-Z0-9-]+$/)
      expect(w.status).toBe("available")
      expect(w.featured).toBe(false)
      expect((await c.getWork(w.id))?.title).toBe("Dawn")
    })

    it("filters works by collection, status and featured", async () => {
      const a = await c.createWork({ collection: "red", title: "A", image: "/a.webp", priceInr: 1 })
      await c.createWork({ collection: "blue", title: "B", image: "/b.webp", priceInr: 2 })
      await c.updateWork(a.id, { status: "sold", featured: true })
      expect((await c.listWorks({ collection: "red" })).map((w) => w.title)).toEqual(["A"])
      expect((await c.listWorks({ status: "available" })).map((w) => w.title)).toEqual(["B"])
      expect((await c.listWorks({ featured: true })).map((w) => w.title)).toEqual(["A"])
    })

    it("searches works by title text, case-insensitively", async () => {
      await c.createWork({ collection: "red", title: "Evening Lake", image: "/a.webp", priceInr: 1 })
      await c.createWork({ collection: "red", title: "Mountain", image: "/b.webp", priceInr: 1 })
      expect((await c.listWorks({ search: "lake" })).map((w) => w.title)).toEqual(["Evening Lake"])
    })

    it("hides works in hidden collections from public listing", async () => {
      await c.createWork({ collection: "hidden", title: "Secret", image: "/s.webp", priceInr: 1 })
      expect(await c.listWorks({})).toEqual([])
      expect(await c.listWorks({ includeHidden: true })).toHaveLength(1)
    })

    it("creates an order, rejects sold works, and updates status", async () => {
      const a = await c.createWork({ collection: "red", title: "A", image: "/a.webp", priceInr: 100 })
      const o = await c.createOrder({
        workIds: [a.id],
        customer: { name: "Asha", email: "a@x.com", phone: "999", address: "Pune" },
      })
      expect(o.status).toBe("new")
      expect(o.totalInr).toBe(100)
      const updated = await c.updateOrderStatus(o.id, "contacted")
      expect(updated.status).toBe("contacted")
      expect((await c.listOrders()).map((x) => x.id)).toEqual([o.id])

      await c.updateWork(a.id, { status: "sold" })
      await expect(
        c.createOrder({ workIds: [a.id], customer: { name: "B", email: "b@x.com", phone: "1", address: "x" } }),
      ).rejects.toThrow(/not available/i)
    })

    it("deletes a work, and errors on an unknown id", async () => {
      const a = await c.createWork({ collection: "red", title: "A", image: "/a.webp", priceInr: 1 })
      await c.deleteWork(a.id)
      expect(await c.getWork(a.id)).toBeNull()
      await expect(c.deleteWork(a.id)).rejects.toThrow()
    })

    it("only deletes a collection once it has no works", async () => {
      const a = await c.createWork({ collection: "red", title: "A", image: "/a.webp", priceInr: 1 })
      await expect(c.deleteCollection("red")).rejects.toThrow(/works/i)
      await c.deleteWork(a.id)
      await c.deleteCollection("red")
      expect((await c.listCollections({ includeHidden: true })).map((x) => x.slug)).toEqual(["blue", "hidden"])
    })

    it("deletes an order", async () => {
      const a = await c.createWork({ collection: "red", title: "A", image: "/a.webp", priceInr: 1 })
      const o = await c.createOrder({ workIds: [a.id], customer: { name: "A", email: "a@x.com", phone: "9999999", address: "x" } })
      await c.deleteOrder(o.id)
      expect(await c.listOrders()).toEqual([])
    })

    it("stores and updates the artist profile and settings", async () => {
      await c.updateArtist({ name: "New Name" })
      expect((await c.getArtist()).name).toBe("New Name")
      expect((await c.getSettings()).onlinePaymentsEnabled).toBe(false)
      await c.updateSettings({ onlinePaymentsEnabled: true })
      expect((await c.getSettings()).onlinePaymentsEnabled).toBe(true)
    })
  })
}
