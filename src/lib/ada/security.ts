import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { AdaError } from "./store"

export const sessionCookie = "ada_panel"
const sessionSeconds = 60 * 60 * 8

export function secret() {
  const key = process.env.ADA_SESSION_SECRET
  return key && key.length >= 32 ? key : null
}

export function panelConfigured() {
  const passwordLength = process.env.ADA_ADMIN_PASSWORD?.length ?? 0
  const localPreview = process.env.ADA_LOCAL_PREVIEW === "1" &&
    process.env.HOSTNAME === "127.0.0.1" && process.env.ADA_PUBLIC_URL === "http://127.0.0.1:3137"
  return Boolean(secret() && passwordLength >= (localPreview ? 6 : 12) && passwordLength <= 512)
}

function constantMatch(left: string, right: string) {
  const digest = (value: string) => createHash("sha256").update(value).digest()
  return timingSafeEqual(digest(left), digest(right))
}

function signature(value: string) {
  const key = secret()
  return key ? createHmac("sha256", key).update(value).digest("base64url") : ""
}

export function cookieOptions() {
  return { httpOnly: true, secure: process.env.ADA_PUBLIC_URL?.startsWith("https:") ?? process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" }
}

export async function login(password: unknown) {
  if (!panelConfigured()) throw new AdaError("O acesso ao painel ainda precisa ser configurado no servidor.", 503)
  if (typeof password !== "string" || password.length > 512 || !constantMatch(password, process.env.ADA_ADMIN_PASSWORD!)) {
    throw new AdaError("Senha incorreta.", 401)
  }
  const value = Math.floor(Date.now() / 1000 + sessionSeconds) + "." + randomBytes(24).toString("base64url")
  const jar = await cookies()
  jar.set(sessionCookie, value + "." + signature(value), { ...cookieOptions(), maxAge: sessionSeconds })
}

export async function authenticated() {
  if (!panelConfigured()) return false
  const value = (await cookies()).get(sessionCookie)?.value ?? ""
  const [expiration, nonce, signed, extra] = value.split(".")
  return Boolean(nonce && signed && !extra && Number(expiration) > Date.now() / 1000 &&
    constantMatch(signed, signature(expiration + "." + nonce)))
}

export async function requireAdmin() {
  if (!await authenticated()) throw new AdaError("Entre no painel para continuar.", 401)
}

export async function jsonBody(request: Request, maximum = 20000) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new AdaError("Envie JSON.", 415)
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") throw new AdaError("Origem inválida.", 403)
  if (Number(request.headers.get("content-length")) > maximum) throw new AdaError("A mensagem é muito longa.", 413)
  const reader = request.body?.getReader()
  if (!reader) throw new AdaError("Envie uma mensagem.")
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maximum) {
        await reader.cancel()
        throw new AdaError("A mensagem é muito longa.", 413)
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }
  try {
    const payload = JSON.parse(Buffer.concat(chunks).toString("utf8"))
    if (typeof payload === "object" && payload !== null && !Array.isArray(payload)) {
      return payload as Record<string, unknown>
    }
  } catch {
    // A malformed body gets the same public error as a missing body.
  }
  throw new AdaError("Envie um objeto JSON.")
}

const windows = new Map<string, { reset: number; count: number }>()

export function limit(name: string, maximum: number, duration: number) {
  const now = Date.now()
  let activation = windows.get(name)
  if (!activation || activation.reset <= now) {
    activation = { reset: now + duration, count: 0 }
    windows.set(name, activation)
  }
  if (++activation.count > maximum) throw new AdaError("Muitas tentativas. Tente novamente em instantes.", 429)
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } })
}

export function failure(error: unknown) {
  if (error instanceof AdaError) return json({ error: error.message }, error.status)
  console.error("Ada request failed:", error instanceof Error ? error.name : typeof error)
  return json({ error: "A Ada não conseguiu concluir a operação. Tente novamente." }, 500)
}
