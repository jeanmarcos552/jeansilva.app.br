import { bookSlot, suggestSlots } from "@/lib/ada/calendar"
import { failure, json, jsonBody, limit } from "@/lib/ada/security"
import { AdaError, textField } from "@/lib/ada/store"

export async function GET() {
  try {
    limit("booking-availability", 90, 60_000)
    return json(await suggestSlots("", true))
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: Request) {
  try {
    if (request.headers.get("x-ada-booking") !== "1") throw new AdaError("Origem inválida.", 403)
    const input = await jsonBody(request, 1200)
    const email = textField(input.email, 254, 5).toLowerCase()
    if (!/^[^@\s,<>]+@[^@\s,<>]+\.[^@\s,<>]+$/.test(email)) throw new AdaError("Informe um e-mail válido.")
    const start = textField(input.start, 24, 24)
    const end = textField(input.end, 24, 24)
    limit("booking-confirmation", 15, 60_000)
    return json(await bookSlot(start, end, email))
  } catch (error) {
    return failure(error)
  }
}
