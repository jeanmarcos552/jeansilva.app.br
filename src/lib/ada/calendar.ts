import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto"
import { AdaError, readStore, type Schedule } from "./store"
import { secret } from "./security"

const googleToken = "https://oauth2.googleapis.com/token"
const freeBusyScope = "https://www.googleapis.com/auth/calendar.freebusy"
const eventScope = "https://www.googleapis.com/auth/calendar.events.owned"
const googleCalendar = "https://www.googleapis.com/calendar/v3"
export const timeZone = "America/Sao_Paulo"

export function calendarConfig() {
  const id = process.env.ADA_GOOGLE_CLIENT_ID
  const clientSecret = process.env.ADA_GOOGLE_CLIENT_SECRET
  const publicUrl = process.env.ADA_PUBLIC_URL
  if (!id || !clientSecret || !publicUrl || !secret()) return null
  let base: URL
  try { base = new URL(publicUrl) } catch { return null }
  if (base.protocol !== "https:" && !(base.protocol === "http:" && ["localhost", "127.0.0.1"].includes(base.hostname))) return null
  return { id, clientSecret, base: base.origin, callback: new URL("/api/ada/calendar/callback", base).href }
}

export function authorizationUrl(state: string, verifier: string) {
  const config = calendarConfig()
  if (!config) throw new AdaError("Configure a integração do Google Agenda no servidor.", 503)
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth")
  url.search = new URLSearchParams({
    client_id: config.id, redirect_uri: config.callback, response_type: "code",
    scope: freeBusyScope + " " + eventScope, state, access_type: "offline", prompt: "consent",
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  }).toString()
  return url
}

function encryptionKey() {
  const key = secret()
  if (!key) throw new AdaError("Configure a chave do painel.", 503)
  return createHash("sha256").update("ada-calendar:" + key).digest()
}

export function encryptToken(token: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv)
  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()])
  return [iv, cipher.getAuthTag(), ciphertext].map(value => value.toString("base64url")).join(".")
}

function decryptToken(saved: string) {
  const [iv, tag, ciphertext] = saved.split(".").map(value => Buffer.from(value, "base64url"))
  const cipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv)
  cipher.setAuthTag(tag)
  return Buffer.concat([cipher.update(ciphertext), cipher.final()]).toString("utf8")
}

async function exchange(parameters: Record<string, string>) {
  const config = calendarConfig()
  if (!config) throw new AdaError("A agenda ainda não está configurada.", 503)
  const response = await fetch(googleToken, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(6000),
    body: new URLSearchParams({ client_id: config.id, client_secret: config.clientSecret, ...parameters }),
  })
  if (!response.ok) throw new AdaError("A autorização da agenda não está disponível.", 503)
  return await response.json()
}

export async function connectCalendar(code: string, verifier: string) {
  const config = calendarConfig()
  if (!config) throw new AdaError("Configure a integração do Google Agenda no servidor.", 503)
  const token = await exchange({
    grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: config.callback,
  })
  if (typeof token.refresh_token !== "string" || !token.refresh_token) {
    throw new AdaError("O Google não retornou permissão para consulta contínua.", 503)
  }
  return {
    calendarToken: encryptToken(token.refresh_token),
    calendarCanBook: typeof token.scope === "string" && token.scope.split(/\s+/).includes(eventScope),
  }
}

type Interval = { start: number; end: number }
export type Slot = { start: string; end: string }
const minute = 60_000
const dayLength = 24 * 60 * minute
const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
  minute: "2-digit", hourCycle: "h23",
})

function parts(timestamp: number) {
  const values = Object.fromEntries(formatter.formatToParts(timestamp).map(part => [part.type, part.value]))
  return { date: values.year + "-" + values.month + "-" + values.day, time: values.hour + ":" + values.minute }
}

function localTimestamp(date: string, time: string) {
  const target = Date.parse(date + "T" + time + ":00Z")
  let timestamp = target
  for (let attempt = 0; attempt < 3; attempt++) {
    const rendered = parts(timestamp)
    const renderedUtc = Date.parse(rendered.date + "T" + rendered.time + ":00Z")
    if (renderedUtc === target) return timestamp
    timestamp += target - renderedUtc
  }
  return NaN
}

function bookingEndDay(today: number) {
  let day = today
  for (let businessDays = 0; businessDays < 2;) {
    day += dayLength
    const weekday = new Date(day).getUTCDay()
    if (weekday >= 1 && weekday <= 5) businessDays++
  }
  return day
}

export function chooseSlots(schedule: Schedule, busy: Interval[], now: number, question: string, booking = false): Slot[] {
  const today = Date.parse(parts(now).date + "T00:00:00Z")
  const range = question.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  const askedDate = range.match(/\b20\d{2}-\d{2}-\d{2}\b/)?.[0] ??
    (/\bamanha\b/.test(range) ? new Date(today + dayLength).toISOString().slice(0, 10) :
      /\bhoje\b/.test(range) ? parts(now).date : undefined)
  const weekdays = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"]
  const askedDay = weekdays.findIndex(label => new RegExp("\\b" + label + "\\b").test(range))
  const afternoon = /a tarde|de tarde|periodo da tarde/.test(range)
  const morning = /de manha|pela manha|periodo da manha/.test(range)
  const slots: Slot[] = []
  const lastDay = booking ? bookingEndDay(today) : today + 13 * dayLength
  const limit = booking ? Infinity : 3
  for (let dateNumber = today; dateNumber <= lastDay && slots.length < limit; dateNumber += dayLength) {
    const day = new Date(dateNumber)
    const date = day.toISOString().slice(0, 10)
    if (askedDate && date !== askedDate || askedDay !== -1 && askedDay !== day.getUTCDay()) continue
    const weekday = day.getUTCDay()
    if (!schedule.weekdays.includes(weekday) || (booking && (weekday === 0 || weekday === 6))) continue
    const start = localTimestamp(date, afternoon && schedule.start < "12:00" ? "12:00" : schedule.start)
    const end = localTimestamp(date, morning && schedule.end > "12:00" ? "12:00" : schedule.end)
    const duration = schedule.minutes * minute
    let fromDay = 0
    for (let slot = start; slot + duration <= end && slots.length < limit && (booking || fromDay < 2); slot += duration) {
      if (slot < now + (booking ? 0 : 2 * 60 * minute) || busy.some(item => item.start < slot + duration && item.end > slot)) continue
      slots.push({ start: new Date(slot).toISOString(), end: new Date(slot + duration).toISOString() })
      fromDay++
    }
  }
  return slots
}

