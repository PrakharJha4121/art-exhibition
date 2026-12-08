"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import type { ArtistProfile, Collection, Order, Settings, Work } from "@/lib/catalogue/types"
import { ShowcaseTab } from "./showcase-tab"
import { ImageLightbox, type LightboxImage } from "./image-lightbox"
import { compressImageFile } from "@/lib/compress-image"

interface Data { collections: Collection[]; works: Work[]; orders: Order[]; artist: ArtistProfile; settings: Settings }
type Tab = "works" | "showcase" | "collections" | "orders" | "artist" | "settings"

const inp = "w-full border border-zinc-700 bg-zinc-950 p-3 text-base"
const btn = "bg-white px-4 py-3 text-sm font-medium text-black disabled:opacity-50"
const btn2 = "border border-zinc-600 px-4 py-3 text-sm disabled:opacity-40"
const danger = "border border-red-500/60 px-4 py-3 text-sm text-red-300 disabled:opacity-40"

async function act(body: unknown) {
  const res = await fetch("/api/admin/action", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? "Failed")
  return data
}

async function upload(fd: FormData) {
  const file = fd.get("file")
  if (file instanceof File) {
    const target = String(fd.get("target") ?? "work")
    const compressed = await compressImageFile(file, {
      maxSide: target === "logo" ? 1024 : 1800,
      preservePng: target === "logo",
    })
    fd.set("file", compressed)
  }
  const r = await fetch("/api/admin/upload", { method: "POST", body: fd })
  const text = await r.text()
  let data: { error?: string } = {}
  try {
    data = JSON.parse(text)
  } catch {
    if (!r.ok) throw new Error(r.status === 413 ? "Image is still too large (max 4 MB)" : text.slice(0, 120) || "Upload failed")
  }
  if (!r.ok) throw new Error(data.error ?? "Upload failed")
  return data
}

type Run = (fn: () => Promise<unknown>, ok?: string) => Promise<void>

export function AdminDashboard() {
  const router = useRouter()
  const [data, setData] = React.useState<Data | null>(null)
  const [tab, setTab] = React.useState<Tab>("works")
  const [msg, setMsg] = React.useState("")
  const [preview, setPreview] = React.useState<LightboxImage | null>(null)

  const load = React.useCallback(async () => {
    const res = await fetch("/api/admin/action")
    if (res.status === 401) return router.refresh()
    setData(await res.json())
  }, [router])
  React.useEffect(() => { load() }, [load])

  const run: Run = async (fn, ok = "Saved") => {
    try { await fn(); setMsg(ok); await load() } catch (e) { setMsg(e instanceof Error ? e.message : "Failed") }
    setTimeout(() => setMsg(""), 3000)
  }

  if (!data) return <main className="grid min-h-screen place-items-center bg-zinc-950 text-zinc-400">Loading…</main>

  const newOrders = data.orders.filter((o) => o.status === "new").length
  const tabs: [Tab, string][] = [["works", `Works (${data.works.length})`], ["showcase", "Showcase"], ["collections", "Collections"], ["orders", `Orders${newOrders ? ` (${newOrders} new)` : ""}`], ["artist", "Artist"], ["settings", "Settings"]]

  return (
    <main className="min-h-screen bg-zinc-950 pb-24 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <h1 className="font-semibold">Admin</h1>
          <div className="flex items-center gap-3 text-sm">
            <a href="/" className="text-zinc-400">View site</a>
            <button className="text-zinc-400" onClick={async () => { await fetch("/api/admin/session", { method: "DELETE" }); router.refresh() }}>Sign out</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-3xl overflow-x-auto px-2">
          {tabs.map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={"whitespace-nowrap px-4 py-3 text-sm " + (tab === k ? "border-b-2 border-white text-white" : "text-zinc-500")}>{label}</button>
          ))}
        </nav>
      </header>
      {msg && <div role="status" className="fixed inset-x-0 bottom-4 z-30 mx-auto w-fit bg-white px-4 py-2 text-sm text-black shadow-lg">{msg}</div>}
      <div className="mx-auto max-w-3xl space-y-3 p-4">
        {tab === "works" && <WorksTab data={data} run={run} onPreview={setPreview} />}
        {tab === "showcase" && (
          <ShowcaseTab
            collections={data.collections}
            works={data.works}
            settings={data.settings}
            onSave={(curation) => run(() => act({ type: "updateSettings", patch: { curation } }), "Showcase updated")}
            onPreview={setPreview}
          />
        )}
        {tab === "collections" && <CollectionsTab data={data} run={run} />}
        {tab === "orders" && <OrdersTab data={data} run={run} />}
        {tab === "artist" && <ArtistTab data={data} run={run} onPreview={setPreview} />}
        {tab === "settings" && <SettingsTab data={data} run={run} />}
      </div>
      <ImageLightbox image={preview} onClose={() => setPreview(null)} />
    </main>
  )
}

