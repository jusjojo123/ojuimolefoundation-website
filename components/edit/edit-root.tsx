import { getCurrentUser } from "@/lib/auth-helpers"
import { EditProvider } from "./edit-context"
import { EditToolbar } from "./edit-toolbar"
import type { ReactNode } from "react"

/**
 * Server wrapper for public pages. Detects whether the current visitor is a
 * signed-in Administrator or Super Admin and, if so, enables the inline
 * editing runtime plus the floating toolbar. Everyone else gets a plain,
 * non-interactive tree.
 */
export async function EditRoot({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  const canEdit = Boolean(user?.isAdmin)

  return (
    <EditProvider canEdit={canEdit} role={user?.role ?? null}>
      {children}
      <EditToolbar />
    </EditProvider>
  )
}
