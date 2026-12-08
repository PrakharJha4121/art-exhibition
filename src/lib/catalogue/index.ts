import fs from "node:fs"
import path from "node:path"
import { createLocalCatalogue, emptyState, type LocalState } from "./local"
import { createSupabaseCatalogue, supabaseFromEnv } from "./supabase"
import type { Catalogue } from "./types"

const FILE = path.join(process.cwd(), "data", "catalogue.json")

let instance: Catalogue | null = null

/** Server-side accessor. Uses Supabase when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set, else the local JSON file. */
export function getCatalogue(): Catalogue {
  if (instance) return instance
  const db = supabaseFromEnv()
  if (db) return (instance = createSupabaseCatalogue(db))
  const state: LocalState = fs.existsSync(FILE)
    ? { ...emptyState(), ...JSON.parse(fs.readFileSync(FILE, "utf-8")) }
    : emptyState()
  instance = createLocalCatalogue(state, (s) => {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, JSON.stringify(s, null, 2))
  })
  return instance
}
