"use client"

import * as React from "react"
import { X } from "lucide-react"

export interface LightboxImage {
  src: string
  title: string
  subtitle?: string
}

export function ImageLightbox({
  image,
  onClose,
}: {
  image: LightboxImage | null
  onClose: () => void
}) {
  React.useEffect(() => {
    if (!image) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [image, onClose])

  if (!image) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-sm"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close full image"
        className="fixed right-4 top-4 grid h-11 w-11 place-items-center border border-white/30 bg-black/80 text-white hover:border-white"
      >
        <X size={20} />
      </button>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.src}
        alt={image.title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[82vh] max-w-[94vw] object-contain shadow-2xl"
      />

      <div onClick={(e) => e.stopPropagation()} className="mt-4 max-w-xl text-center">
        <p className="text-sm font-medium text-white">{image.title}</p>
        {image.subtitle && <p className="mt-0.5 text-xs text-zinc-400">{image.subtitle}</p>}
      </div>
    </div>
  )
}
