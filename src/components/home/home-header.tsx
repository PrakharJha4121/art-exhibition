import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import { CartBadge } from "@/components/cart/cart-badge"

const links = [
  { href: "/#exhibition", label: "Exhibition" },
  { href: "/#collections", label: "Collections" },
  { href: "/artist", label: "Know the Artist" },
  { href: "/buy", label: "Shop" },
]

export function HomeHeader({ artistName, logo }: { artistName: string; logo?: string }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-black/40 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5 font-display text-xl tracking-wide text-white">
          {logo && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
          )}
          <span>{artistName}</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm text-zinc-300 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="transition hover:text-white">{l.label}</Link>
          ))}
        </nav>
        <Link href="/buy/cart" className="relative flex items-center gap-2 text-sm text-zinc-200 hover:text-white" aria-label="Cart">
          <ShoppingBag size={18} />
          <CartBadge className="absolute -right-3 -top-2 grid h-4 min-w-4 place-items-center bg-white px-1 text-[10px] font-semibold text-black rounded-full" />
        </Link>
      </div>
      <nav className="flex justify-center gap-5 border-t border-white/5 py-2 text-xs text-zinc-300 md:hidden">
        {links.map((l) => (
          <Link key={l.href} href={l.href}>{l.label}</Link>
        ))}
      </nav>
    </header>
  )
}
