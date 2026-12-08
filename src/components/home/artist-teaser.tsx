import Link from "next/link"
import type { ArtistProfile } from "@/lib/catalogue/types"

export function ArtistTeaser({ artist }: { artist: ArtistProfile }) {
  return (
    <section className="border-t border-white/10 bg-black py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 md:grid-cols-[1fr_1.4fr]">
        <div className="aspect-[4/5] overflow-hidden border border-white/10 bg-zinc-900">
          {artist.portrait ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={artist.portrait} alt={artist.name} className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center font-display text-7xl text-zinc-700">{artist.name.slice(0, 1)}</div>
          )}
        </div>
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-zinc-400">Know your artist</p>
          <h2 className="mt-3 font-display text-5xl">{artist.name}</h2>
          <p className="mt-2 text-zinc-400">{artist.tagline}</p>
          <p className="mt-6 line-clamp-5 max-w-xl leading-relaxed text-zinc-300">{artist.bio}</p>
          <Link href="/artist" className="mt-8 inline-block border border-white px-7 py-3 text-sm transition hover:bg-white hover:text-black">
            Read the full story
          </Link>
        </div>
      </div>
    </section>
  )
}
