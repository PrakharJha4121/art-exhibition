import Link from "next/link"
import { Mail, Phone } from "lucide-react"
import { getCatalogue } from "@/lib/catalogue"
import { resolveArtistMoments } from "@/lib/curation"
import { HomeHeader } from "@/components/home/home-header"
import { Footer } from "@/components/home/footer"

export const dynamic = "force-dynamic"

export const metadata = { title: "Know your artist" }

export default async function ArtistPage() {
  const c = getCatalogue()
  const [artist, allWorks, collections, settings] = await Promise.all([
    c.getArtist(),
    c.listWorks({}),
    c.listCollections(),
    c.getSettings(),
  ])
  const moments = resolveArtistMoments(allWorks, settings.curation)
  const bgWork = moments[0]
  const total = allWorks.length
  const paragraphs = artist.bio.split(/\n{2,}/)

  return (
    <main className="min-h-screen bg-black text-white">
      <HomeHeader artistName={artist.name} logo={artist.logo} />
      <section className="relative isolate overflow-hidden">
        {bgWork && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bgWork.thumb ?? bgWork.image}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 -z-20 h-full w-full scale-110 object-cover opacity-25 blur-2xl"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/75 via-black/85 to-black" />
          </>
        )}
        <div className="mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-32 md:grid-cols-[1fr_1.5fr]">
          <div className="md:sticky md:top-28 md:self-start">
            <div className="aspect-[4/5] overflow-hidden border border-white/10 bg-zinc-900">
              {artist.portrait ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={artist.portrait} alt={artist.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center font-display text-8xl text-zinc-700">{artist.name.slice(0, 1)}</div>
              )}
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-px bg-white/10 text-center text-sm">
              <div className="bg-black p-4"><dt className="text-xs uppercase tracking-widest text-zinc-500">Works</dt><dd className="font-display text-3xl">{total}</dd></div>
              <div className="bg-black p-4"><dt className="text-xs uppercase tracking-widest text-zinc-500">Collections</dt><dd className="font-display text-3xl">{collections.length}</dd></div>
            </dl>
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-zinc-400">Know your artist</p>
            <h1 className="mt-3 font-display text-6xl">{artist.name}</h1>
            <p className="mt-2 text-lg text-zinc-400">{artist.tagline}</p>

            <h2 className="mt-12 font-display text-3xl">Biography</h2>
            <div className="mt-4 space-y-4 leading-relaxed text-zinc-300">
              {paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>

            <h2 className="mt-12 font-display text-3xl">Artist statement</h2>
            <blockquote className="mt-4 border-l-2 border-white/30 pl-5 font-display text-2xl italic leading-snug text-zinc-200">
              {artist.statement}
            </blockquote>

            <h2 className="mt-12 font-display text-3xl">Get in touch</h2>
            <div className="mt-4 flex flex-col gap-3 text-sm text-zinc-300">
              <a href={`mailto:${artist.email}`} className="flex items-center gap-3 hover:text-white"><Mail size={16} /> {artist.email}</a>
              {artist.phone && <a href={`tel:${artist.phone}`} className="flex items-center gap-3 hover:text-white"><Phone size={16} /> {artist.phone}</a>}
            </div>
            <Link href="/buy" className="mt-8 inline-block border border-white px-7 py-3 text-sm transition hover:bg-white hover:text-black">Shop the works</Link>
          </div>
        </div>
      </section>

      {moments.length > 0 && (
        <section className="border-t border-white/10 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="font-display text-4xl">Exhibition moments</h2>
            <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
              {moments.slice(0, 8).map((w) => (
                <Link key={w.id} href={`/buy/${w.id}`} className="block overflow-hidden border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={w.thumb ?? w.image} alt={w.title} loading="lazy" className="aspect-[3/4] w-full object-cover transition duration-300 hover:scale-105" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
      <Footer artistName={artist.name} />
    </main>
  )
}
