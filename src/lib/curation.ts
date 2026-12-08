import type { Curation, Work } from "./catalogue/types"

function pickByIds(works: Work[], ids: string[] | undefined): Work[] {
  if (!ids?.length) return []
  const byId = new Map(works.map((w) => [w.id, w]))
  const out: Work[] = []
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) continue
    const w = byId.get(id)
    if (w) {
      seen.add(id)
      out.push(w)
    }
  }
  return out
}

export function resolveHeroWorks(works: Work[], curation?: Curation): Work[] {
  const picked = pickByIds(works, curation?.heroWorkIds)
  if (picked.length > 0) return picked
  return [...works].sort((a, b) => (a.sku > b.sku ? 1 : -1)).filter((_, i) => i % 3 === 0)
}

export function resolveExhibitionWorks(works: Work[], curation?: Curation): Work[] {
  const picked = pickByIds(works, curation?.exhibitionWorkIds)
  if (picked.length > 0) return picked.slice(0, 14)
  return works.filter((w) => w.featured).slice(0, 10)
}

export function resolveFolderWorks(works: Work[], slug: string, curation?: Curation): Work[] {
  const picked = pickByIds(works, curation?.folderWorkIds?.[slug])
  if (picked.length > 0) return picked.slice(0, 4)
  const mine = works.filter((w) => w.collection === slug)
  return [...mine.filter((w) => w.featured), ...mine.filter((w) => !w.featured)].slice(0, 4)
}

export function resolveArtistMoments(works: Work[], curation?: Curation): Work[] {
  const picked = pickByIds(works, curation?.artistWorkIds)
  if (picked.length > 0) return picked
  return works.filter((w) => w.collection === "exhibition").slice(0, 8)
}
