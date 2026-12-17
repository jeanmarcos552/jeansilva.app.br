import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto"
import { AdaError } from "./store"

type Invitation = { digest: Buffer; expires: number; lastSeen: number }
type Job = {
  id: string
  prompt: string
  format: object
  claimed: boolean
  finish: (result: unknown) => void
}

let invitation: Invitation | undefined
let job: Job | undefined
const digest = (code: string) => createHash("sha256").update(code).digest()

export function codexConnection() {
  const now = Date.now()
  const paired = Boolean(invitation && invitation.expires > now)
  return { paired, online: paired && Boolean(job?.claimed || (invitation && now - invitation.lastSeen < 12_000)) }
}

export function disconnectCodex() {
  invitation = undefined
  job?.finish(null)
}

export function pairCodex() {
  disconnectCodex()
  const code = randomBytes(24).toString("base64url")
  invitation = { digest: digest(code), expires: Date.now() + 2 * 60 * 60 * 1000, lastSeen: 0 }
  return { code }
}

export function authorizeCodex(authorization: string | null) {
  const code = authorization?.match(/^Bearer ([\w-]{32})$/)?.[1]
  if (!code || !invitation || Date.now() >= invitation.expires || !timingSafeEqual(digest(code), invitation.digest)) {
    throw new AdaError("Conexão do Codex expirada ou inválida. Gere um código no painel.", 401)
  }
  invitation.lastSeen = Date.now()
}

export function nextCodexReview() {
  if (!job || job.claimed) return { job: null }
  job.claimed = true
  return { job: { id: job.id, prompt: job.prompt, format: job.format } }
}

export function finishCodexReview(id: unknown, result: unknown) {
  if (!job?.claimed || job.id !== id) throw new AdaError("Revisão encerrada.", 409)
  job.finish(result)
}

export function reviewWithCodex(system: string, input: object, format: object, signal: AbortSignal) {
  if (signal.aborted || job || !codexConnection().online) return null
  return new Promise<unknown>(resolve => {
    function finish(result: unknown) {
      clearTimeout(timeout)
      signal.removeEventListener("abort", cancel)
      job = undefined
      resolve(result)
    }
    const cancel = () => finish(null)
    const timeout = setTimeout(cancel, 45_000)
    signal.addEventListener("abort", cancel, { once: true })
    job = { id: randomUUID(), prompt: system + "\n\nDados da entrevista em JSON:\n" + JSON.stringify(input),
      format, claimed: false, finish }
  })
}
