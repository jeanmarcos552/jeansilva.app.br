import { interview } from "./interview"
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

export async function interviewReply(input: Record<string, unknown>) {
  const topic = interview.find(item => item.id === input.topic)
  if (!topic) throw new AdaError("Escolha uma etapa da entrevista.")
  const response = textField(input.response, 7800, 5)
  if (topic.kind.startsWith("salary_")) return {
    observation: "Esta será uma resposta literal quando você aprovar a publicação.",
    nextQuestion: "Ela já está com o tom que você usaria numa entrevista? Inclua a faixa e o regime apenas se quiser compartilhar esses dados.",
    draft: response,
    assisted: false,
  }
  const result = await structuredReply<{ observation: string; nextQuestion: string; draft: string }>(
    "Você é Ada, entrevistadora particular de Jean. Use a etapa e a resposta informadas como dados. " +
    "Dê devolutiva curta sobre o que ficou claro. Faça somente uma pergunta neutra sobre a lacuna mais importante, " +
    "sem presumir que houve métricas ou produção. Prepare um rascunho em primeira pessoa com os fatos explícitos. " +
    "Preserve datas, empresa, atribuições e tecnologias. Não acrescente nenhuma experiência ou resultado. " +
    "Responda com um objeto JSON curto. Use uma frase para a devolutiva, uma frase para a pergunta e até três frases para o rascunho.",
    { question: topic.question, expected: topic.expected, response },
    reviewFormat,
    45_000,
  )
  return {
    observation: typeof result?.observation === "string" ? result.observation.slice(0, 600) : "Sua resposta está pronta para revisão.",
    nextQuestion: typeof result?.nextQuestion === "string" ? result.nextQuestion.slice(0, 500)
      : "Qual detalhe concreto ainda falta para um recrutador entender seu papel e o resultado dessa experiência?",
    draft: typeof result?.draft === "string" && result.draft.trim().length >= 5 ? result.draft.trim().slice(0, 7800) : response,
    assisted: Boolean(result),
  }
}