/* ---------------------------------- Works ---------------------------------- */

const PAGE = 30

function WorksTab({ data, run, onPreview }: { data: Data; run: Run; onPreview: (img: LightboxImage) => void }) {
  const [q, setQ] = React.useState("")
  const [col, setCol] = React.useState("")
  const [status, setStatus] = React.useState("")
  const [open, setOpen] = React.useState<string | null>(null)
  const [adding, setAdding] = React.useState(false)
  const [limit, setLimit] = React.useState(PAGE)
  const [picked, setPicked] = React.useState<Set<string>>(new Set())

  const term = q.toLowerCase()
  const list = data.works.filter(
    (w) => (!col || w.collection === col) && (!status || w.status === status) && (!term || w.title.toLowerCase().includes(term) || w.sku.toLowerCase().includes(term)),
  )
  const shown = list.slice(0, limit)
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n })
  const selectedIds = [...picked].filter((id) => data.works.some((w) => w.id === id))

  return (
    <>
      <div className="flex gap-2">
        <input className={inp} placeholder="Search title or SKU" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} />
        <button className={btn} onClick={() => setAdding((v) => !v)}>{adding ? "Close" : "+ Add"}</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select className={inp} value={col} onChange={(e) => { setCol(e.target.value); setLimit(PAGE) }}>
          <option value="">All collections</option>
          {data.collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select className={inp} value={status} onChange={(e) => { setStatus(e.target.value); setLimit(PAGE) }}>
          <option value="">Any status</option>
          <option value="available">Available</option>
          <option value="sold">Sold</option>
        </select>
      </div>
      {adding && <AddWork data={data} run={run} done={() => setAdding(false)} />}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
        <span>{list.length} works{selectedIds.length ? ` · ${selectedIds.length} selected` : ""}</span>
        <span className="flex gap-3">
          <button className="underline" onClick={() => setPicked(new Set([...picked, ...list.map((w) => w.id)]))}>Select all {list.length}</button>
          {selectedIds.length > 0 && <button className="underline" onClick={() => setPicked(new Set())}>Clear</button>}
        </span>
      </div>

      {selectedIds.length > 0 && <BulkBar ids={selectedIds} data={data} run={run} clear={() => setPicked(new Set())} />}

      {shown.map((w) => (
        <div key={w.id} className="border border-zinc-800 bg-zinc-900">
          <div className="flex items-center gap-2 p-2">
            <input type="checkbox" aria-label={`Select ${w.title}`} checked={picked.has(w.id)} onChange={() => toggle(w.id)} className="h-5 w-5 shrink-0 accent-white" />
            <button
              type="button"
              onClick={() => onPreview({ src: w.image, title: w.title, subtitle: `${w.sku} · ₹${w.priceInr} · ${w.status}` })}
              aria-label={`View ${w.title} full size`}
              title="Click to view full image"
              className="shrink-0 overflow-hidden border border-transparent hover:border-white/60"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.thumb ?? w.image} alt={w.title} className="h-16 w-12 object-cover" />
            </button>
            <button type="button" className="min-w-0 flex-1 py-2 text-left" onClick={() => setOpen(open === w.id ? null : w.id)}>
              <p className="truncate text-sm font-medium">{w.title}</p>
              <p className="text-xs text-zinc-500">{w.sku} · ₹{w.priceInr} · {w.status}{w.featured ? " · ★" : ""}</p>
            </button>
          </div>
          {open === w.id && <WorkEditor key={w.id + w.title + w.priceInr} w={w} data={data} run={run} close={() => setOpen(null)} onPreview={onPreview} />}
        </div>
      ))}
      {list.length > shown.length && <button className={btn2 + " w-full"} onClick={() => setLimit(limit + PAGE)}>Show more ({list.length - shown.length} left)</button>}
      {list.length === 0 && <p className="text-sm text-zinc-500">No works match.</p>}
    </>
  )
}

