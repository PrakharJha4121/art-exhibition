"use client"

import * as React from "react"

export interface CartItem {
  id: string
  sku: string
  title: string
  thumb: string
  priceInr: number
}

interface CartCtx {
  items: CartItem[]
  add: (i: CartItem) => void
  remove: (id: string) => void
  clear: () => void
  has: (id: string) => boolean
  total: number
}

const Ctx = React.createContext<CartCtx | null>(null)
const KEY = "exhibition-cart-v1"

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<CartItem[]>([])
  const loaded = React.useRef(false)

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY)
      if (raw) setItems(JSON.parse(raw))
    } catch {}
    loaded.current = true
  }, [])

  React.useEffect(() => {
    if (loaded.current) localStorage.setItem(KEY, JSON.stringify(items))
  }, [items])

  const value = React.useMemo<CartCtx>(
    () => ({
      items,
      add: (i) => setItems((p) => (p.some((x) => x.id === i.id) ? p : [...p, i])),
      remove: (id) => setItems((p) => p.filter((x) => x.id !== id)),
      clear: () => setItems([]),
      has: (id) => items.some((x) => x.id === id),
      total: items.reduce((s, x) => s + x.priceInr, 0),
    }),
    [items],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useCart() {
  const c = React.useContext(Ctx)
  if (!c) throw new Error("useCart must be used inside CartProvider")
  return c
}
