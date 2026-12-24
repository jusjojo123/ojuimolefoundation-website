import Link from "next/link"
import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { getCurrentUser } from "@/lib/auth-helpers"
import { getEmailStatus } from "@/lib/email"
import { ForgotPasswordForm } from "@/components/admin/password-forms"

export const metadata: Metadata = {
  title: "Forgot Password | Ojú Ìmọ́lẹ̀ Media Foundation",
  robots: { index: false, follow: false },
}

export default async function ForgotPasswordPage() {
  const user = await getCurrentUser()
  if (user) redirect("/admin/dashboard")

  const emailStatus = await getEmailStatus()

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <Link href="/" className="inline-block">
            <span className="gold-text-gradient font-heading text-2xl tracking-wide">Ojú Ìmọ́lẹ̀</span>
          </Link>
          <h1 className="font-heading text-3xl text-cream mt-6 mb-2">Reset Your Password</h1>
          <p className="text-cream/50 text-sm">Account recovery for authorised administrators.</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-8 glow-gold">
          <ForgotPasswordForm emailStatus={emailStatus} />
        </div>
      </div>
    </main>
  )
}
