"use client"

import * as React from "react"
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react"
import type { Collection, Curation, Settings, Work } from "@/lib/catalogue/types"
import type { LightboxImage } from "./image-lightbox"
import {
  resolveArtistMoments,
  resolveExhibitionWorks,
  resolveFolderWorks,
  resolveHeroWorks,
} from "@/lib/curation"

const inp = "w-full border border-zinc-700 bg-zinc-950 p-3 text-base"
const btn = "bg-white px-4 py-2.5 text-sm font-medium text-black disabled:opacity-50"
const btn2 = "border border-zinc-600 px-3 py-2 text-xs disabled:opacity-40"

type Slot =
  | { kind: "hero"; title: string; subtitle: string; max: number }
  | { kind: "exhibition"; title: string; subtitle: string; max: number }
  | { kind: "artist"; title: string; subtitle: string; max: number }
  | { kind: "folder"; slug: string; title: string; subtitle: string; max: number }

export function ShowcaseTab({
  collections,
  works,
  settings,
  onSave,
  onPreview,
}: {
  collections: Collection[]
  works: Work[]
  settings: Settings
  onSave: (patch: Partial<Curation>) => Promise<void>
  onPreview?: (img: LightboxImage) => void
}) {
  const [active, setActive] = React.useState<Slot | null>(null)
  const curation = settings.curation ?? {}
  const byId = React.useMemo(() => new Map(works.map((w) => [w.id, w])), [works])

  const customIdsFor = (s: Slot): string[] => {
    const raw =
      s.kind === "hero"
        ? curation.heroWorkIds
        : s.kind === "exhibition"
          ? curation.exhibitionWorkIds
          : s.kind === "artist"
            ? curation.artistWorkIds
            : curation.folderWorkIds?.[s.slug]
    return (raw ?? []).filter((id) => byId.has(id))
  }

  const resolvedWorksFor = (s: Slot): Work[] => {
    if (s.kind === "hero") return resolveHeroWorks(works, curation).slice(0, s.max)
    if (s.kind === "exhibition") return resolveExhibitionWorks(works, curation).slice(0, s.max)
    if (s.kind === "artist") return resolveArtistMoments(works, curation).slice(0, s.max)
    return resolveFolderWorks(works, s.slug, curation).slice(0, s.max)
  }

  const saveSlot = async (s: Slot, ids: string[]) => {
    if (s.kind === "hero") await onSave({ heroWorkIds: ids })
    else if (s.kind === "exhibition") await onSave({ exhibitionWorkIds: ids })
    else if (s.kind === "artist") await onSave({ artistWorkIds: ids })
    else await onSave({ folderWorkIds: { [s.slug]: ids } })
    setActive(null)
  }

  if (active) {
    const customIds = customIdsFor(active)
    const activeIds = customIds.length > 0 ? customIds : resolvedWorksFor(active).map((w) => w.id)
    return (
      <SlotPicker
        slot={active}
        initialIds={activeIds}
        isAuto={customIds.length === 0}
        collections={collections}
        works={works}
        byId={byId}
        onBack={() => setActive(null)}
        onSave={(ids) => saveSlot(active, ids)}
        onResetAuto={() => saveSlot(active, [])}
        onPreview={onPreview}
      />
    )
  }

  const mainSlots: Slot[] = [
    { kind: "hero", title: "Start Hero Wall", subtitle: "Tilted 3D wall at the top of Home (and mobile featured slides)", max: 48 },
    { kind: "exhibition", title: "Floating 3D Exhibition", subtitle: "Rotating circular gallery on Home (recommended 6–12 works)", max: 14 },
    { kind: "artist", title: "Artist Page Background & Moments", subtitle: "1st chosen photo sets the /artist backdrop; all appear in Exhibition Moments", max: 8 },
  ]

  const folderSlots: Slot[] = [...collections]
    .sort((a, b) => a.order - b.order)
    .map((c) => ({
      kind: "folder",
      slug: c.slug,
      title: `Folder: ${c.name}`,
      subtitle: "Pick up to 4 top prints that slide out of this folder",
      max: 4,
    }))

  const renderCard = (s: Slot) => {
    const custom = customIdsFor(s)
    const current = resolvedWorksFor(s)
    const thumbs = current.slice(0, 6)
    return (
      <button
        key={s.kind === "folder" ? `f-${s.slug}` : s.kind}
        type="button"
        onClick={() => setActive(s)}
        className="w-full border border-zinc-800 bg-zinc-900 p-4 text-left transition hover:border-white/50 active:scale-[0.99]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">{s.title}</p>
            <p className="mt-1 text-xs text-zinc-400">{s.subtitle}</p>
          </div>
          <span className="shrink-0 border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300">
            {custom.length > 0 ? `${custom.length} chosen` : `Auto (${current.length})`} →
          </span>
        </div>
        {thumbs.length > 0 && (
          <div className="mt-3 flex gap-1.5 overflow-x-auto">
            {thumbs.map((w) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={w.id} src={w.thumb ?? w.image} alt={w.title} className="h-12 w-10 shrink-0 border border-zinc-700 object-cover" />
            ))}
          </div>
        )}
      </button>
    )
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-zinc-400">
        Click any section below to edit which paintings from your database appear there.
      </p>
      <div className="space-y-2.5">{mainSlots.map(renderCard)}</div>
      <h2 className="pt-3 text-xs font-semibold uppercase tracking-widest text-zinc-400">Collection Folders (Top 4 Prints)</h2>
      <div className="space-y-2.5">{folderSlots.map(renderCard)}</div>
    </div>
  )
}

