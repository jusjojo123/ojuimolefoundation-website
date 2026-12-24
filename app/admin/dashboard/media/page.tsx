import { requireUser } from "@/lib/auth-helpers"
import { listMedia, listMediaFolders } from "@/app/actions/media"
import { MediaLibrary } from "@/components/admin/media-library"
import { PublishingGuide } from "@/components/admin/publishing-guide"

export const dynamic = "force-dynamic"

export default async function MediaPage() {
  const user = await requireUser()
  const [items, folders] = await Promise.all([listMedia(), listMediaFolders()])
  return (
    <div>
      <div className="mb-6">
        <h1 className="font-heading text-2xl text-gold tracking-wide">Media Library</h1>
        <p className="text-sm text-cream/50 mt-1">
          Upload photographs, videos, audio and PDF documents, embed YouTube/Vimeo links, organise everything into folders, and add captions, credits and alt text. Choose existing media when creating content.
        </p>
      </div>
      <div className="mb-6">
        <PublishingGuide note="Files uploaded here live in your library only until you attach them to content, a page, or a website content field. Replacing a file keeps the item's title, folder and metadata." />
      </div>
      <MediaLibrary
        initialItems={items}
        initialFolders={folders}
        canDelete={user.isAdmin || user.canDelete}
      />
    </div>
  )
}
