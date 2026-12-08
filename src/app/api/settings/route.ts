import { NextResponse } from "next/server"
import { getCatalogue } from "@/lib/catalogue"

export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json(await getCatalogue().getSettings())
}
