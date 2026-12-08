"use client"

import * as React from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { Work } from "@/lib/catalogue/types"

/** Desktop: exact original dark tilted 3D wall + left/right pan arrows.
 *  Mobile (phones only): dedicated editorial showcase carousel with arrows. */
export function TiltedWall({ works, artistName, tagline }: { works: Work[]; artistName: string; tagline: string }) {
  // Repeat curated works cleanly so even a small hand-picked set fills the 48-tile tilted wall
  const tiles = works.length > 0 ? Array.from({ length: 48 }, (_, i) => works[i % works.length]) : []
  const doubled = [...tiles, ...tiles]
  const featuredSlides = works.slice(0, 10)

  const [shiftX, setShiftX] = React.useState(0)
  const pan = (delta: number) => setShiftX((prev) => Math.max(-420, Math.min(420, prev + delta)))

  const [slide, setSlide] = React.useState(0)
  const total = featuredSlides.length
  const stepSlide = (d: number) => setSlide((prev) => (prev + d + total) % total)

  return (
    <>
      {/* DESKTOP HERO — exact original tilted 3D wall + left/right pan arrows */}
      <section className="relative isolate h-[100svh] min-h-[520px] overflow-hidden bg-black">
        <div className="absolute inset-0 -z-10 flex items-center justify-center" aria-hidden="true">
          <div className="tilt-wall w-[130%]">
            <div
              className="transition-transform duration-500 ease-out"
              style={{ transform: `translateX(${shiftX}px)` }}
            >
              <div className="tilt-anim grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-4">
                {doubled.map((w, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={i}
                    src={w.thumb ?? w.image}
                    alt=""
                    loading={i < 12 ? "eager" : "lazy"}
                    className="aspect-[3/4] w-full rounded-md border border-white/10 object-cover opacity-80 shadow-2xl"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,transparent_10%,rgba(0,0,0,0.85)_70%)]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/60 via-transparent to-black" />
        <div className="mx-auto flex h-full max-w-4xl flex-col items-center justify-center px-6 text-center">
          <p className="mb-5 text-xs uppercase tracking-[0.45em] text-zinc-300">Online Exhibition</p>
          <h1 className="font-display text-5xl font-medium leading-tight text-white sm:text-7xl">{artistName}</h1>
          <p className="mt-4 max-w-xl text-base text-zinc-300 sm:mt-5 sm:text-lg">{tagline}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3 sm:mt-10 sm:gap-4">
            <Link href="#exhibition" className="border border-white bg-white px-7 py-3 text-sm font-medium text-black transition hover:bg-zinc-200">
              Enter the exhibition
            </Link>
            <Link href="/buy" className="border border-white/40 px-7 py-3 text-sm text-white transition hover:bg-white/10">
              Shop the works
            </Link>
          </div>
        </div>

        <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2 sm:bottom-8 sm:right-8">
          <button
            type="button"
            onClick={() => pan(160)}
            aria-label="Pan exhibition wall left"
            className="grid h-10 w-10 place-items-center border border-white/25 bg-black/60 text-white backdrop-blur transition hover:border-white hover:bg-white hover:text-black"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => pan(-160)}
            aria-label="Pan exhibition wall right"
            className="grid h-10 w-10 place-items-center border border-white/25 bg-black/60 text-white backdrop-blur transition hover:border-white hover:bg-white hover:text-black"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </section>

      {/* MOBILE HERO (phones only) */}
      <section className="mobile-only relative bg-black px-5 pb-12 pt-10">
        <p className="text-[11px] uppercase tracking-[0.35em] text-zinc-400">Featured works</p>

        {total > 0 && (
          <div className="mt-6">
            <Link href={`/buy/${featuredSlides[slide].id}`} className="relative block aspect-[4/5] w-full overflow-hidden border border-white/15 bg-zinc-950">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featuredSlides[slide].image}
                alt={featuredSlides[slide].title}
                className="h-full w-full object-cover transition-opacity duration-300"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4">
                <p className="text-base font-medium text-white">{featuredSlides[slide].title}</p>
                <div className="mt-1 flex items-center justify-between text-xs text-zinc-300">
                  <span>{featuredSlides[slide].sku}</span>
                  <span className="underline">View work →</span>
                </div>
              </div>
            </Link>

            <div className="mt-3 flex items-center justify-between">
              <span className="font-mono text-xs text-zinc-400">
                {String(slide + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stepSlide(-1)}
                  aria-label="Previous featured artwork"
                  className="grid h-10 w-10 place-items-center border border-white/25 bg-zinc-950 text-white active:scale-95"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => stepSlide(1)}
                  aria-label="Next featured artwork"
                  className="grid h-10 w-10 place-items-center border border-white/25 bg-zinc-950 text-white active:scale-95"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link href="#exhibition" className="border border-white bg-white py-3 text-center text-sm font-medium text-black">
            Exhibition
          </Link>
          <Link href="/buy" className="border border-white/40 py-3 text-center text-sm text-white">
            Shop works
          </Link>
        </div>
      </section>
    </>
  )
}
