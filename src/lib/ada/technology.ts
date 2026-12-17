import { projects, skills } from "../data"
import { careerStack, careerTerm as plain, durationOf, experienceWith, findCareerScopes } from "./career-timeline"
import { continuation } from "./conversation"
import type { Entry } from "./store"

type TechnologyAnswer =
  | { clarification: string }
  | { general: true }
  | {
      answer: string
      facts: Entry[]
      projectEvidence: { name: string; url?: string }[]
      fromCareer: boolean
    }

const aliases: Record<string, string[]> = {
  TypeScript: ["TS"],
  JavaScript: ["JS"],
  "React.js": ["React", "ReactJS"],
  "React Native": ["ReactNative"],
  "Next.js": ["NextJS", "Next JS"],
  "Node.js": ["NodeJS", "Node JS"],
  "Tailwind CSS": ["Tailwind"],
  "APIs RESTful": ["API REST", "APIs REST", "REST API"],
  PostgreSQL: ["Postgres"],
}

const publishedContexts: Record<string, string> = {
  TypeScript: "Há registro de uso profissional de TypeScript em 2021, na Quasar Flash, em produtos web financeiros com React e Next.js. Jean também usou TypeScript em aplicativos React Native na Seja B2.",
}

function matchingTerm(text: string, name: string) {
  const escaped = plain(name).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp("(?<![\\p{L}\\d])" + escaped + "(?![\\p{L}\\d])", "u").exec(text)
}

const publicProjects = projects.filter(project => project.status !== "em-breve")
const knownAliases = new Set(Object.values(aliases).flat().map(plain))
const publicNames = [
  ...new Set([...Object.keys(aliases), ...careerStack, ...skills.flatMap(group => group.items), ...publicProjects.flatMap(project => project.stack)]),
].filter(name => !knownAliases.has(plain(name)) || Object.hasOwn(aliases, name))

function findTechnologies(question: string, entries: Entry[]) {
  const labels = new Map(publicNames.map(name => [name, new Set([name, ...(aliases[name] ?? [])])]))
  const owners = new Map([...labels].flatMap(([name, terms]) => [...terms].map(term => [plain(term), name] as const)))
  for (const { kind, title, aliases: extra } of entries) {
    if (kind !== "technical" || title.length > 50 || /[?:]/.test(title)) continue
    const name = owners.get(plain(title)) ?? title
    const terms = labels.get(name) ?? new Set([name])
    for (const term of extra.split(/[,;\n]/).map(word => word.trim())) {
      const owner = owners.get(plain(term))
      if (term.length >= 2 && term.length <= 24 && (!owner || owner === name)) terms.add(term)
    }
    labels.set(name, terms)
  }
  const parts = [...labels].flatMap(([name, terms]) =>
    [...terms].flatMap(term => {
      const result = matchingTerm(question, term)
      return result ? [{ name, start: result.index, end: result.index + result[0].length }] : []
    }),
  ).sort((a, b) => a.start - b.start || b.end - a.end)
  let end = -1
  return [...new Set(parts.filter(part => {
    if (part.start < end) return false
    end = part.end
    return true
  }).map(part => part.name))].slice(0, 3)
}

export const durationQuestion = /\b(?:quantos? anos|ha quanto tempo|quanto tempo|desde quando|desde que ano|tempo de experiencia|por quantos meses|quantos meses)\b|^(?:e )?quantos[?!. ]*$/
const generalExperience = /\b(?:experiencia (?:geral|total)|(?:engenharia|desenvolvimento) de software|em (?:software|programacao)|trajetoria profissional|carreira profissional)\b/
const generalChoice = /^(?:a |o |em )?(?:geral|total|experiencia geral|software)[?!. ]*$/
const wantsExample = /\b(?:projetos?|exemplos?|na pratica|onde (?:ele )?(?:usou|utilizou|aplicou))\b/

