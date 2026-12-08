"use client"

import { useCart } from "./cart-context"

export function CartBadge({ className }: { className?: string }) {
  const { items } = useCart()
  if (!items.length) return null
  return <span className={className}>{items.length}</span>
}
