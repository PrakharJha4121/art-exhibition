import { createHmac, timingSafeEqual } from "node:crypto"

export const SESSION_COOKIE = "admin_session"

const hmac = (secret: string) => createHmac("sha256", secret).update("admin-session-v1").digest("hex")

/** Stateless session token: only someone who knows the secret can mint it. */
export function signSession(secret: string): string {
  return hmac(secret)
}

export function verifySession(token: string | undefined, secret: string): boolean {
  if (!token) return false
  const a = Buffer.from(token)
  const b = Buffer.from(hmac(secret))
  return a.length === b.length && timingSafeEqual(a, b)
}

export function checkPassword(given: string, expected: string): boolean {
  if (!given || !expected) return false
  const a = createHmac("sha256", "pw").update(given).digest()
  const b = createHmac("sha256", "pw").update(expected).digest()
  return timingSafeEqual(a, b)
}

/** The admin password. In production ADMIN_PASSWORD must be set; a dev default keeps local preview working. */
export function adminPassword(): string {
  const p = process.env.ADMIN_PASSWORD
  if (p) return p
  if (process.env.NODE_ENV === "production") return ""
  return "admin123"
}
