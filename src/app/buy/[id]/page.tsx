import Link from "next/link"
import { notFound } from "next/navigation"
import { Mail } from "lucide-react"
import { getCatalogue } from "@/lib/catalogue"
import { formatInr } from "@/lib/format"
import { AddToCart } from "@/components/shop/add-to-cart"
import { ArtworkStage } from "@/components/shop/artwork-stage"
import { Faq } from "@/components/shop/faq"

export const dynamic = "force-dynamic"

export default async function WorkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const c = getCatalogue()
  const work = await c.getWork(id)
  if (!work) notFound()
  const [collections, artist, siblings] = await Promise.all([
    c.listCollections({ includeHidden: true }),
    c.getArtist(),
    c.listWorks({ collection: work.collection }),
  ])
  const collection = collections.find((x) => x.slug === work.collection)
  const related = siblings.filter((w) => w.id !== work.id).slice(0, 3)
  const sold = work.status === "sold"
  const subject = encodeURIComponent(`Inquiry: ${work.title} (${work.sku})`)
  const body = encodeURIComponent(`Hello ${artist.name},\n\nI'm interested in "${work.title}" (SKU ${work.sku}, ${formatInr(work.priceInr)}).\n\nThank you.`)
  const mailto = `mailto:${artist.email}?subject=${subject}&body=${body}`

  const specs: [string, string][] = [
    ["SKU", work.sku],
    ["Collection", collection?.name ?? work.collection],
    ["Medium", work.medium ?? "Painting"],
    ["Dimensions", work.dimensions ?? "—"],
    ["Year", work.year ? String(work.year) : "—"],
    ["Status", sold ? "SOLD" : "AVAILABLE"],
    ["Artist", artist.name],
  ]

  return (
    <>
      <div className="border-b border-[#e5e5e5] px-6 py-4 mono text-xs text-[#737373]">
        <Link href="/buy">SHOP</Link> / <Link href={`/buy?collection=${work.collection}`} className="uppercase">{collection?.name}</Link> / {work.sku}
      </div>

      <section className="grid gap-0 lg:grid-cols-12">
        <div className="border-b border-[#e5e5e5] p-6 lg:col-span-7 lg:border-b-0 lg:border-r">
          <ArtworkStage image={work.image} backdrop={work.thumb ?? work.image} title={work.title} />
        </div>

        <div className="flex flex-col gap-8 p-6 lg:col-span-5">
          <div className="flex gap-2 mono text-xs">
            <span className="border border-[#e5e5e5] px-2 py-1">{sold ? "SOLD" : "IN STOCK · 1 OF 1"}</span>
            <span className="border border-[#e5e5e5] px-2 py-1">{work.sku}</span>
          </div>
          <h1 className="text-4xl font-bold leading-tight md:text-5xl">{work.title}</h1>
          <p className="mono text-2xl">{formatInr(work.priceInr)}</p>
          <p className="text-sm leading-relaxed text-[#525252]">
            Original work from the {collection?.name} collection by {artist.name}. Shipping and payment are confirmed with you after your request.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <AddToCart sold={sold} item={{ id: work.id, sku: work.sku, title: work.title, thumb: work.thumb ?? work.image, priceInr: work.priceInr }} />
            <a href={mailto} className="btn btn-secondary flex-1"><Mail size={16} /> Email inquiry</a>
          </div>
          <Link href="/buy/cart" className="mono text-xs underline">GO TO CART →</Link>
        </div>
      </section>

      <section className="border-t border-[#e5e5e5]">
        <h2 className="px-6 py-8 text-2xl font-bold">Technical specification</h2>
        {specs.map(([k, v]) => (
          <div key={k} className="grid grid-cols-2 gap-2 border-t border-[#e5e5e5] px-6 py-4 hover:bg-[#fafafa] md:grid-cols-4">
            <span className="mono text-xs uppercase text-[#737373]">{k}</span>
            <span className="mono text-sm md:col-span-3">{v}</span>
          </div>
        ))}
      </section>

      {related.length > 0 && (
        <section className="border-t border-[#e5e5e5]">
          <h2 className="px-6 py-8 text-2xl font-bold">More from this collection</h2>
          <div className="grid gap-0 md:grid-cols-3">
            {related.map((w) => (
              <Link key={w.id} href={`/buy/${w.id}`} className="card m-[-0.5px] block p-4">
                <div className="hatch aspect-[3/2] overflow-hidden border border-[#e5e5e5]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.thumb ?? w.image} alt={w.title} className="h-full w-full object-cover" />
                </div>
                <h3 className="mt-3 text-sm font-semibold">{w.title}</h3>
                <p className="mono mt-1 text-[11px] uppercase text-[#737373]">{collection?.name}</p>
                <div className="mt-3 flex items-center justify-between border-t border-[#e5e5e5] pt-3">
                  <span className="mono text-sm">{formatInr(w.priceInr)}</span>
                  <span className="mono text-xs">VIEW →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="border-t border-[#e5e5e5]">
        <h2 className="px-6 py-8 text-2xl font-bold">FAQ</h2>
        <Faq />
      </section>
    </>
  )
}
