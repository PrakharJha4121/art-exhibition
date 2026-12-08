import Link from "next/link"
import { ShoppingBag } from "lucide-react"
import { CartBadge } from "@/components/cart/cart-badge"
import { getCatalogue } from "@/lib/catalogue"

export const dynamic = "force-dynamic"

export default async function BuyLayout({ children }: { children: React.ReactNode }) {
  const artist = await getCatalogue().getArtist()
  return (
    <div className="bp">
      <header className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-[1440px] items-center justify-between border-x border-[#e5e5e5] px-6">
          <Link href="/" className="flex items-center gap-3">
            {artist.logo ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={artist.logo} alt="" className="h-10 w-10 shrink-0 !rounded-full object-cover" />
            ) : (
              <span className="block h-8 w-8 bg-[#171717]" />
            )}
            <span className="text-base font-semibold">Jyoti&apos;s Exhibition</span>
          </Link>
          <nav className="hidden gap-8 text-sm font-medium md:flex">
            <Link href="/">Exhibition</Link>
            <Link href="/buy">Shop</Link>
            <Link href="/artist">Artist</Link>
            <Link href="/buy#faq">FAQ</Link>
          </nav>
          <Link href="/buy/cart" className="relative p-2" aria-label="Cart">
            <ShoppingBag size={20} />
            <CartBadge className="mono absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center !rounded-full bg-[#171717] px-1 text-[10px] text-white" />
          </Link>
        </div>
        <nav className="flex justify-center gap-6 border-t border-[#e5e5e5] py-2.5 text-xs font-medium md:hidden">
          <Link href="/">Exhibition</Link>
          <Link href="/buy">Shop</Link>
          <Link href="/artist">Artist</Link>
          <Link href="/buy#faq">FAQ</Link>
        </nav>
      </header>
      <div className="mx-auto max-w-[1440px] border-x border-[#e5e5e5]">{children}</div>
      <footer className="border-t border-[#e5e5e5] py-8 text-center text-xs text-[#737373] mono">
        ORIGINAL ARTWORKS · PRICES IN INR · ORDERS CONFIRMED BY MITHILA ART BY JYOTI
      </footer>
    </div>
  )
}
