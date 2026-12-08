"use client"

import { Check, ShoppingBag } from "lucide-react"
import { useCart, type CartItem } from "@/components/cart/cart-context"

export function AddToCart({ item, sold }: { item: CartItem; sold: boolean }) {
  const { add, has } = useCart()
  const inCart = has(item.id)
  return (
    <button className="btn btn-primary flex-1" disabled={sold || inCart} onClick={() => add(item)}>
      {sold ? "Sold" : inCart ? (<><Check size={16} /> In cart</>) : (<><ShoppingBag size={16} /> Add to cart</>)}
    </button>
  )
}
