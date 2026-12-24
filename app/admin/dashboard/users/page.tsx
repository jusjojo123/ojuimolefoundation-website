import { requireSuperAdmin } from "@/lib/auth-helpers"
import { listUsers } from "@/app/actions/users"
import { listRecoveryLinks } from "@/app/actions/auth"
import { isEmailConfigured } from "@/lib/email"
import { UserManager } from "@/components/admin/user-manager"

export const dynamic = "force-dynamic"

export default async function UsersPage() {
  const user = await requireSuperAdmin()
  const [users, recoveryLinks] = await Promise.all([listUsers(), listRecoveryLinks()])

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-3xl text-cream">Team &amp; Roles</h1>
        <p className="text-cream/50 text-sm mt-1">
          Add Super Admins, Administrators and Editors, manage their permissions, and help them recover access.
        </p>
      </div>
      <UserManager
        users={users}
        currentUserId={user.id}
        recoveryLinks={recoveryLinks}
        emailConfigured={isEmailConfigured()}
      />
    </div>
  )
}
