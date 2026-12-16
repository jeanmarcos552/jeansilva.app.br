import { cookies } from "next/headers"
import { randomBytes } from "node:crypto"
import { authorizationUrl } from "@/lib/ada/calendar"
import { cookieOptions, failure, requireAdmin } from "@/lib/ada/security"

export async function GET() {
  try {
    await requireAdmin()
    const state = randomBytes(24).toString("base64url")
    const verifier = randomBytes(48).toString("base64url")
    const url = authorizationUrl(state, verifier)
    const jar = await cookies()
    jar.set("ada_google_oauth", state + "." + verifier, { ...cookieOptions(), maxAge: 600 })
    return Response.redirect(url, 303)
  } catch (error) {
    return failure(error)
  }
}
