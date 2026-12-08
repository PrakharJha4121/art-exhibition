"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { FrostedFolderLookbook, type FolderSheet } from "@/components/ui/frosted-folder-lookbook"

export interface ShelfSheet extends FolderSheet {
  id: string
}

export interface Shelf {
  slug: string
  name: string
  count: number
  sheets: ShelfSheet[]
}

const TINTS = ["#62c8d4", "#d49a62", "#a98bd6", "#7bd68b", "#d66b8a", "#6b9bd6", "#d6c862", "#8fa3b0"]

export function FolderShelf({ shelves }: { shelves: Shelf[] }) {
  const [i, setI] = React.useState(0)
  const s = shelves[i]
  if (!s) return null

  const step = (d: number) => setI((prev) => (prev + d + shelves.length) % shelves.length)

  return (
    <section id="collections" className="scroll-mt-28 bg-[#090a08] pb-10 pt-24">
      {/* DESKTOP — exact original FrostedFolderLookbook experience */}
      <div className="desktop-only">
        <div className="mx-auto max-w-6xl px-5 text-center">
          <h2 className="font-display text-4xl text-white sm:text-5xl">The Collections</h2>
          <p className="mt-2 text-sm text-zinc-400">Choose a collection, then open the file.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Collections">
            {shelves.map((x, idx) => (
              <button
                key={x.slug}
                role="tab"
                aria-selected={idx === i}
                onClick={() => setI(idx)}
                className={
                  "border px-4 py-2 text-xs uppercase tracking-widest transition " +
                  (idx === i ? "border-white bg-white text-black" : "border-white/20 text-zinc-300 hover:border-white/60")
                }
              >
                {x.name}
              </button>
            ))}
          </div>
        </div>
        <FrostedFolderLookbook
          key={s.slug}
          height="min(88svh, 820px)"
          title={s.name}
          subtitle="Exhibition collection"
          line={`${s.count} works`}
          footer="Open to preview"
          wordmark=""
          sheets={s.sheets}
          tint={TINTS[i % TINTS.length]}
          openLabel="Open collection"
          closeLabel="Close collection"
        />
        <div className="mt-2 text-center">
          <Link href={`/buy?collection=${s.slug}`} className="inline-block border border-white/40 px-6 py-3 text-sm text-white transition hover:bg-white/10">
            View all {s.count} works in {s.name}
          </Link>
        </div>
      </div>

      {/* MOBILE (phones only) — sleek single-row collection switcher + 2x2 preview grid */}
      <div className="mobile-only px-5">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.35em] text-zinc-400">Archive</p>
            <h2 className="mt-1 font-display text-3xl text-white">The Collections</h2>
          </div>
          <span className="font-mono text-xs text-zinc-400">
            {String(i + 1).padStart(2, "0")} / {String(shelves.length).padStart(2, "0")}
          </span>
        </div>

        <div className="relative z-10 mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous collection"
            className="grid h-11 w-11 shrink-0 place-items-center border border-white/25 bg-zinc-950 text-white active:scale-95"
          >
            <ChevronLeft size={18} />
          </button>
          <select
            aria-label="Choose collection"
            value={i}
            onChange={(e) => setI(Number(e.target.value))}
            className="h-11 min-w-0 flex-1 border border-white/30 bg-zinc-950 px-3 text-sm font-medium text-white focus:border-white focus:outline-none"
          >
            {shelves.map((x, idx) => (
              <option key={x.slug} value={idx} className="bg-zinc-950 text-white">
                {x.name} ({x.count})
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next collection"
            className="grid h-11 w-11 shrink-0 place-items-center border border-white/25 bg-zinc-950 text-white active:scale-95"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {s.sheets.map((sh) => (
            <Link key={sh.id} href={`/buy/${sh.id}`} className="border border-white/15 bg-zinc-950">
              <div className="aspect-[3/4] w-full overflow-hidden bg-zinc-900">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={sh.image} alt={sh.alt || sh.title} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="p-2.5">
                <p className="truncate text-xs font-medium text-white">{sh.title}</p>
                <p className="mt-0.5 truncate font-mono text-[10px] text-zinc-400">{sh.detail}</p>
              </div>
            </Link>
          ))}
        </div>

        <Link
          href={`/buy?collection=${s.slug}`}
          className="mt-5 block w-full border border-white/40 py-3.5 text-center text-sm text-white active:bg-white/10"
        >
          View all {s.count} works in {s.name} →
        </Link>
      </div>
    </section>
  )
}
