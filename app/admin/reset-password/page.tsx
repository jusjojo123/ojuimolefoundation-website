import Link from "next/link"
import type { Metadata } from "next"
import { ResetPasswordForm } from "@/components/admin/password-forms"

export const metadata: Metadata = {
  title: "Choose a New Password | Ojú Ìmọ́lẹ̀ Media Foundation",
  robots: { index: false, follow: false },
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>
}) {
  const sp = await searchParams
  const token = typeof sp.token === "string" ? sp.token : ""

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16 bg-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
          <Link href="/" className="inline-block">
            <span className="gold-text-gradient font-heading text-2xl tracking-wide">Ojú Ìmọ́lẹ̀</span>
          </Link>
          <h1 className="font-heading text-3xl text-cream mt-6 mb-2">Choose a New Password</h1>
          <p className="text-cream/50 text-sm">Your reset link is valid for one hour.</p>
        </div>
        <div className="bg-card border border-border rounded-lg p-8 glow-gold">
          <ResetPasswordForm token={token} />
        </div>
      </div>
    </main>
  )
}
