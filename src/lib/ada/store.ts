import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { randomUUID } from "node:crypto"
import { join, resolve } from "node:path"
import { kinds, type Kind } from "./interview"

export type Status = "draft" | "published"
export type Entry = {
  id: string
  revision: number
  kind: Kind
  title: string
  body: string
  aliases: string
  source: string
  original?: string
  topic?: string
  status: Status
  updated: string
}
export type Schedule = {
  enabled: boolean
  weekdays: number[]
  start: string
  end: string
  minutes: number
}
type Database = {
  version: 1
  entries: Entry[]
  voice: string
  schedule: Schedule
  calendarToken?: string
  calendarCanBook?: boolean
}

export class AdaError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message)
  }
}

export const initialSchedule: Schedule = {
  enabled: false,
  weekdays: [1, 2, 3, 4, 5],
  start: "09:00",
  end: "17:00",
  minutes: 30,
}

export function readStore(): Database {
  try {
    const data = JSON.parse(readFileSync(/* turbopackIgnore: true */ join(directory(), "ada.json"), "utf8"))
    if (data.version !== 1 || !Array.isArray(data.entries)) throw new Error("Formato de dados inválido")
    return data
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error
    return { version: 1, entries: [], voice: "", schedule: initialSchedule }
  }
}

function directory() {
  return resolve(process.env.ADA_DATA_DIR || ".ada-private")
}

// Runs synchronously on the single Node process. Rename keeps readers on a complete snapshot.
export function updateStore<T>(update: (database: Database) => T): T {
  const database = readStore()
  const result = update(database)
  const dir = directory()
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const temporary = join(dir, randomUUID() + ".tmp")
  try {
    writeFileSync(temporary, JSON.stringify(database), { mode: 0o600, flag: "wx", flush: true })
    renameSync(temporary, join(dir, "ada.json"))
  } finally {
    rmSync(temporary, { force: true })
  }
  return result
}

export function textField(value: unknown, maximum: number, minimum = 0) {
  const text = typeof value === "string" ? value.trim() : ""
  if (text.length < minimum || text.length > maximum) throw new AdaError("Revise os campos e os limites de texto.")
  return text
}

export function saveEntry(input: Record<string, unknown>) {
  if (typeof input.kind !== "string" || !Object.hasOwn(kinds, input.kind) ||
      (input.status !== "draft" && input.status !== "published")) {
    throw new AdaError("Categoria ou estado inválido.")
  }
  const kind = input.kind as Kind
  const status = input.status as Status
  const title = textField(input.title, kind === "highlight" ? 60 : 150, 3)
  const body = textField(input.body, kind === "highlight" ? 200 : 8000, 5)
  const aliases = textField(input.aliases, 350)
  const source = textField(input.source, 350)
  if (source) {
    let address: URL
    try { address = new URL(source) } catch { throw new AdaError("Informe um link HTTPS válido.") }
    if (address.protocol !== "https:" || address.username || address.password) {
      throw new AdaError("Informe um link HTTPS sem credenciais.")
    }
  }

  return updateStore(database => {
    const existing = database.entries.find(entry => entry.id === input.id)
    if (input.id && (!existing || existing.revision !== input.revision)) {
      throw new AdaError("Esse registro mudou. Recarregue o painel antes de editar.", 409)
    }
    if (!existing && database.entries.length >= 600) throw new AdaError("Limite de 600 registros atingido.")
    if (status === "published" && kind.startsWith("salary_") &&
        database.entries.some(entry => entry.id !== existing?.id && entry.kind === kind && entry.status === "published")) {
      throw new AdaError("Já existe uma resposta publicada para esta pergunta salarial. Atualize-a ou retire-a de publicação.", 409)
    }
    const entry: Entry = {
      id: existing?.id ?? randomUUID(),
      revision: (existing?.revision ?? 0) + 1,
      kind, title, body, aliases, source, status,
      topic: existing?.topic ?? (textField(input.topic, 40) || undefined),
      original: existing?.original ?? (textField(input.original, 8000) || undefined),
      updated: new Date().toISOString(),
    }
    database.entries = database.entries.filter(candidate => candidate.id !== entry.id)
    database.entries.unshift(entry)
    return entry
  })
}

export function removeEntry(id: string, revision: unknown) {
  updateStore(database => {
    const entry = database.entries.find(item => item.id === id)
    if (!entry || entry.revision !== revision) throw new AdaError("Esse registro mudou. Recarregue o painel.", 409)
    database.entries = database.entries.filter(item => item.id !== id)
  })
}

export function saveSettings(input: Record<string, unknown>) {
  const voice = textField(input.voice, 2400)
  const options = input.schedule as Partial<Schedule> | undefined
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/
  if (!options || typeof options.enabled !== "boolean" || !Array.isArray(options.weekdays) ||
      !options.weekdays.length || options.weekdays.some(day => !Number.isInteger(day) || day < 0 || day > 6) ||
      typeof options.start !== "string" || typeof options.end !== "string" ||
      !time.test(options.start) || !time.test(options.end) || options.start >= options.end ||
      ![15, 30, 45, 60].includes(options.minutes ?? 0)) {
    throw new AdaError("Escolha dias, intervalo de atendimento e duração válidos.")
  }
  const schedule = { ...options, weekdays: [...new Set(options.weekdays)] } as Schedule
  updateStore(database => { database.voice = voice; database.schedule = schedule })
}
