import { describe, it, expect } from "vitest"
import { applyPriceOp } from "./bulk"

describe("applyPriceOp", () => {
  it("sets an exact price", () => {
    expect(applyPriceOp(5000, { type: "set", value: 7500 })).toBe(7500)
  })
  it("adjusts by a percentage and rounds to whole rupees", () => {
    expect(applyPriceOp(5000, { type: "percent", value: 10 })).toBe(5500)
    expect(applyPriceOp(999, { type: "percent", value: -15 })).toBe(849)
  })
  it("adds or subtracts an amount", () => {
    expect(applyPriceOp(5000, { type: "add", value: 250 })).toBe(5250)
  })
  it("never goes below zero", () => {
    expect(applyPriceOp(100, { type: "add", value: -500 })).toBe(0)
    expect(applyPriceOp(100, { type: "percent", value: -200 })).toBe(0)
  })
})
