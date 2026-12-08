export type PriceOp =
  | { type: "set"; value: number }
  | { type: "percent"; value: number }
  | { type: "add"; value: number }

/** New price in whole rupees, never below zero. */
export function applyPriceOp(price: number, op: PriceOp): number {
  const next =
    op.type === "set" ? op.value : op.type === "percent" ? price * (1 + op.value / 100) : price + op.value
  return Math.max(0, Math.round(next))
}
