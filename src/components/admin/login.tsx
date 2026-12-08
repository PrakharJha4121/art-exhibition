"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

export function AdminLogin() {
  const router = useRouter()
  const [error, setError] = React.useState("")
  const [busy, setBusy] = React.useState(false)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setError("")
    const password = new FormData(e.currentTarget).get("password")
    const res = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) })
    setBusy(false)
    if (res.ok) router.refresh()
    else setError((await res.json()).error ?? "Login failed")
  }

  return (
    <main className="grid min-h-screen place-items-center bg-zinc-950 p-5">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 border border-zinc-800 bg-zinc-900 p-6">
        <h1 className="text-xl font-semibold">Admin sign in</h1>
        <input name="password" type="password" required autoFocus placeholder="Password" autoComplete="current-password"
          className="w-full border border-zinc-700 bg-zinc-950 p-3 text-base" />
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <button disabled={busy} className="w-full bg-white p-3 font-medium text-black disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  )
}