function SlotPicker({
  slot,
  initialIds,
  isAuto,
  collections,
  works,
  byId,
  onBack,
  onSave,
  onResetAuto,
  onPreview,
}: {
  slot: Slot
  initialIds: string[]
  isAuto: boolean
  collections: Collection[]
  works: Work[]
  byId: Map<string, Work>
  onBack: () => void
  onSave: (ids: string[]) => Promise<void>
  onResetAuto: () => Promise<void>
  onPreview?: (img: LightboxImage) => void
}) {
  const [selected, setSelected] = React.useState<string[]>(() => initialIds.filter((id) => byId.has(id)))
  const [q, setQ] = React.useState("")
  const [col, setCol] = React.useState(slot.kind === "folder" ? slot.slug : "")
  const [limit, setLimit] = React.useState(60)
  const [saving, setSaving] = React.useState(false)

  const toggle = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= slot.max) return prev
      return [...prev, id]
    })
  }

  const move = (idx: number, dir: -1 | 1) => {
    setSelected((prev) => {
      const target = idx + dir
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })
  }

  const term = q.toLowerCase()
  const filtered = works.filter(
    (w) => (!col || w.collection === col) && (!term || w.title.toLowerCase().includes(term) || w.sku.toLowerCase().includes(term)),
  )
  const shown = filtered.slice(0, limit)

  const save = async () => {
    setSaving(true)
    try {
      await onSave(selected)
    } finally {
      setSaving(false)
    }
  }

  const resetAuto = async () => {
    setSaving(true)
    try {
      await onResetAuto()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border border-zinc-800 bg-zinc-900 p-3">
        <button type="button" onClick={onBack} className="flex items-center gap-1.5 text-sm text-zinc-300 hover:text-white">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={btn2} onClick={() => setSelected([])} disabled={selected.length === 0 || saving}>
            Clear all
          </button>
          {!isAuto && (
            <button type="button" className={btn2} onClick={resetAuto} disabled={saving}>
              Reset to auto
            </button>
          )}
          <button type="button" className={btn} onClick={save} disabled={saving}>
            {saving ? "Saving…" : `Save (${selected.length}/${slot.max})`}
          </button>
        </div>
      </div>

      <div>
        <h2 className="text-base font-semibold text-white">{slot.title}</h2>
        <p className="text-xs text-zinc-400">{slot.subtitle}</p>
      </div>

      <div className="space-y-2 border border-white/25 bg-zinc-900 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-zinc-200">
            Currently chosen ({selected.length}/{slot.max}){isAuto ? " · Auto defaults" : ""}
          </p>
          <span className="text-[11px] text-zinc-500">Use × to remove or &lt; &gt; to reorder</span>
        </div>
        {selected.length === 0 ? (
          <p className="py-3 text-xs text-zinc-500">None selected yet — tap paintings below (saving empty falls back to Auto).</p>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {selected.map((id, idx) => {
              const w = byId.get(id)
              if (!w) return null
              return (
                <div key={id} className="w-24 shrink-0 border border-zinc-700 bg-zinc-950 p-1">
                  <div className="relative aspect-[3/4] w-full overflow-hidden">
                    <button
                      type="button"
                      onClick={() => onPreview?.({ src: w.image, title: w.title, subtitle: `${w.sku} · ₹${w.priceInr}` })}
                      aria-label={`View ${w.title} full size`}
                      className="block h-full w-full"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={w.thumb ?? w.image} alt={w.title} className="h-full w-full object-cover" />
                    </button>
                    <span className="pointer-events-none absolute left-1 top-1 bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">#{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => toggle(id)}
                      aria-label={`Remove ${w.title}`}
                      className="absolute right-1 top-1 bg-black/80 p-0.5 text-white"
                    >
                      <X size={12} />
                    </button>
                  </div>
                  <p className="mt-1 truncate text-[10px] text-zinc-300">{w.title}</p>
                  <div className="mt-0.5 flex justify-between">
                    <button type="button" disabled={idx === 0} onClick={() => move(idx, -1)} aria-label="Move left" className="p-1 text-zinc-300 disabled:opacity-25">
                      <ChevronLeft size={14} />
                    </button>
                    <button type="button" disabled={idx === selected.length - 1} onClick={() => move(idx, 1)} aria-label="Move right" className="p-1 text-zinc-300 disabled:opacity-25">
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          className={inp}
          placeholder="Search all artworks by title or SKU"
          value={q}
          onChange={(e) => { setQ(e.target.value); setLimit(60) }}
        />
        <select className={inp} value={col} onChange={(e) => { setCol(e.target.value); setLimit(60) }}>
          <option value="">All collections ({works.length})</option>
          {collections.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      <p className="text-xs text-zinc-500">
        Tap photos to pick ({selected.length}/{slot.max} chosen · showing {shown.length} of {filtered.length})
      </p>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {shown.map((w) => {
          const idx = selected.indexOf(w.id)
          const picked = idx >= 0
          const atLimit = !picked && selected.length >= slot.max
          return (
            <div
              key={w.id}
              className={
                "relative overflow-hidden border transition " +
                (picked ? "border-white ring-2 ring-white" : "border-zinc-800 hover:border-zinc-500") +
                (atLimit ? " opacity-40" : "")
              }
            >
              <button
                type="button"
                disabled={atLimit}
                onClick={() => toggle(w.id)}
                className="block w-full text-left"
              >
                <div className="aspect-[3/4] w-full bg-zinc-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.thumb ?? w.image} alt={w.title} loading="lazy" className="h-full w-full object-cover" />
                </div>
                {picked && (
                  <span className="absolute right-1.5 top-1.5 bg-white px-1.5 py-0.5 text-[10px] font-bold text-black">
                    #{idx + 1}
                  </span>
                )}
                <p className="truncate bg-zinc-950 px-1.5 py-1 text-[10px] text-zinc-300">{w.title}</p>
              </button>
              {onPreview && (
                <button
                  type="button"
                  onClick={() => onPreview({ src: w.image, title: w.title, subtitle: `${w.sku} · ₹${w.priceInr}` })}
                  aria-label={`View ${w.title} full size`}
                  title="View full image"
                  className="absolute bottom-7 right-1.5 grid h-7 w-7 place-items-center bg-black/80 text-white hover:bg-black"
                >
                  <Maximize2 size={12} />
                </button>
              )}
            </div>
          )
        })}
      </div>

      {filtered.length > shown.length && (
        <button type="button" className={btn2 + " w-full py-3"} onClick={() => setLimit((n) => n + 60)}>
          Show more ({filtered.length - shown.length} left)
        </button>
      )}
    </div>
  )
}
