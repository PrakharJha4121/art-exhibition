"use client"

import { useRouter } from "next/navigation"

export function CollectionSelect({
  collections,
  current,
  status,
  q,
}: {
  collections: { slug: string; name: string }[]
  current?: string
  status?: string
  q?: string
}) {
  const router = useRouter()
  return (
    <select
      aria-label="Filter by collection"
      value={current ?? ""}
      onChange={(e) => {
        const p = new URLSearchParams()
        if (e.target.value) p.set("collection", e.target.value)
        if (status) p.set("status", status)
        if (q) p.set("q", q)
        const s = p.toString()
        router.push("/buy" + (s ? "?" + s : ""))
      }}
      className="field mono !py-2.5 !text-xs uppercase"
    >
      <option value="">All collections</option>
      {collections.map((c) => (
        <option key={c.slug} value={c.slug}>
          {c.name}
        </option>
      ))}
    </select>
  )
}
