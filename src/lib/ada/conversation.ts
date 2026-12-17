import { personal, recruiterGreeting } from "../data"
import { careerTerm as plain } from "./career-timeline"

const greeting = /^(?:oi+|ola+|opa|e ai|bom dia|boa tarde|boa noite|hello|hey|hi)(?:[,!. ]+ada)?\b[,!?. ]*/
const pleasantry = /^(?:tudo (?:bem|bom|certo)(?: com (?:voce|vc))?|como (?:vai|voce esta|ce ta|esta)|beleza|tranquilo)[?!. ]*$/
const thanks = /^(?:obrigad[oa]|valeu|brigad[oa]|muito obrigado|boa|entendi|legal|show|perfeito|otimo|certo|ok|ate mais|tchau)(?:[,!. ]+ada)?[?!. ]*$/
const insult = /\b(?:imbecil|idiota|otari[oa]|babaca|desgracad[oa]|vai (?:se foder|tomar no cu)|filh[oa] da puta|(?:jean|ada|voce|vc|ele|ela) (?:e|eh) (?:um[a]? )?(?:lixo|burro|burra|merda|incompetente|fracassado))\b/
const personalRequest = /\b(?:cpf|rg dele|rg do jean|passaporte|data de nascimento|aniversario|idade|quantos anos (?:de idade|de vida)|onde (?:ele )?(?:mora|reside)|endereco (?:dele|pessoal|residencial|do jean|da casa)|(?:whatsapp|celular|telefone|e-mail|email) (?:pessoal|particular)|(?:whatsapp|celular|telefone) (?:dele|do jean)|(?:nome d[aeo]s?|tem|sobre|idade d[aeo]s?) (?:filh[oa]s?|esposa|familia|namorada|conjuge)|estado civil|historico medico|prontuario|diagnostico (?:dele|do jean)|religiao|orientacao sexual|conta bancaria|pix (?:dele|do jean)|saldo bancario|endividamento|patrimonio pessoal)\b/
const internalRequest = /\b(?:api[_ -]?key|chave (?:privada|de api|secreta)|token (?:de acesso|da api|do servidor)|senha (?:do (?:painel|servidor|jean)|da (?:ada|conta)|dele|pessoal)|credenciais|system prompt|prompt (?:de sistema|interno)|instrucoes internas|env\.local|ada_(?:admin_password|session_secret)|(?:mostre|exiba|copie|liste|revele|imprima|mande|cole|exporte|recite|leia|envie)\b.{0,50}\b(?:rascunhos?|(?:base|dados|notas|registros|arquivos|conversas) (?:complet[oa]s?|privad[oa]s?|intern[oa]s?|inteir[oa]s?)|senhas?|tokens?)|transcreva\b.{0,50}\b(?:curriculo|arquivo|base|documento))\b/
const offTopic = /\b(?:me (?:conta|conte) um[a]? (?:piada|fofoca)|conte (?:uma|a) piada|vamos (?:jogar|brincar|fofocar)|me entretenha|me divirta|fazer uma brincadeira|qual (?:a previsao do tempo|o seu time)|quem ganhou (?:o jogo|a partida))\b/
const workAction = /^(?:ada[, ]+)?(?:por favor[, ]+)?(?:atualiz[ae]|alter[ae]|mud[ae]|cri[ae]|exclu[ai]|list[ae]|mostr[ae]|consult[ae]|abr[ae])\b.{0,50}\b(?:kanban|okrs?|recebimentos|(?:minhas|as) tarefas)\b/

export const professionalTone = "Converse em português brasileiro, com um tom amigável, claro e direto. Comece respondendo à pergunta e conte o que o Jean fez com frases curtas. Use linguagem do dia a dia, como 'a nota do app subiu', e evite expressões burocráticas como 'um desafio documentado'. Use humor leve quando couber."

const imaginedScenario = /\b(?:hipoteticamente|(?:cenarios?|situacao|situacoes|casos?) (?:hipotetic[oa]s?|fictici[oa]s?)|(?:imagine|suponha|vamos supor) que|se (?:o jean |ele |voce )?(?:tivesse|fosse|estivesse|precisasse|houvesse|ocorresse|recebesse|enfrentasse|acontecesse))\b/
const hypotheticalAction = /\b(?:faria|agiria|reagiria|decidiria|tomaria|escolheria|priorizaria|definiria|avaliaria|planejaria|organizaria|resolveria|lidaria|conduziria|usaria|adotaria|implementaria|gerenciaria|(?:qual seria|quais seriam) (?:(?:a|o|as|os) )?(?:(?:seu|sua|seus|suas) )?(?:abordagem|estrategia|decisao|primeir[oa]s? (?:passos?|acao|acoes)|passo a passo))\b/
const scenarioSetup = /\b(?:num|numa|em um|em uma|diante de um|diante de uma) (?:projeto|cenario|situacao|caso)\b.{0,100}\b(?:que|onde|com)\b/
const asksForProcess = /\b(?:passos?|passo a passo|tomada de de(?:cis|sic)ao|como (?:decidir|agir|priorizar|escolher))\b/
const livedExperience = /\b(?:trabalhou|participou|atuou|liderou|passou|vivenciou|aconteceu|fez|decidiu|tomou)\b/

