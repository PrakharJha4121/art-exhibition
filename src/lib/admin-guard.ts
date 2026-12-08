import { cookies } from "next/headers"
import { SESSION_COOKIE, adminPassword, verifySession } from "./auth"

export async function isAdmin(): Promise<boolean> {
  const secret = adminPassword()
  if (!secret) return false
  const jar = await cookies()
  return verifySession(jar.get(SESSION_COOKIE)?.value, secret)
}
