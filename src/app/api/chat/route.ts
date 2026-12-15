import { askProfile } from "@/lib/profile"

let requests = 0
let windowStart = Date.now()

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return new Response(null, { status: 415 })
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") return new Response(null, { status: 403 })
  const length = Number(request.headers.get("content-length"))
  if (!length || length > 4096) return new Response(null, { status: 413 })

  const payload = await request.json().catch(() => null)
  const question = typeof payload?.question === "string" ? payload.question.trim() : ""
  const previous = payload?.previous ?? []
  if (!question || question.length > 500 || !Array.isArray(previous) ||
      previous.length > 3 || previous.some(item => typeof item !== "string" || item.length > 32)) {
    return new Response(null, { status: 400 })
  }

  if (Date.now() - windowStart >= 60_000) {
    requests = 0
    windowStart = Date.now()
  }
  if (++requests > 40) return new Response(null, { status: 429 })
  return Response.json(await askProfile(question, previous), { headers: { "Cache-Control": "no-store" } })
}
