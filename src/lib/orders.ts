import type { Customer } from "./catalogue/types"

export type ParsedOrder =
  | { ok: true; value: { workIds: string[]; customer: Customer } }
  | { ok: false; error: string }

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "")

export function parseOrderInput(input: unknown): ParsedOrder {
  if (!input || typeof input !== "object") return { ok: false, error: "Invalid request" }
  const o = input as { workIds?: unknown; customer?: Record<string, unknown> }
  if (!Array.isArray(o.workIds) || o.workIds.length === 0 || !o.workIds.every((x) => typeof x === "string"))
    return { ok: false, error: "Your cart is empty" }
  const c = o.customer ?? {}
  const customer: Customer = { name: str(c.name), email: str(c.email), phone: str(c.phone), address: str(c.address) }
  if (!customer.name) return { ok: false, error: "Please enter your name" }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) return { ok: false, error: "Please enter a valid email" }
  if (customer.phone.replace(/\D/g, "").length < 7) return { ok: false, error: "Please enter a valid phone number" }
  if (!customer.address) return { ok: false, error: "Please enter your shipping address" }
  return { ok: true, value: { workIds: [...new Set(o.workIds as string[])], customer } }
}
