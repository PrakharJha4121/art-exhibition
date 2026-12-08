"use client"

import * as React from "react"

const KEY = "artwork-backdrop-blur-v1"

/** Artwork on a blurred copy of itself, with a slider to tune the blur (remembered per browser). */
export function ArtworkStage({ image, backdrop, title }: { image: string; backdrop: string; title: string }) {
  const [blur, setBlur] = React.useState(14)

  React.useEffect(() => {
    const saved = Number(localStorage.getItem(KEY))
    if (Number.isFinite(saved) && localStorage.getItem(KEY) !== null) setBlur(saved)
  }, [])

  const change = (v: number) => {
    setBlur(v)
    localStorage.setItem(KEY, String(v))
  }

  return (
    <div className="relative isolate overflow-hidden border border-[#e5e5e5] bg-[#fafafa] p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={backdrop}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 -z-20 h-full w-full scale-110 object-cover saturate-150"
        style={{ filter: `blur(${blur}px)` }}
      />
      <div className="absolute inset-0 -z-10 bg-black/15" />
      <div className="border border-dashed border-white/60 p-4 sm:p-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={title} className="mx-auto max-h-[70vh] w-auto max-w-full object-contain shadow-[0_20px_50px_-20px_rgba(0,0,0,0.45)]" />
      </div>
      <label className="mono mt-4 flex items-center gap-3 border border-[#e5e5e5] bg-white/90 px-3 py-2 text-[11px] uppercase text-[#171717]">
        <span className="shrink-0">Blur</span>
        <input
          type="range"
          min={0}
          max={40}
          step={1}
          value={blur}
          onChange={(e) => change(Number(e.target.value))}
          aria-label="Background blur"
          className="h-1 w-full cursor-pointer accent-[#171717]"
        />
        <span className="w-8 shrink-0 text-right">{blur}px</span>
      </label>
    </div>
  )
}