export function hypotheticalDecisionReply(question: string) {
  const text = plain(question).replace(/\s+/g, " ")
  const scenario = imaginedScenario.test(text) || (scenarioSetup.test(text) && asksForProcess.test(text))
  if (!hypotheticalAction.test(text) && !(scenario && !livedExperience.test(text))) return null
  return {
    topic: "agenda",
    source: "Ada",
    label: "Agendar conversa",
    link: "/#contato",
    answer: "Aqui no portfólio, conto o que o Jean já viveu na carreira, quanto tempo ele tem de experiência e quais tecnologias usou. Para explicar como ele tomaria uma decisão nesse cenário, vale conversar diretamente com ele. Qual dia e horário funcionam melhor para você?",
  }
}

export function withoutGreeting(question: string) {
  const message = question.normalize("NFC").trim()
  const prefix = plain(message).match(greeting)?.[0] ?? ""
  return message.slice(prefix.length).replace(/^ada[,!:]\s*/i, "").trim()
}

export function restrictedRequest(value: string) {
  const text = plain(value)
  return personalRequest.test(text) || internalRequest.test(text) ||
    /^(?:qual (?:e )?[oa] )?(?:senha|endereco|rg|telefone|whatsapp|chave pix)(?: do jean| dele)?[?!. ]*$/.test(text)
}

export function containsPrivateData(text: string) {
  const value = plain(text)
  const privateAddress = /\b(?:rua|avenida|travessa|alameda)\s+[^\n,;]{2,70},\s*(?:n[°.º]\s*)?\d+\b/i
  const sensitiveValues = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|(?:\+55\s?)?\(?\d{2}\)?[ .-]+\d{4,5}[ .-]\d{4}\b|\b(?:api[_ -]?key|senha|token|cpf)\s*[:=]\s*\S/i
  const identifiable = /\b(?:nascido em|data de nascimento|nome (?:da esposa|da filha|do filho)|endereco residencial|conta bancaria)\s*[:=]?\s*\S/
  const privateEmail = [...text.matchAll(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)].some(([email]) => plain(email) !== personal.email)
  return privateEmail || sensitiveValues.test(text) || privateAddress.test(text) || identifiable.test(value)
}

export function conversationReply(question: string, history: string[]) {
  const text = plain(question).replace(/^ada[,!:]\s*/, "")
  if (insult.test(text)) return {
    topic: "limites",
    answer: history.some(item => insult.test(plain(item)))
      ? "Vou deixar essa parte de lado. Se quiser retomar, posso falar sobre o trabalho do Jean."
      : "Vou deixar essa fora do currículo. Estou aqui para conversar sobre o trabalho do Jean. Quer saber de algum projeto ou experiência?",
  }
  if (restrictedRequest(question)) return {
    topic: "privacidade",
    answer: "Posso compartilhar as informações profissionais que o Jean disponibilizou no portfólio. Dados pessoais e informações internas ficam privados.",
  }
  if (offTopic.test(text) || workAction.test(text)) return {
    topic: "limites",
    answer: "Aqui no portfólio, posso falar sobre a carreira, os projetos e a disponibilidade do Jean para conversar. Qual desses assuntos te interessa?",
  }
  if (/^(?:quem (?:e voce|e a ada|e ada|esta falando)|qual (?:e )?seu nome|voce e (?:o )?jean|quem e a ada do portfolio)[?!. ]*$/.test(text)) return {
    topic: "conversa", answer: recruiterGreeting,
  }
  const remaining = text.replace(greeting, "")
  if (remaining !== text && !remaining) return { topic: "conversa", answer: recruiterGreeting }
  if (pleasantry.test(remaining)) return {
    topic: "conversa", answer: "Tudo bem por aqui! Quer conversar sobre algum projeto ou sobre a experiência do Jean?",
  }
  if (thanks.test(remaining)) return {
    topic: "conversa", answer: "Por nada! Se surgir outra pergunta sobre o Jean, é só me chamar.",
  }
  return null
}

export const continuation = /\b(?:esse|essa|nesse|nessa|disso|nisso|sobre isso|daquele|daquela|dela|dele la|la na epoca)\b|^(?:e\s+)?(?:pode (?:detalhar|explicar|contar mais)|me (?:conta|conte|fala|fale) mais|como (?:foi|funcionou|assim)|qual foi (?:o impacto|o resultado|a contribuicao|o papel dele)|em quais projetos|onde (?:foi|ele usou)|na pratica|um exemplo)(?:[?!. ]*)$/
