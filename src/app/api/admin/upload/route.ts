import { NextResponse } from "next/server"
import fs from "node:fs"
import path from "node:path"
import { randomUUID } from "node:crypto"
import { getCatalogue } from "@/lib/catalogue"
import { supabaseFromEnv } from "@/lib/catalogue/supabase"
import { isAdmin } from "@/lib/admin-guard"

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }
const MAX = 12 * 1024 * 1024

/** Upload a new work (phone camera/gallery). Multipart: file, title, collection, priceInr. */
export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const form = await req.formData()
  const file = form.get("file")
  const target = String(form.get("target") ?? "work")
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 })
  const ext = TYPES[file.type]
  if (!ext) return NextResponse.json({ error: "Use a JPG, PNG or WebP image" }, { status: 400 })
  if (file.size > MAX) return NextResponse.json({ error: "Image is over 12 MB" }, { status: 400 })

  const name = `${randomUUID()}.${ext}`
  const bytes = Buffer.from(await file.arrayBuffer())
  let url: string
  const db = supabaseFromEnv()
  if (db) {
    const up = await db.storage.from("art").upload(`uploads/${name}`, bytes, { contentType: file.type })
    if (up.error) return NextResponse.json({ error: up.error.message }, { status: 500 })
    url = db.storage.from("art").getPublicUrl(`uploads/${name}`).data.publicUrl
  } else {
    const dir = path.join(process.cwd(), "public", "art", "uploads")
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, name), bytes)
    url = `/art/uploads/${name}`
  }
  const c = getCatalogue()

  if (target === "portrait") {
    await c.updateArtist({ portrait: url })
    return NextResponse.json({ url })
  }
  if (target === "logo") {
    await c.updateArtist({ logo: url })
    return NextResponse.json({ url })
  }
  if (target === "replace") {
    const id = String(form.get("workId") ?? "")
    if (!(await c.getWork(id))) return NextResponse.json({ error: "Work not found" }, { status: 404 })
    return NextResponse.json(await c.updateWork(id, { image: url, thumb: url }))
  }
  const collection = String(form.get("collection") ?? "")
  const collections = await c.listCollections({ includeHidden: true })
  if (!collections.some((x) => x.slug === collection)) return NextResponse.json({ error: "Pick a collection" }, { status: 400 })
  const work = await c.createWork({
    collection,
    title: String(form.get("title") || "Untitled"),
    image: url,
    thumb: url,
    priceInr: Math.max(0, Number(form.get("priceInr")) || 0),
  })
  return NextResponse.json(work)
}
