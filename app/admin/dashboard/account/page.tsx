import { requireUser, ROLE_LABELS } from "@/lib/auth-helpers"
import { ChangePasswordForm } from "@/components/admin/password-forms"

export default async function AccountPage() {
  const user = await requireUser()

  return (
    <div className="flex flex-col gap-8 max-w-2xl">
      <div>
        <h1 className="font-heading text-3xl text-cream">My Account</h1>
        <p className="text-cream/50 text-sm mt-1">
          Your profile details and password. Keep your credentials private.
        </p>
      </div>

      <section className="rounded-lg bg-card border border-border p-6 grid sm:grid-cols-2 gap-4 text-sm">
        <div>
          <p className="text-cream/40 uppercase tracking-wider text-xs mb-1">Name</p>
          <p className="text-cream">{user.name}</p>
        </div>
        <div>
          <p className="text-cream/40 uppercase tracking-wider text-xs mb-1">Email</p>
          <p className="text-cream break-all">{user.email}</p>
        </div>
        <div>
          <p className="text-cream/40 uppercase tracking-wider text-xs mb-1">Role</p>
          <p className="text-gold">{ROLE_LABELS[user.role]}</p>
        </div>
        <div>
          <p className="text-cream/40 uppercase tracking-wider text-xs mb-1">Content permissions</p>
          <p className="text-cream/70">
            {user.canPublish ? "Can publish" : "Drafts only"} · {user.canDelete ? "Can delete" : "No delete"}
          </p>
        </div>
      </section>

      <section className="rounded-lg bg-card border border-border p-6">
        <h2 className="font-heading text-xl text-cream mb-1">Change Password</h2>
        <p className="text-sm text-cream/50 mb-5">
          You will stay signed in on this device; other sessions will be signed out.
        </p>
        <ChangePasswordForm />
      </section>
    </div>
  )
}
