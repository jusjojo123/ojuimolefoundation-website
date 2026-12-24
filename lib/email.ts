import "server-only"

export type EmailStatus = "ready" | "pending_verification" | "not_configured"

const FROM_NAME = "Ojú Ìmọ́lẹ̀ Media Foundation"

function getFromAddress(): string {
  if (process.env.RESEND_FROM_EMAIL) return process.env.RESEND_FROM_EMAIL
  const domain = process.env.RESEND_EMAIL_DOMAIN
  return domain
    ? `${FROM_NAME} <no-reply@${domain}>`
    : `${FROM_NAME} <onboarding@resend.dev>`
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

/**
 * Whether reset emails can actually be delivered. An API key alone is not
 * enough: Resend only sends from a domain once its DNS records are verified,
 * so check the domain and cache the answer for a few minutes.
 */
export async function getEmailStatus(): Promise<EmailStatus> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return "not_configured"

  const domain = process.env.RESEND_EMAIL_DOMAIN
  if (!domain) return "ready"

  try {
    const res = await fetch("https://api.resend.com/domains", {
      headers: { Authorization: `Bearer ${apiKey}` },
      next: { revalidate: 300 },
    })
    if (!res.ok) return "ready"
    const body = (await res.json()) as { data?: { name?: string; status?: string }[] }
    const match = body.data?.find((d) => d.name?.toLowerCase() === domain.toLowerCase())
    return match?.status === "verified" ? "ready" : "pending_verification"
  } catch {
    return "ready"
  }
}

const deliveryOutcomes = new Map<string, boolean>()

/** Remembers whether the email for a one-time link was actually accepted by Resend. */
export function rememberDelivery(link: string, sent: boolean) {
  deliveryOutcomes.set(link, sent)
  if (deliveryOutcomes.size > 100) {
    const oldest = deliveryOutcomes.keys().next().value
    if (oldest) deliveryOutcomes.delete(oldest)
  }
}

/** Reads and clears the recorded outcome for a one-time link. */
export function takeDeliveryOutcome(link: string): boolean | undefined {
  const outcome = deliveryOutcomes.get(link)
  deliveryOutcomes.delete(link)
  return outcome
}

/**
 * Sends transactional email through Resend when RESEND_API_KEY is configured.
 * Callers keep the recovery link available in the dashboard for when delivery
 * is unavailable or fails.
 */
export async function sendEmail(input: {
  to: string
  subject: string
  text: string
  html?: string
}): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { sent: false, error: "not_configured" }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: getFromAddress(),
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
