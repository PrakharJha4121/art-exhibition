import { NextResponse } from "next/server"
import { getCatalogue } from "@/lib/catalogue"

export const dynamic = "force-dynamic"

export async function GET() {
  // Executes a lightweight DB read so Supabase stays active (prevents 7-day free-tier pause).
  await getCatalogue().getSettings()
  const mode = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" : "local"
  return NextResponse.json(
    { ok: true, mode, ts: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  )
}
