import { answerRecruiter } from "@/lib/ada/replies"
import { AdaError, textField } from "@/lib/ada/store"
import { failure, json, jsonBody, limit } from "@/lib/ada/security"
import { slotLabel } from "@/lib/ada/slot-label"

export async function POST(request: Request) {
  try {
    const input = await jsonBody(request, 16000)
    const question = textField(input.question, 600, 2)
    const rawHistory = input.history ?? []
    if (!Array.isArray(rawHistory) || rawHistory.length > 6) throw new AdaError("Histórico inválido.")
    const history = rawHistory.map(item => textField(item, 600, 2))
    limit("recruiter", 60, 60_000)
    const reply = await answerRecruiter(question, history)
    if (input.withSlotText === true && reply.slots?.length) {
      reply.answer += "\n\n" + reply.slots.map(slot => slotLabel(slot, reply.timeZone)).join("\n")
    }
    return json(reply)
  } catch (error) {
    return failure(error)
  }
}
