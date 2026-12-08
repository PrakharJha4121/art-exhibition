// Push data/catalogue.json and public/art images into Supabase.
// Usage: node scripts/seed-supabase.mjs (reads .env.local automatically if present)
import fs from "node:fs"
import path from "node:path"
import { createClient } from "@supabase/supabase-js"

if (fs.existsSync(".env.local") && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(".env.local")
}

const url = process.env.SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (in .env.local or env)")
const db = createClient(url, key, { auth: { persistSession: false } })
const state = JSON.parse(fs.readFileSync("data/catalogue.json", "utf-8"))
const pub = (p) => `${url}/storage/v1/object/public/art/${p}`
const check = (r, what) => { if (r.error) throw new Error(`${what}: ${r.error.message}`) }
const mime = (p) => {
  const ext = path.extname(p).toLowerCase()
  if (ext === ".png") return "image/png"
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg"
  if (ext === ".avif") return "image/avif"
  return "image/webp"
}

// Ensure public storage bucket exists
const bucket = await db.storage.createBucket("art", { public: true })
if (bucket.error && !/already exists/i.test(bucket.error.message)) {
  throw new Error(`createBucket art: ${bucket.error.message}`)
}

async function upload(rel) {
  const file = path.join("public", "art", rel)
  if (!fs.existsSync(file)) return
  const body = fs.readFileSync(file)
  const r = await db.storage.from("art").upload(rel, body, { contentType: mime(rel), upsert: true })
  check(r, "upload " + rel)
}

// Collect local /art/ images (works + optional artist portrait)
const localPaths = [
  ...state.works.flatMap((w) => [w.image, w.thumb]),
  state.artist?.portrait,
].filter((p) => typeof p === "string" && p.startsWith("/art/"))
const rels = [...new Set(localPaths.map((p) => p.replace("/art/", "")))]

const skipImages = process.argv.includes("--skip-images")
if (!skipImages) {
  for (let i = 0; i < rels.length; i += 8) {
    await Promise.all(rels.slice(i, i + 8).map(upload))
    process.stdout.write(`\rimages ${Math.min(i + 8, rels.length)}/${rels.length}`)
  }
  console.log()
}

const toPublic = (p) => (typeof p === "string" && p.startsWith("/art/") ? pub(p.replace("/art/", "")) : p)

check(await db.from("collections").upsert(state.collections), "collections")
const seenSku = new Set()
const uniqueSku = (w) => {
  let sku = w.sku
  const m = w.collection.match(/^painting-artwork(?:-(\d+))?$/)
  if (m && sku.startsWith("PAI-")) sku = `PA${m[1] ?? "1"}-${sku.slice(4)}`
  let out = sku
  let n = 2
  while (seenSku.has(out)) out = `${sku}-${n++}`
  seenSku.add(out)
  return out
}
const rows = state.works.map((w) => ({
  id: w.id, sku: uniqueSku(w), collection: w.collection, title: w.title,
  image: toPublic(w.image), thumb: w.thumb ? toPublic(w.thumb) : null,
  price_inr: w.priceInr, dimensions: w.dimensions ?? null, medium: w.medium ?? null, year: w.year ?? null,
  status: w.status, featured: w.featured,
}))
for (let i = 0; i < rows.length; i += 100) check(await db.from("works").upsert(rows.slice(i, i + 100)), "works")
const artistData = { ...state.artist, portrait: toPublic(state.artist?.portrait) }
check(await db.from("artist").upsert({ id: 1, data: artistData }), "artist")
check(await db.from("settings").upsert({ id: 1, data: state.settings }), "settings")
console.log(`Seeded ${state.collections.length} collections and ${rows.length} works.`)
