import { isAdmin } from "@/lib/admin-guard"
import { AdminLogin } from "@/components/admin/login"
import { AdminDashboard } from "@/components/admin/dashboard"

export const dynamic = "force-dynamic"
export const metadata = { title: "Admin", robots: { index: false, follow: false } }

export default async function AdminPage() {
  return (await isAdmin()) ? <AdminDashboard /> : <AdminLogin />
}
