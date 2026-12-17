import type { Entry } from "./store"

type Experience = {
  id: string
  company: string
  start: string
  end?: string
  technologies: string[]
}

// Employment periods and associated stacks from section 3 of Jean's career base.
const career: Experience[] = [
  { id: "EXP-01", company: "B/300", start: "2015-06", end: "2019-01", technologies: ["PHP", "JavaScript", "React.js", "MySQL", "APIs"] },
  { id: "EXP-02", company: "Interagi Tecnologia", start: "2019-02", end: "2021-03", technologies: ["PHP", "React.js", "JavaScript", "MySQL", "APIs RESTful"] },
  { id: "EXP-03", company: "Agência B2", start: "2021-04", end: "2021-07", technologies: ["PHP", "Laravel", "JavaScript", "MySQL"] },
  { id: "EXP-04", company: "Quasar Flash", start: "2021-08", end: "2023-06", technologies: ["React.js", "Next.js", "TypeScript", "JavaScript", "Redux", "Zustand", "Tailwind CSS", "Docker", "CI/CD", "SSR", "SSG"] },
  { id: "EXP-05", company: "Seja B2", start: "2023-07", end: "2026-06", technologies: ["React Native", "React", "TypeScript", "JavaScript", "Laravel", "PHP", "MySQL", "Node.js", "Firebase", "Git", "GitFlow", "GitHub Actions", "Fastlane", "Jest", "Detox", "Sentry", "Datadog", "APIs REST"] },
  { id: "EXP-06", company: "Seja B2", start: "2026-07", technologies: ["TypeScript", "Node.js", "PHP", "Laravel", "Claude Code", "Anthropic API", "LLMs", "agentes de IA", "APIs REST", "Flutter"] },
]

const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]

export function careerTerm(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim()
}

function dateFromText(text: string) {
  const match = text.match(/([a-z]+) de (20\d{2}|19\d{2})/)
  if (!match) return
  const month = months.findIndex(value => careerTerm(value) === match[1])
  if (month >= 0) return `${match[2]}-${String(month + 1).padStart(2, "0")}`
}

function readExperience(entry: Entry): Experience | undefined {
  const heading = entry.kind === "story" && entry.title.match(/^(EXP-\d+)\s+[-—–]\s+(.+)$/i)
  const period = entry.body.match(/^\*\*Per[ií]odo:\*\*\s*(.+)$/im)
  const stack = entry.body.match(/^\*\*Tecnologias associadas:\*\*\s*(.+)$/im)
  if (!heading || !period || !stack) return

  const [from, to] = careerTerm(period[1]).split(/\s+(?:a|ate)\s+/)
  const start = dateFromText(from)
  const end = to && dateFromText(to)
  if (!start || (!end && !/\b(?:atual|presente|data de atualizacao)\b/.test(to ?? "")) || (end && end < start)) return
  const technologies = stack[1].split(/[,;]|\s+\/\s+/).map(item => item.trim().replace(/\.$/, ""))
  return {
    id: heading[1].toUpperCase(), company: heading[2].replace(/\s+[/(].*$/, ""), start, end, technologies,
  }
}

function monthIndex(value: string) {
  const [year, month] = value.split("-").map(Number)
  return year * 12 + month - 1
}

export function experienceWith(terms: Set<string>, entries: Entry[], jobs?: string[]) {
  return durationOf(entries, job => (!jobs || jobs.includes(job.id)) &&
    job.technologies.some(technology => terms.has(careerTerm(technology))))
}

export function durationOf(entries: Entry[], includes: (job: Experience) => boolean, now = new Date()) {
  const byId = new Map(career.map(experience => [experience.id, experience]))
  const reviewed = new Set<string>()
  for (const entry of entries) {
    const experience = readExperience(entry)
    if (experience && !reviewed.has(experience.id)) {
      byId.set(experience.id, experience)
      reviewed.add(experience.id)
    }
  }
  const current = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", timeZone: "America/Sao_Paulo",
  }).formatToParts(now)
  const year = Number(current.find(part => part.type === "year")?.value)
  const month = Number(current.find(part => part.type === "month")?.value)
  const currentMonth = year * 12 + month - 1
  const matches = [...byId.values()].filter(job =>
    monthIndex(job.start) <= currentMonth && includes(job),
  ).sort((a, b) => a.start.localeCompare(b.start))
  if (!matches.length) return null

  let total = 0
  let coveredThrough = 0
  for (const job of matches) {
    const start = monthIndex(job.start)
    const end = job.end ? Math.min(monthIndex(job.end) + 1, currentMonth) : currentMonth
    total += Math.max(0, end - Math.max(start, coveredThrough))
    coveredThrough = Math.max(coveredThrough, end)
  }
  const first = matches[0]
  const [firstYear, firstMonth] = first.start.split("-")
  const years = Math.floor(total / 12)
  const remainder = total % 12
  const duration = [
    years ? `${years} ${years === 1 ? "ano" : "anos"}` : "",
    remainder ? `${remainder} ${remainder === 1 ? "mês" : "meses"}` : "",
  ].filter(Boolean).join(" e ") || "menos de um mês"
  return { duration, firstCompany: first.company, firstPeriod: `${months[Number(firstMonth) - 1]} de ${firstYear}` }
}

