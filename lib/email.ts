import "server-only"

export function isEmailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY)
}

/**
 * Sends transactional email through Resend when RESEND_API_KEY is configured.
 * When it is not, callers fall back to in-dashboard recovery links.
 */
export async function sendEmail(input: {
  to: string
  subject: string
  text: string
  html?: string
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { sent: false, error: "not_configured" }

  const from =
    process.env.RESEND_FROM_EMAIL ?? "Ojú Ìmọ́lẹ̀ Media Foundation <onboarding@resend.dev>"

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        ...(input.html ? { html: input.html } : {}),
      }),
    })
    if (!res.ok) {
      const body = await res.text().catch(() => "")
      console.log("[v0] Resend error:", res.status, body.slice(0, 300))
      return { sent: false, error: `Resend responded ${res.status}` }
    }
    return { sent: true }
  } catch (err) {
    console.log("[v0] sendEmail failed:", err)
    return { sent: false, error: "network_error" }
  }
}
