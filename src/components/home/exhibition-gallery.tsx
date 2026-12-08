"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { CircularGallery, type GalleryItem } from "@/components/ui/circular-gallery"

export interface ExhibitionSlide extends GalleryItem {
  id: string
  priceLabel: string
}

export function ExhibitionGallery({ items }: { items: ExhibitionSlide[] }) {
  const [radius, setRadius] = React.useState(620)
  React.useEffect(() => {
    const fit = () => setRadius(window.innerWidth < 640 ? 420 : 620)
    fit()
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [])

  const [manualOffset, setManualOffset] = React.useState(0)
  const stepAngle = items.length > 0 ? 360 / items.length : 36
  const rotateBy = (dir: number) => setManualOffset((prev) => prev + dir * stepAngle)

  const railRef = React.useRef<HTMLDivElement | null>(null)
  const [activeIdx, setActiveIdx] = React.useState(0)

  const scrollMobileTo = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, nextIdx))
    setActiveIdx(clamped)
    const rail = railRef.current
    if (!rail) return
    const child = rail.children[clamped] as HTMLElement | undefined
    child?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" })
  }

  return (
    <div id="exhibition" className="scroll-mt-24">
      {/* DESKTOP — 3D Circular Gallery + Left/Right arrow controls (normal scroll height, no scroll trap) */}
      <section className="desktop-only relative h-screen bg-black">
        <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden">
          <div className="absolute top-24 z-10 text-center">
            <h2 className="font-display text-4xl text-white sm:text-5xl">The Exhibition</h2>
          </div>

          <button
            type="button"
            onClick={() => rotateBy(1)}
            aria-label="Rotate gallery left"
            className="absolute left-6 top-1/2 z-20 grid h-12 w-12 -translate-y-1/2 place-items-center border border-white/25 bg-black/60 text-white backdrop-blur transition hover:border-white hover:bg-white hover:text-black"
          >
            <ChevronLeft size={22} />
          </button>

          <button
            type="button"
            onClick={() => rotateBy(-1)}
            aria-label="Rotate gallery right"
            className="absolute right-6 top-1/2 z-20 grid h-12 w-12 -translate-y-1/2 place-items-center border border-white/25 bg-black/60 text-white backdrop-blur transition hover:border-white hover:bg-white hover:text-black"
          >
            <ChevronRight size={22} />
          </button>

          <div className="h-full w-full">
            <CircularGallery items={items} radius={radius} manualOffset={manualOffset} />
          </div>
        </div>
      </section>

      {/* MOBILE (phones only) — swipeable horizontal exhibition strip with arrows */}
      <section className="mobile-only border-t border-white/10 bg-black py-14">
        <div className="flex items-end justify-between px-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.35em] text-zinc-400">Highlights</p>
            <h2 className="mt-1 font-display text-3xl text-white">The Exhibition</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollMobileTo(activeIdx - 1)}
              disabled={activeIdx === 0}
              aria-label="Previous highlight"
              className="grid h-10 w-10 place-items-center border border-white/25 text-white disabled:opacity-30"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollMobileTo(activeIdx + 1)}
              disabled={activeIdx >= items.length - 1}
              aria-label="Next highlight"
              className="grid h-10 w-10 place-items-center border border-white/25 text-white disabled:opacity-30"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div
          ref={railRef}
          onScroll={(e) => {
            const el = e.currentTarget
            const idx = Math.round(el.scrollLeft / (el.clientWidth * 0.78))
            if (idx !== activeIdx && idx >= 0 && idx < items.length) setActiveIdx(idx)
          }}
          className="mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/buy/${item.id}`}
              className="w-[78vw] shrink-0 snap-center border border-white/15 bg-zinc-950"
            >
              <div className="aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.photo.url} alt={item.photo.text} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="p-4">
                <p className="truncate text-base font-medium text-white">{item.common}</p>
                <div className="mt-1 flex items-center justify-between text-xs text-zinc-400">
                  <span>{item.binomial}</span>
                  <span className="font-mono text-zinc-200">{item.priceLabel}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