function BulkBar({ ids, data, run, clear }: { ids: string[]; data: Data; run: Run; clear: () => void }) {
  const [priceType, setPriceType] = React.useState<"set" | "percent" | "add">("percent")
  const [priceVal, setPriceVal] = React.useState("")
  const [moveTo, setMoveTo] = React.useState(data.collections[0]?.slug ?? "")
  const n = ids.length
  const bulk = (op: unknown, ok: string, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return
    run(async () => { await act({ type: "bulkWorks", ids, op }); clear() }, ok)
  }
  return (
    <div className="space-y-3 border border-white/40 bg-zinc-900 p-3 text-sm">
      <p className="font-medium">Edit {n} selected</p>
      <div className="flex gap-2">
        <select className={inp + " !w-auto"} value={priceType} onChange={(e) => setPriceType(e.target.value as typeof priceType)}>
          <option value="percent">Change by %</option>
          <option value="add">Add / subtract ₹</option>
          <option value="set">Set price ₹</option>
        </select>
        <input className={inp} inputMode="numeric" placeholder={priceType === "percent" ? "e.g. 10 or -15" : priceType === "add" ? "e.g. 500 or -200" : "e.g. 7500"} value={priceVal} onChange={(e) => setPriceVal(e.target.value)} />
        <button className={btn} disabled={priceVal === "" || !Number.isFinite(Number(priceVal))} onClick={() => bulk({ type: "price", price: { type: priceType, value: Number(priceVal) } }, "Prices updated", `Change the price of ${n} works?`)}>Apply</button>
      </div>
      <div className="flex gap-2">
        <select className={inp} value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
          {data.collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <button className={btn2} onClick={() => bulk({ type: "move", collection: moveTo }, "Moved")}>Move</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={btn2} onClick={() => bulk({ type: "status", status: "sold" }, "Marked sold")}>Mark sold</button>
        <button className={btn2} onClick={() => bulk({ type: "status", status: "available" }, "Marked available")}>Mark available</button>
        <button className={btn2} onClick={() => bulk({ type: "feature", featured: true }, "Featured")}>Feature ★</button>
        <button className={btn2} onClick={() => bulk({ type: "feature", featured: false }, "Unfeatured")}>Unfeature</button>
        <button className={danger} onClick={() => bulk({ type: "delete" }, `${n} deleted`, `Permanently delete ${n} works? This can't be undone.`)}>Delete {n}</button>
      </div>
    </div>
  )
}

function WorkEditor({ w, data, run, close, onPreview }: { w: Work; data: Data; run: Run; close: () => void; onPreview: (img: LightboxImage) => void }) {
  const [f, setF] = React.useState({ title: w.title, priceInr: String(w.priceInr), dimensions: w.dimensions ?? "", medium: w.medium ?? "", year: w.year ? String(w.year) : "", collection: w.collection })
  const replace = (file: File) => {
    const fd = new FormData()
    fd.append("file", file)
    fd.append("target", "replace")
    fd.append("workId", w.id)
    run(() => upload(fd), "Image replaced")
  }
  return (
    <div className="space-y-3 border-t border-zinc-800 p-3">
      <label className="block text-xs text-zinc-400">Title<input className={inp} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-xs text-zinc-400">Price (₹)<input inputMode="numeric" className={inp} value={f.priceInr} onChange={(e) => setF({ ...f, priceInr: e.target.value })} /></label>
        <label className="block text-xs text-zinc-400">Year<input inputMode="numeric" className={inp} value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })} /></label>
      </div>
      <label className="block text-xs text-zinc-400">Dimensions<input className={inp} placeholder="e.g. 24 x 36 in" value={f.dimensions} onChange={(e) => setF({ ...f, dimensions: e.target.value })} /></label>
      <label className="block text-xs text-zinc-400">Medium<input className={inp} placeholder="e.g. Oil on canvas" value={f.medium} onChange={(e) => setF({ ...f, medium: e.target.value })} /></label>
      <label className="block text-xs text-zinc-400">Collection
        <select className={inp} value={f.collection} onChange={(e) => setF({ ...f, collection: e.target.value })}>
          {data.collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
      </label>
      <label className="block text-xs text-zinc-400">Replace image<input type="file" accept="image/*" className="w-full text-sm" onChange={(e) => e.target.files?.[0] && replace(e.target.files[0])} /></label>
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={() => run(() => act({ type: "updateWork", id: w.id, patch: { title: f.title, priceInr: Number(f.priceInr), dimensions: f.dimensions, medium: f.medium, year: f.year ? Number(f.year) : undefined, collection: f.collection } }))}>Save</button>
        <button className={btn2} onClick={() => run(() => act({ type: "updateWork", id: w.id, patch: { status: w.status === "sold" ? "available" : "sold" } }))}>Mark {w.status === "sold" ? "available" : "sold"}</button>
        <button className={btn2} onClick={() => run(() => act({ type: "updateWork", id: w.id, patch: { featured: !w.featured } }))}>{w.featured ? "Unfeature" : "Feature ★"}</button>
        <button type="button" className={btn2} onClick={() => onPreview({ src: w.image, title: w.title, subtitle: `${w.sku} · ₹${w.priceInr}` })}>View image</button>
        <button className={danger} onClick={() => { if (window.confirm(`Permanently delete "${w.title}"?`)) run(async () => { await act({ type: "deleteWork", id: w.id }); close() }, "Deleted") }}>Delete</button>
      </div>
    </div>
  )
}

