import { describe, it, expect } from "vitest"
import type { Work } from "./catalogue/types"
import {
  resolveHeroWorks,
  resolveExhibitionWorks,
  resolveFolderWorks,
  resolveArtistMoments,
} from "./curation"

const mk = (id: string, collection = "c1", featured = false): Work => ({
  id,
  sku: `SKU-${id}`,
  collection,
  title: `Work ${id}`,
  image: `/${id}.webp`,
  priceInr: 5000,
  status: "available",
  featured,
})

describe("curation resolvers", () => {
  const works = [
    mk("1", "c1", true),
    mk("2", "c1", false),
    mk("3", "c2", true),
    mk("4", "exhibition", false),
    mk("5", "exhibition", false),
  ]

  it("uses curated heroWorkIds in exact order and ignores deleted ids", () => {
    const out = resolveHeroWorks(works, { heroWorkIds: ["4", "missing", "2"] })
    expect(out.map((w) => w.id)).toEqual(["4", "2"])
  })

  it("falls back to default hero works when heroWorkIds is empty", () => {
    const out = resolveHeroWorks(works, {})
    expect(out.length).toBeGreaterThan(0)
  })

  it("uses curated exhibitionWorkIds when set, else featured works", () => {
    expect(resolveExhibitionWorks(works, { exhibitionWorkIds: ["2", "5"] }).map((w) => w.id)).toEqual(["2", "5"])
    expect(resolveExhibitionWorks(works, {}).map((w) => w.id)).toEqual(["1", "3"])
  })

  it("uses curated folderWorkIds per collection (max 4), else collection works", () => {
    expect(
      resolveFolderWorks(works, "c1", { folderWorkIds: { c1: ["5", "4", "3", "2", "1"] } }).map((w) => w.id),
    ).toEqual(["5", "4", "3", "2"])
    expect(resolveFolderWorks(works, "c1", {}).map((w) => w.id)).toEqual(["1", "2"])
  })

  it("uses curated artistWorkIds when set, else exhibition collection works", () => {
    expect(resolveArtistMoments(works, { artistWorkIds: ["1", "3"] }).map((w) => w.id)).toEqual(["1", "3"])
    expect(resolveArtistMoments(works, {}).map((w) => w.id)).toEqual(["4", "5"])
  })
})