async function accessToken(calendarToken: string): Promise<string> {
  const { access_token } = await exchange({ grant_type: "refresh_token", refresh_token: decryptToken(calendarToken) })
  if (typeof access_token !== "string" || !access_token) throw new AdaError("Agenda indisponível agora.", 503)
  return access_token
}

function calendarRequest(path: string, token: string, init: RequestInit = {}) {
  return fetch(googleCalendar + path, {
    ...init, cache: "no-store", signal: AbortSignal.timeout(6000),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
  })
}

async function busyIntervals(token: string, now: number, end: number): Promise<Interval[]> {
  const availability = await calendarRequest("/freeBusy", token, {
    method: "POST",
    body: JSON.stringify({
      timeMin: new Date(now).toISOString(),
      timeMax: new Date(end).toISOString(),
      timeZone, items: [{ id: "primary" }],
    }),
  })
  if (!availability.ok) throw new AdaError("Agenda indisponível agora.", 503)
  const calendars = (await availability.json()).calendars as Record<string, { busy?: unknown; errors?: unknown[] }> | undefined
  const calendar = calendars?.primary ?? (calendars && Object.keys(calendars).length === 1 ? Object.values(calendars)[0] : undefined)
  if (!Array.isArray(calendar?.busy) || calendar.errors?.length) throw new AdaError("Agenda indisponível agora.", 503)
  const busy: Interval[] = calendar.busy.map((item: { start?: string; end?: string }) => ({
    start: Date.parse(item.start ?? ""), end: Date.parse(item.end ?? ""),
  }))
  if (busy.some(item => !Number.isFinite(item.start) || !Number.isFinite(item.end) || item.start >= item.end)) {
    throw new AdaError("Agenda indisponível agora.", 503)
  }
  return busy
}

export async function suggestSlots(question: string, booking = false) {
  const { schedule, calendarToken, calendarCanBook } = readStore()
  if (!schedule.enabled || !calendarToken) return { state: "disabled" as const, slots: [] }
  try {
    const token = await accessToken(calendarToken)
    const now = Date.now()
    const end = booking ? bookingWindowEnd(now) : now + 14 * dayLength
    const busy = await busyIntervals(token, now, end)
    return { state: "ready" as const, slots: chooseSlots(schedule, busy, now, question, booking), canBook: Boolean(calendarCanBook) }
  } catch {
    return { state: "error" as const, slots: [] }
  }
}

function bookingWindowEnd(now: number) {
  const today = Date.parse(parts(now).date + "T00:00:00Z")
  const nextDay = new Date(bookingEndDay(today) + dayLength).toISOString().slice(0, 10)
  return localTimestamp(nextDay, "00:00")
}

// The Ada store runs on one server process. Serialize confirmations around the fresh free/busy check.
let confirming = false

export async function bookSlot(start: string, end: string, email: string): Promise<Slot> {
  const timestamp = Date.parse(start)
  const finish = Date.parse(end)
  if (!Number.isFinite(timestamp) || !Number.isFinite(finish) ||
      new Date(timestamp).toISOString() !== start || new Date(finish).toISOString() !== end ||
      finish <= timestamp || finish - timestamp > 60 * minute) {
    throw new AdaError("Selecione um dos horários exibidos.")
  }
  const { schedule, calendarToken, calendarCanBook } = readStore()
  const key = secret()
  if (!schedule.enabled || !calendarToken || !calendarCanBook || !key) throw new AdaError("A confirmação pela agenda está indisponível.", 503)
  if (confirming) throw new AdaError("Outra confirmação está em andamento. Tente novamente em instantes.", 429)
  confirming = true
  try {
    const token = await accessToken(calendarToken)
    const eventId = createHmac("sha256", key).update("portfolio-meeting:" + start + ":" + end + ":" + email).digest("hex")
    const collection = "/calendars/primary/events"
    const prior = await calendarRequest(collection + "/" + eventId + "?fields=status", token)
    if (prior.ok && (await prior.json()).status === "confirmed") return { start, end }
    if (prior.status !== 404) throw new AdaError("Não foi possível confirmar este horário.", 503)
    const now = Date.now()
    const busy = await busyIntervals(token, now, bookingWindowEnd(now))
    if (timestamp < Date.now() || !chooseSlots(schedule, busy, now, "", true).some(slot => slot.start === start && slot.end === end)) {
      throw new AdaError("Este horário não está mais disponível. Consulte os horários atualizados.", 409)
    }
    const event = await calendarRequest(collection + "?sendUpdates=all", token, {
      method: "POST",
      body: JSON.stringify({
        id: eventId, summary: "Conversa profissional com Jean Marcos",
        start: { dateTime: start, timeZone }, end: { dateTime: end, timeZone },
        attendees: [{ email }], guestsCanInviteOthers: false, visibility: "private",
      }),
    })
    if (!event.ok) throw new AdaError("Não foi possível confirmar este horário. Tente novamente.", 503)
    return { start, end }
  } finally {
    confirming = false
  }
}
