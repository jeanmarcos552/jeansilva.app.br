import { cookies } from "next/headers"
import { calendarConfig } from "@/lib/ada/calendar"
import { interviewReply } from "@/lib/ada/coach"
import { authorizeCodex, codexConnection, disconnectCodex, finishCodexReview, nextCodexReview, pairCodex } from "@/lib/ada/codex-review"
import { answerRecruiter } from "@/lib/ada/replies"
import { AdaError, readStore, removeEntry, saveEntry, saveSettings, textField, updateStore } from "@/lib/ada/store"
import { authenticated, failure, json, jsonBody, limit, login, panelConfigured, requireAdmin, sessionCookie } from "@/lib/ada/security"

export async function GET() {
  try {
    const configured = panelConfigured()
    if (!await authenticated()) return json({ authenticated: false, configured })
    const { entries, voice, schedule, calendarToken, calendarCanBook } = readStore()
    return json({ authenticated: true, configured, entries, voice, schedule,
      calendar: { configured: Boolean(calendarConfig()), connected: Boolean(calendarToken), canBook: Boolean(calendarCanBook) } })
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-ada-panel") !== "1") throw new AdaError("Origem inválida.", 403)
    const input = await jsonBody(request, 30000)
    if (input.action === "login") {
      limit("login", 12, 60_000)
      await login(input.password)
      return json({ ok: true })
    }
    if (input.action === "codex-poll" || input.action === "codex-complete") {
      authorizeCodex(request.headers.get("authorization"))
      limit("codex-worker", 60, 60_000)
      if (input.action === "codex-poll") return json(nextCodexReview())
      finishCodexReview(input.id, input.result)
      return json({ ok: true })
    }
    await requireAdmin()
    switch (input.action) {
      case "logout": {
        disconnectCodex()
        const jar = await cookies()
        jar.delete(sessionCookie)
        return json({ ok: true })
      }
      case "codex-pair":
        limit("codex-pair", 10, 60_000)
        return json(pairCodex())
      case "codex-status":
        return json(codexConnection())
      case "codex-disconnect":
        disconnectCodex()
        return json({ ok: true })
      case "interview":
        limit("interview", 12, 60_000)
        return json(await interviewReply(input, request.signal))
      case "preview":
        limit("preview", 20, 60_000)
        return json(await answerRecruiter(textField(input.question, 600, 2), [], true))
      case "save":
        return json(saveEntry(input))
      case "delete":
        removeEntry(textField(input.id, 40, 1), input.revision)
        return json({ ok: true })
      case "settings":
        saveSettings(input)
        return json({ ok: true })
      case "disconnect":
        updateStore(database => {
          delete database.calendarToken
          delete database.calendarCanBook
          database.schedule.enabled = false
        })
        return json({ ok: true })
      default:
        throw new AdaError("Ação inválida.")
    }
  } catch (error) {
    return failure(error)
  }
}
