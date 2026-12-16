import { cookies } from "next/headers"
import { calendarConfig, connectCalendar } from "@/lib/ada/calendar"
import { failure, requireAdmin } from "@/lib/ada/security"
import { AdaError, updateStore } from "@/lib/ada/store"

export async function GET(request: Request) {
  let panel: URL | undefined
  try {
    await requireAdmin()
    const config = calendarConfig()
    if (!config) throw new AdaError("A agenda ainda não está configurada.", 503)
    panel = new URL("/ada/painel", config.base)
    const jar = await cookies()
    const [state, verifier] = jar.get("ada_google_oauth")?.value.split(".") ?? []
    jar.delete("ada_google_oauth")
    const params = new URL(request.url).searchParams
    const code = params.get("code")
    if (!state || !verifier || state !== params.get("state") || !code || params.has("error")) {
      throw new AdaError("Autorização do Google inválida ou cancelada.")
    }
    const authorization = await connectCalendar(code, verifier)
    updateStore(database => Object.assign(database, authorization))
    panel.searchParams.set("agenda", "conectada")
    return Response.redirect(panel, 303)
  } catch (error) {
    if (!panel) return failure(error)
    panel.searchParams.set("agenda", "erro")
    return Response.redirect(panel, 303)
  }
}
