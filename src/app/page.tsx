import { getCatalogue } from "@/lib/catalogue"
import { formatInr } from "@/lib/format"
import { resolveExhibitionWorks, resolveFolderWorks, resolveHeroWorks } from "@/lib/curation"
import { HomeHeader } from "@/components/home/home-header"
import { TiltedWall } from "@/components/home/tilted-wall"
import { ExhibitionGallery, type ExhibitionSlide } from "@/components/home/exhibition-gallery"
import { FolderShelf, type Shelf } from "@/components/home/folder-shelf"
import { ArtistTeaser } from "@/components/home/artist-teaser"
import { Footer } from "@/components/home/footer"

export const dynamic = "force-dynamic"

export default async function Home() {
  const c = getCatalogue()
  const [collections, works, artist, settings] = await Promise.all([
    c.listCollections(),
    c.listWorks({}),
    c.getArtist(),
    c.getSettings(),
  ])
  const curation = settings.curation

  const wall = resolveHeroWorks(works, curation)
  const byCollection = new Map(collections.map((x) => [x.slug, x.name]))

  const circle: ExhibitionSlide[] = resolveExhibitionWorks(works, curation).map((w) => ({
    id: w.id,
    href: `/buy/${w.id}`,
    priceLabel: w.status === "sold" ? "SOLD" : formatInr(w.priceInr),
    common: w.title,
    binomial: byCollection.get(w.collection) ?? "",
    photo: { url: w.image, text: w.title, by: artist.name },
  }))

  const shelves: Shelf[] = collections
    .map((col) => {
      const mineCount = works.filter((w) => w.collection === col.slug).length
      const pick = resolveFolderWorks(works, col.slug, curation)
      return {
        slug: col.slug,
        name: col.name,
        count: mineCount,
        sheets: pick.map((w, i) => ({
          id: w.id,
          href: `/buy/${w.id}`,
          image: w.image,
          alt: w.title,
          code: `No. ${String(i + 1).padStart(2, "0")}`,
          title: w.title,
          detail: w.status === "sold" ? "Sold" : `SKU ${w.sku}`,
        })),
      }
    })
    .filter((s) => s.count > 0 || s.sheets.length > 0)

  return (
    <main className="bg-black text-white">
      <HomeHeader artistName={artist.name} logo={artist.logo} />
      <TiltedWall works={wall} artistName={artist.name} tagline={artist.tagline} />
      {circle.length > 0 && <ExhibitionGallery items={circle} />}
      <FolderShelf shelves={shelves} />
      <ArtistTeaser artist={artist} />
      <Footer artistName={artist.name} />
    </main>
  )
}
