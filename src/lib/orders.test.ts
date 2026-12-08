import { describe, it, expect } from "vitest"
import { parseOrderInput } from "./orders"
import { signSession, verifySession, checkPassword } from "./auth"

describe("parseOrderInput", () => {
  const good = { workIds: ["a"], customer: { name: "Asha", email: "a@x.com", phone: "9999999999", address: "12 Road, Pune" } }

  it("accepts a valid order", () => {
    const r = parseOrderInput(good)
    expect(r.ok).toBe(true)
  })
  it("rejects an empty cart", () => {
    expect(parseOrderInput({ ...good, workIds: [] }).ok).toBe(false)
  })
  it("rejects a bad email", () => {
    const r = parseOrderInput({ ...good, customer: { ...good.customer, email: "nope" } })
    expect(r.ok).toBe(false)
  })
  it("rejects missing address", () => {
    expect(parseOrderInput({ ...good, customer: { ...good.customer, address: " " } }).ok).toBe(false)
  })
  it("rejects non-objects", () => {
    expect(parseOrderInput(null).ok).toBe(false)
  })
})

describe("admin session", () => {
  it("verifies a token signed with the same secret", () => {
    const t = signSession("s3cret")
    expect(verifySession(t, "s3cret")).toBe(true)
  })
  it("rejects tampered or foreign tokens", () => {
    const t = signSession("s3cret")
    expect(verifySession(t + "x", "s3cret")).toBe(false)
    expect(verifySession(t, "other")).toBe(false)
    expect(verifySession(undefined, "s3cret")).toBe(false)
  })
  it("checks passwords in constant time and rejects wrong ones", () => {
    expect(checkPassword("abc", "abc")).toBe(true)
    expect(checkPassword("abd", "abc")).toBe(false)
    expect(checkPassword("", "abc")).toBe(false)
  })
})