export const careerStack = [...new Set(career.flatMap(job => job.technologies))]

const careerScopes = [
  { name: "Quasar Flash", phrase: "na Quasar Flash", terms: /\b(?:quasar(?: flash)?|qflash)\b/, jobs: ["EXP-04"], detail: "Na Quasar Flash, Jean desenvolveu produtos web para o setor financeiro. Trabalhou com React, Next.js e TypeScript, com foco em desempenho, renderização no servidor e geração de páginas estáticas." },
  { name: "Seja B2", phrase: "na Seja B2", terms: /\b(?:seja b2|eformei|eplugin)\b/, jobs: ["EXP-05", "EXP-06"], detail: "Na Seja B2, Jean passou de desenvolvedor sênior full stack e mobile a engenheiro de IA. Liderou entregas de aplicativos de eventos e hoje desenvolve agentes que consultam sistemas e automatizam tarefas." },
  { name: "Interagi Tecnologia", phrase: "na Interagi Tecnologia", terms: /\binteragi(?: tecnologia)?\b/, jobs: ["EXP-02"], detail: "Na Interagi Tecnologia, Jean desenvolveu sistemas e APIs para órgãos públicos federais. Usou PHP, React e MySQL e ajudou a automatizar rotinas internas." },
  { name: "B/300", phrase: "na B/300", terms: /\bb[ /-]?300\b/, jobs: ["EXP-01"], detail: "Na B/300, Jean desenvolveu lojas virtuais e plataformas web, incluindo integrações de pagamento e logística e melhorias de desempenho e SEO." },
  { name: "Agência B2", phrase: "na Agência B2", terms: /\bagencia b2\b/, jobs: ["EXP-03"], detail: "Na Agência B2, Jean desenvolveu produtos digitais de eventos e educação. Um dos projetos foi uma plataforma para jogos estudantis." },
  { name: "Setor financeiro", phrase: "no setor financeiro", terms: /\b(?:mercado financeiro|setor financeiro|fintechs?|produtos (?:web )?financeiros)\b/, jobs: ["EXP-04"], detail: "Jean desenvolveu produtos web para o setor financeiro na Quasar Flash, com React, Next.js e TypeScript. O trabalho incluiu desempenho e renderização no servidor." },
  { name: "Setor público", phrase: "no setor público", terms: /\b(?:governo|setor publico|orgaos publicos|sistemas governamentais)\b/, jobs: ["EXP-02"], detail: "Jean desenvolveu sistemas institucionais e APIs para órgãos públicos federais na Interagi Tecnologia. Usou PHP, React e MySQL." },
  { name: "Agências de publicidade", phrase: "em agências de publicidade", terms: /\b(?:agencias? (?:de publicidade|de marketing|digital)|marketing digital|publicidade)\b/, jobs: ["EXP-01"], detail: "Na B/300, Jean trabalhou com plataformas web e lojas virtuais em um contexto de agência e marketing digital, com foco em SEO e desempenho." },
  { name: "Desenvolvimento mobile", phrase: "em desenvolvimento mobile", terms: /\b(?:desenvolvimento mobile|mobile|desenvolvimento de aplicativos)\b/, jobs: ["EXP-05"], detail: "Jean liderou entregas mobile na Seja B2, em aplicativos para eventos que usavam React Native. Trabalhou com câmera, QR Code, reconhecimento facial, testes e publicação nas lojas." },
  { name: "Engenharia de IA", phrase: "como engenheiro de IA", terms: /\b(?:(?:engenharia|engenheir[oa]) (?:de |em )(?:ia|inteligencia artificial)|inteligencia artificial|agentes? de ia|(?:com|em) ia)\b/, jobs: ["EXP-06"], detail: "Como engenheiro de IA na Seja B2, Jean desenvolve agentes que consultam APIs, bancos de dados e sistemas corporativos. Ele define quando uma ação exige revisão humana e acompanha a validação com usuários." },
]

export function findCareerScopes(question: string) {
  return careerScopes.filter(scope => scope.terms.test(question))
}
