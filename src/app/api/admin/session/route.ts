import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { SESSION_COOKIE, adminPassword, checkPassword, signSession } from "@/lib/auth"

export async function POST(req: Request) {
  const { password } = await req.json().catch(() => ({ password: "" }))
  const expected = adminPassword()
  if (!expected) return NextResponse.json({ error: "ADMIN_PASSWORD is not configured" }, { status: 500 })
  if (!checkPassword(String(password ?? ""), expected)) return NextResponse.json({ error: "Wrong password" }, { status: 401 })
  const jar = await cookies()
  jar.set(SESSION_COOKIE, signSession(expected), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
  return NextResponse.json({ ok: true })
}
