export function Footer({ artistName }: { artistName: string }) {
  return (
    <footer className="border-t border-white/10 bg-black py-8 text-center text-xs text-zinc-500">
      © {new Date().getFullYear()} {artistName}. All artworks are original and protected by copyright.
    </footer>
  )
}