function AddWork({ data, run, done }: { data: Data; run: Run; done: () => void }) {
  const [busy, setBusy] = React.useState(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    const fd = new FormData(e.currentTarget)
    try {
      await run(async () => { await upload(fd); done() }, "Work added")
    } finally {
      setBusy(false)
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3 border border-zinc-700 bg-zinc-900 p-3">
      <input type="file" name="file" accept="image/*" required className="w-full text-sm" />
      <input name="title" placeholder="Title" className={inp} />
      <input name="priceInr" inputMode="numeric" placeholder="Price (₹)" className={inp} />
      <select name="collection" className={inp} required>
        {data.collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
      </select>
      <button className={btn} disabled={busy}>{busy ? "Uploading…" : "Upload work"}</button>
    </form>
  )
}

/* ------------------------------- Collections ------------------------------- */

function CollectionsTab({ data, run }: { data: Data; run: Run }) {
  const [name, setName] = React.useState("")
  return (
    <>
      <div className="flex gap-2">
        <input className={inp} placeholder="New collection name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className={btn} disabled={!name.trim()} onClick={() => run(async () => { await act({ type: "createCollection", name }); setName("") }, "Collection added")}>+ Add</button>
      </div>
      {[...data.collections].sort((a, b) => a.order - b.order).map((c) => (
        <CollectionRow key={c.slug + c.name + c.order + String(c.visible) + (c.description ?? "")} c={c} count={data.works.filter((w) => w.collection === c.slug).length} run={run} />
      ))}
    </>
  )
}

function CollectionRow({ c, count, run }: { c: Collection; count: number; run: Run }) {
  const [name, setName] = React.useState(c.name)
  const [order, setOrder] = React.useState(String(c.order))
  const [desc, setDesc] = React.useState(c.description ?? "")
  return (
    <div className="space-y-3 border border-zinc-800 bg-zinc-900 p-3">
      <p className="text-xs text-zinc-500">{c.slug} · {count} works{c.visible ? "" : " · hidden"}</p>
      <input className={inp} value={name} onChange={(e) => setName(e.target.value)} aria-label="Collection name" />
      <textarea rows={2} className={inp} placeholder="Short description (optional)" value={desc} onChange={(e) => setDesc(e.target.value)} />
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-xs text-zinc-400">Order <input inputMode="numeric" className="w-16 border border-zinc-700 bg-zinc-950 p-2" value={order} onChange={(e) => setOrder(e.target.value)} /></label>
        <button className={btn} onClick={() => run(() => act({ type: "updateCollection", slug: c.slug, patch: { name, order: Number(order), description: desc } }))}>Save</button>
        <button className={btn2} onClick={() => run(() => act({ type: "updateCollection", slug: c.slug, patch: { visible: !c.visible } }))}>{c.visible ? "Hide" : "Show"}</button>
        <button
          className={danger}
          disabled={count > 0}
          title={count > 0 ? "Move or delete its works first" : ""}
          onClick={() => { if (window.confirm(`Delete the empty collection "${c.name}"?`)) run(() => act({ type: "deleteCollection", slug: c.slug }), "Collection deleted") }}
        >Delete</button>
      </div>
      {count > 0 && <p className="text-xs text-zinc-500">To delete this collection, move its {count} works elsewhere first (Works tab → select → Move).</p>}
    </div>
  )
}

/* --------------------------------- Orders ---------------------------------- */

function OrdersTab({ data, run }: { data: Data; run: Run }) {
  const byId = new Map(data.works.map((w) => [w.id, w]))
  if (!data.orders.length) return <p className="text-sm text-zinc-500">No orders yet.</p>
  return (
    <>
      {data.orders.map((o) => (
        <div key={o.id} className="space-y-2 border border-zinc-800 bg-zinc-900 p-3 text-sm">
          <div className="flex justify-between"><span className="font-medium">{o.customer.name}</span><span>₹{o.totalInr}</span></div>
          <p className="text-xs text-zinc-400">{new Date(o.createdAt).toLocaleString()}</p>
          <p>{o.workIds.map((id) => byId.get(id)?.title ?? "(deleted work)").join(", ")}</p>
          <p className="text-zinc-400">{o.customer.address}</p>
          <div className="flex flex-wrap gap-2 text-xs">
            <a className={btn2} href={`mailto:${o.customer.email}`}>Email</a>
            <a className={btn2} href={`tel:${o.customer.phone}`}>Call</a>
            <a className={btn2} href={`https://wa.me/${o.customer.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a>
          </div>
          <select className={inp} value={o.status} onChange={(e) => run(() => act({ type: "updateOrderStatus", id: o.id, status: e.target.value }))}>
            {["new", "contacted", "paid", "shipped", "cancelled"].map((s) => <option key={s}>{s}</option>)}
          </select>
          <div className="flex flex-wrap gap-2">
            <button className={btn2} onClick={() => run(() => act({ type: "emailOrder", id: o.id }), `Sent to ${data.artist.email}`)}>Send to artist email</button>
            {o.status === "paid" && o.workIds.some((id) => byId.get(id)?.status === "available") && (
              <button className={btn2} onClick={() => run(async () => { for (const id of o.workIds) if (byId.has(id)) await act({ type: "updateWork", id, patch: { status: "sold" } }) }, "Works marked sold")}>Mark its works sold</button>
            )}
            <button className={danger} onClick={() => { if (window.confirm("Delete this order?")) run(() => act({ type: "deleteOrder", id: o.id }), "Order deleted") }}>Delete order</button>
          </div>
        </div>
      ))}
    </>
  )
}

/* ---------------------------------- Artist --------------------------------- */

function ArtistTab({ data, run, onPreview }: { data: Data; run: Run; onPreview: (img: LightboxImage) => void }) {
  const [a, setA] = React.useState(data.artist)
  React.useEffect(() => { setA(data.artist) }, [data.artist])
  const uploadAsset = (file: File, target: "portrait" | "logo", ok: string) => {
    const fd = new FormData()
    fd.append("file", file)
    fd.append("target", target)
    run(() => upload(fd), ok)
  }
  const field = (k: keyof ArtistProfile, label: string, area = false) => (
    <label className="block text-xs text-zinc-400">{label}
      {area
        ? <textarea rows={6} className={inp} value={a[k] ?? ""} onChange={(e) => setA({ ...a, [k]: e.target.value })} />
        : <input className={inp} value={a[k] ?? ""} onChange={(e) => setA({ ...a, [k]: e.target.value })} />}
    </label>
  )
  return (
    <div className="space-y-3">
      {field("name", "Name")}
      {field("tagline", "Tagline")}
      {field("bio", "Biography (blank line = new paragraph)", true)}
      {field("statement", "Artist statement", true)}
      {field("email", "Email (receives inquiries)")}
      {field("phone", "Phone")}
      <div className="space-y-2 border border-zinc-800 bg-zinc-900 p-3">
        <p className="text-xs font-medium text-zinc-300">Site Logo (shown in header)</p>
        {a.logo && (
          <button
            type="button"
            onClick={() => onPreview({ src: a.logo!, title: a.name, subtitle: "Site logo" })}
            className="flex items-center gap-3 border border-zinc-800 bg-zinc-950 p-2 text-left hover:border-zinc-500"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.logo} alt="Site logo" className="h-14 w-14 rounded-full object-cover" />
            <span className="text-xs text-zinc-300">Tap logo to view full size</span>
          </button>
        )}
        <label className="block text-xs text-zinc-400">Upload new logo<input type="file" accept="image/*" className="mt-1 w-full text-sm" onChange={(e) => e.target.files?.[0] && uploadAsset(e.target.files[0], "logo", "Logo updated")} /></label>
      </div>
      <div className="space-y-2 border border-zinc-800 bg-zinc-900 p-3">
        <p className="text-xs font-medium text-zinc-300">Artist Portrait</p>
        {a.portrait && (
          <button
            type="button"
            onClick={() => onPreview({ src: a.portrait!, title: a.name, subtitle: "Artist portrait" })}
            className="flex items-center gap-3 border border-zinc-800 bg-zinc-950 p-2 text-left hover:border-zinc-500"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.portrait} alt={a.name} className="h-16 w-16 object-cover" />
            <span className="text-xs text-zinc-300">Tap portrait to view full size</span>
          </button>
        )}
        <label className="block text-xs text-zinc-400">Upload new portrait<input type="file" accept="image/*" className="mt-1 w-full text-sm" onChange={(e) => e.target.files?.[0] && uploadAsset(e.target.files[0], "portrait", "Portrait updated")} /></label>
      </div>
      <button className={btn} onClick={() => run(() => act({ type: "updateArtist", patch: a }))}>Save artist</button>
    </div>
  )
}

/* --------------------------------- Settings -------------------------------- */

function SettingsTab({ data, run }: { data: Data; run: Run }) {
  const on = data.settings.onlinePaymentsEnabled
  return (
    <div className="space-y-3 border border-zinc-800 bg-zinc-900 p-3 text-sm">
      <p className="font-medium">Online payments</p>
      <p className="text-zinc-400">Shows the &quot;Pay online&quot; button at checkout. A payment provider (Razorpay or Stripe) still needs to be connected before it can take money.</p>
      <button className={btn} onClick={() => run(() => act({ type: "updateSettings", patch: { onlinePaymentsEnabled: !on } }))}>{on ? "Disable" : "Enable"} online payments</button>
    </div>
  )
}
