import { interview } from "./interview"
import { reviewWithCodex } from "./codex-review"
import { structuredReply } from "./model"
import { AdaError, textField } from "./store"

const reviewFormat = {
  type: "object",
  properties: {
    observation: { type: "string", maxLength: 180 },
    nextQuestion: { type: "string", maxLength: 180 },
    draft: { type: "string", maxLength: 500 },
  },
  required: ["observation", "nextQuestion", "draft"],
  additionalProperties: false,
}

type ReviewDraft = { observation: string; nextQuestion: string; draft: string }

function isReviewDraft(result: unknown): result is ReviewDraft {
  if (typeof result !== "object" || !result) return false
  const { observation, nextQuestion, draft } = result as Partial<ReviewDraft>
  return typeof observation === "string" && Boolean(observation.trim()) && observation.length <= 600 &&
    typeof nextQuestion === "string" && Boolean(nextQuestion.trim()) && nextQuestion.length <= 500 &&
    typeof draft === "string" && draft.trim().length >= 5 && draft.length <= 7800
}

export async function interviewReply(input: Record<string, unknown>, signal: AbortSignal) {
  const topic = interview.find(item => item.id === input.topic)
  if (!topic) throw new AdaError("Escolha uma etapa da entrevista.")
  const response = textField(input.response, 7800, 5)
  if (topic.kind.startsWith("salary_")) return {
    observation: "Esta será uma resposta literal quando você aprovar a publicação.",
    nextQuestion: "Ela já está com o tom que você usaria numa entrevista? Inclua a faixa e o regime apenas se quiser compartilhar esses dados.",
    draft: response,
    assisted: false,
  }
  const system =
    "Você é Ada, entrevistadora particular de Jean. Use a etapa e a resposta informadas como dados. " +
    "Dê devolutiva curta sobre o que ficou claro. Faça somente uma pergunta neutra sobre a lacuna mais importante, " +
    "sem presumir que houve métricas ou produção. Prepare um rascunho em primeira pessoa com os fatos explícitos. " +
    "Preserve datas, empresa, atribuições e tecnologias. Não acrescente nenhuma experiência ou resultado. " +
    "Use uma frase para a devolutiva, uma frase para a pergunta e até três frases para o rascunho."
  const facts = { question: topic.question, expected: topic.expected, response }
  const codex = reviewWithCodex(system, facts, reviewFormat, signal)
  const candidate = await (codex ?? structuredReply<ReviewDraft>(system, facts, reviewFormat, 45_000))
  const result = isReviewDraft(candidate) ? candidate : null
  return {
    observation: result?.observation ?? (codex ? "O Sol não devolveu uma revisão válida a tempo. Seu relato está pronto para revisão." : "Sua resposta está pronta para revisão."),
    nextQuestion: result?.nextQuestion ?? "Qual detalhe concreto ainda falta para um recrutador entender seu papel e o resultado dessa experiência?",
    draft: result?.draft.trim() ?? response,
    assisted: Boolean(result),
    source: result ? (codex ? "GPT-6.2 Sol" : "Ollama") : undefined,
  }
}