function namedScope(question: string, duration: boolean) {
  if (generalExperience.test(plain(question))) return
  if (!duration) {
    return question.match(/\b(?:experi[eê]ncia|trabalhou|trabalha|usou|usa|utiliza|utilizou) (?:de|com) ([A-Z][\w.+#-]*(?: [A-Z][\w.+#-]*)?)\s*[?!.]?$/)?.[1]
  }
  const term = question.match(/\b(?:com|usando|em) (.{2,70}?)\s*[?!.]?$/i)?.[1]
  if (term && !/^(?:ela|ele|isso|(?:ess[ae]|aquel[ae]|est[ae]) (?:tecnologia|linguagem|stack|area|empresa)|que tecnologia)$/i.test(plain(term))) return term
}

function shortChoice(question: string, names: string[]) {
  const choice = question.replace(/^(?:e |sobre |com |em |de |so )/, "").replace(/[?!.]+$/, "").replace(/ mesmo$/, "").trim()
  return names.length === 1 && [names[0], ...(aliases[names[0]] ?? [])].some(term => plain(term) === choice)
}

function previousScope(history: string[], entries: Entry[]) {
  for (let index = history.length - 1; index >= 0; index--) {
    const question = history[index]
    const normalized = plain(question)
    const names = findTechnologies(normalized, entries)
    const areas = findCareerScopes(normalized)
    if (names.length || areas.length) return { names, areas, general: false }
    if (generalExperience.test(normalized) || generalChoice.test(normalized)) return { names: [], areas: [], general: true }
    if (!continuation.test(normalized) && (!durationQuestion.test(normalized) || namedScope(question, true))) break
  }
  return { names: [], areas: [], general: false }
}

export function technologyAnswer(question: string, entries: Entry[], history: string[]): TechnologyAnswer | null {
  const normalized = plain(question)
  const previous = plain(history.at(-1) ?? "")
  let names = findTechnologies(normalized, entries)
  let areas = findCareerScopes(normalized)
  const duration = durationQuestion.test(normalized) ||
    (durationQuestion.test(previous) && (shortChoice(normalized, [...names, ...areas.map(area => area.name)]) || generalChoice.test(normalized)))
  if (!names.length && !areas.length) {
    if (duration && (generalExperience.test(normalized) || generalChoice.test(normalized))) return { general: true }
    const term = namedScope(question, duration)
    if (term) {
      return {
        answer: duration
          ? `A base de carreira não informa o tempo de experiência de Jean com ${term}.`
          : `A base de carreira não confirma experiência específica de Jean com ${term}.`,
        facts: [],
        projectEvidence: [],
        fromCareer: false,
      }
    }
    if (!duration && !continuation.test(normalized)) return null
    const scope = previousScope(history, entries)
    if (!duration && !scope.names.length && !scope.areas.length) return null
    if (scope.general && duration) return { general: true }
    if (scope.names.length > 1 || scope.areas.length > 1 || (!scope.names.length && !scope.areas.length)) {
      const choices = [...scope.names, ...scope.areas.map(area => area.name)]
      const clarification = choices.length
        ? `Você quer saber sobre ${new Intl.ListFormat("pt-BR", { type: "disjunction" }).format(choices)}?`
        : duration ? "Você quer saber o tempo total de experiência do Jean em software ou o tempo com alguma tecnologia específica?"
          : "De qual tecnologia ou projeto você gostaria de ver um exemplo?"
      return { clarification }
    }
    names = scope.names
    areas = scope.areas
  }

  if (!names.length) {
    const answer = areas.map(area => {
      if (!duration) return area.detail
      const time = durationOf(entries, job => area.jobs.includes(job.id))
      if (!time) return `Não tenho datas confirmadas para estimar o tempo ${area.phrase}. ${area.detail}`
      const amount = time.duration === "menos de um mês" ? time.duration : "cerca de " + time.duration
      return `Jean tem ${amount} de experiência registrada ${area.phrase}, a partir de ${time.firstPeriod}. ${area.detail}`
    }).join("\n\n")
    return { answer, facts: [], projectEvidence: [], fromCareer: true }
  }

  const facts: Entry[] = []
  const projectEvidence: { name: string; url?: string }[] = []
  let fromCareer = false
  const answer = names.map(name => {
    const record = entries.find(entry => entry.kind === "technical" && plain(entry.title) === plain(name))
      ?? entries.find(entry => entry.kind === "technical" &&
        entry.aliases.split(/[,;\n]/).some(term => plain(term.trim()) === plain(name)))
    if (record) facts.push(record)
    const matchNames = new Set([name, ...(aliases[name] ?? [])].map(plain))
    const examples = publicProjects.filter(project => project.stack.some(item => matchNames.has(plain(item))))
    const example = examples[0]
    const context = publishedContexts[name] ?? (example ? `Jean usou ${name} no projeto ${example.title}.` : "")
    if (!duration && wantsExample.test(normalized) && examples.length && !areas.length) {
      for (const project of examples.slice(0, 2)) {
        if (!projectEvidence.some(item => item.name === project.title)) projectEvidence.push({ name: project.title, url: project.github || undefined })
      }
      return examples.slice(0, 2).map(project => `Um exemplo de ${name} é ${project.title}. ${project.description}`).join("\n\n")
    }
    if (example && (!record || name === "TypeScript") && !areas.length) projectEvidence.push({ name: example.title, url: example.github || undefined })
    const detail = record?.body.replace(/^(?:\s*(?:EXP|PROJ)-\d{2}\s*[,;:.]?)+/i, "").trim()
    const excerpt = detail ? detail.split(/\n\s*\n/)[0].slice(0, 480) : ""
    const evidence = excerpt
      ? matchingTerm(plain(excerpt), name) ? excerpt : `A base registra ${name} nas competências de Jean. ${excerpt}`
      : context || `${name} consta nas competências de Jean. A base ainda não detalha um projeto específico com essa tecnologia.`
    if (!duration) return evidence
    const area = areas.length ? " " + new Intl.ListFormat("pt-BR").format(areas.map(item => item.phrase)) : ""
    const time = experienceWith(matchNames, entries, areas.length ? areas.flatMap(item => item.jobs) : undefined)
    if (time) {
      fromCareer = true
      const amount = time.duration === "menos de um mês" ? time.duration : "cerca de " + time.duration
      return `Jean tem ${amount} de experiência registrada com ${name}${area}. O primeiro uso registrado${area ? " nesse recorte" : ""} foi na ${time.firstCompany}, a partir de ${time.firstPeriod}.`
    }
    if (area) return `Não tenho datas confirmadas de uso de ${name}${area} para calcular esse período.`
    const explicit = excerpt.split(/(?<=[.!?])\s+/).find(sentence => {
      const scope = plain(sentence).match(/\b\d+(?:[.,]\d+)?\s+(?:anos?|mes(?:es)?)\s+(?:de (?:experiencia|uso|trabalho)\s+)?(?:com|em|usando)\s+(.+)/)?.[1]
      return scope && matchingTerm(scope, name)?.index === 0
    })
    if (explicit) return explicit
    return `A base não informa o total de anos de experiência com ${name}. ${publishedContexts[name] ?? evidence}`
  }).join("\n\n")

  return { answer, facts, projectEvidence, fromCareer }
}
