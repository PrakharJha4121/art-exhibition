import Link from "next/link"
import { getCatalogue } from "@/lib/catalogue"
import { formatInr } from "@/lib/format"
import { Faq } from "@/components/shop/faq"
import { CollectionSelect } from "@/components/shop/collection-select"

export const dynamic = "force-dynamic"

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ collection?: string; status?: string; q?: string }>
}) {
  const sp = await searchParams
  const c = getCatalogue()
  const collections = await c.listCollections()
  const works = await c.listWorks({
    collection: sp.collection || undefined,
    status: sp.status === "available" ? "available" : undefined,
    search: sp.q || undefined,
  })
  const qs = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams()
    const m = { collection: sp.collection, status: sp.status, q: sp.q, ...patch }
    for (const [k, v] of Object.entries(m)) if (v) p.set(k, v)
    const s = p.toString()
    return "/buy" + (s ? "?" + s : "")
  }
  const availableOnly = sp.status === "available"

  return (
    <>
      <section className="border-b border-[#e5e5e5] px-6 py-12">
        <p className="mono text-xs uppercase text-[#737373]">/ SHOP / ORIGINAL WORKS</p>
        <h1 className="mt-3 text-4xl font-bold md:text-5xl">Buy original artwork</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#737373]">
          Every piece is one of a kind. Add works to your cart and send an order request, or email the artist directly.
        </p>
      </section>

      <section className="relative z-10 flex flex-col gap-3 border-b border-[#e5e5e5] px-4 py-4 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-4 md:px-6">
        <div className="md:hidden">
          <CollectionSelect collections={collections} current={sp.collection} status={sp.status} q={sp.q} />
        </div>
        <div className="hidden flex-wrap gap-2 md:flex">
          <Link href={qs({ collection: undefined })} className={"btn !py-2 mono text-xs " + (!sp.collection ? "btn-primary" : "btn-secondary")}>
            ALL
          </Link>
          {collections.map((x) => (
            <Link key={x.slug} href={qs({ collection: x.slug })} className={"btn !py-2 mono text-xs uppercase " + (sp.collection === x.slug ? "btn-primary" : "btn-secondary")}>
              {x.name}
            </Link>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 md:justify-end md:gap-3">
          {/* Segmented control */}
          <div className="flex shrink-0 border border-[#e5e5e5] p-[2px] text-xs mono">
            <Link href={qs({ status: undefined })} className={"px-3 py-1.5 " + (!availableOnly ? "bg-[#171717] text-white" : "text-[#737373]")}>ALL</Link>
            <Link href={qs({ status: "available" })} className={"px-3 py-1.5 " + (availableOnly ? "bg-[#171717] text-white" : "text-[#737373]")}>AVAILABLE</Link>
          </div>
          <form action="/buy" className="flex flex-1 md:flex-none">
            {sp.collection && <input type="hidden" name="collection" value={sp.collection} />}
            {sp.status && <input type="hidden" name="status" value={sp.status} />}
            <input name="q" defaultValue={sp.q} placeholder="Search title" className="field !w-full !py-2 mono !text-xs md:!w-44" />
          </form>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4">
        {works.map((w) => (
          <Link key={w.id} href={`/buy/${w.id}`} className="card m-[-0.5px] block p-3 md:p-4">
            <div className="hatch relative aspect-[3/4] overflow-hidden border border-[#e5e5e5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.thumb ?? w.image} alt={w.title} loading="lazy" className="h-full w-full object-cover" />
              {w.status === "sold" && <span className="mono absolute left-2 top-2 bg-[#171717] px-2 py-1 text-[10px] text-white">SOLD</span>}
            </div>
            <div className="mt-2.5 flex items-start justify-between gap-2 md:mt-3">
              <h2 className="line-clamp-2 text-xs font-semibold leading-snug md:text-sm">{w.title}</h2>
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-[#e5e5e5] pt-2.5 md:mt-3 md:pt-3">
              <span className="mono text-[10px] text-[#737373] md:text-[11px]">{w.sku}</span>
              <span className="mono text-xs md:text-sm">{formatInr(w.priceInr)}</span>
            </div>
          </Link>
        ))}
        {works.length === 0 && <p className="col-span-full p-12 text-center text-sm text-[#737373]">No works match these filters.</p>}
      </section>

      <section id="faq" className="border-t border-[#e5e5e5]">
        <div className="px-6 py-10">
          <h2 className="text-2xl font-bold">Frequently asked questions</h2>
        </div>
        <Faq />
      </section>
    </>
  )
}
