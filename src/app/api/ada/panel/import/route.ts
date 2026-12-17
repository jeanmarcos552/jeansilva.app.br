import { importCareerMarkdown } from "@/lib/ada/career-import"
import { failure, json, jsonBody, limit, requireAdmin } from "@/lib/ada/security"
import { AdaError, textField } from "@/lib/ada/store"

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-ada-panel") !== "1") throw new AdaError("Origem inválida.", 403)
    await requireAdmin()
    limit("career-import", 6, 60_000)
    const { markdown } = await jsonBody(request, 180_000)
    return json(importCareerMarkdown(textField(markdown, 100_000, 10)))
  } catch (error) {
    return failure(error)
  }
}
