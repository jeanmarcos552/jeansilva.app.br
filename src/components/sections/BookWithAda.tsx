"use client"

import { useState, type FormEvent } from "react"
import { CalendarDays } from "lucide-react"
import { slotLabel } from "@/lib/ada/slot-label"
import type { Slot } from "@/lib/ada/calendar"

type Availability = { state: "ready" | "disabled" | "error"; slots: Slot[]; canBook?: boolean }
const endpoint = "/api/ada/calendar/booking"

export function BookWithAda() {
  const [availability, setAvailability] = useState<Availability>()
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [selection, setSelection] = useState("")
  const [confirmed, setConfirmed] = useState<Slot>()
  const [message, setMessage] = useState("")

  async function load() {
    setLoading(true)
    setMessage("")
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(14000) })
      if (!response.ok) throw new Error()
      const result: Availability = await response.json()
      setAvailability(result)
      setSelection("")
    } catch {
      setAvailability({ state: "error", slots: [] })
    } finally {
      setLoading(false)
    }
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const slot = availability?.slots.find(item => item.start === selection)
    if (!slot || sending || !availability?.canBook) return
    const email = new FormData(event.currentTarget).get("email")
    setMessage("")
    setSending(true)
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-ada-booking": "1" },
        body: JSON.stringify({ ...slot, email }),
        signal: AbortSignal.timeout(27000),
      })
      const data = await response.json()
      if (response.status === 409) {
        await load()
        setMessage("O horário já foi ocupado. Escolha outro horário disponível.")
      } else if (response.ok) {
        setConfirmed(data)
      } else {
        setMessage(data.error || "Não foi possível confirmar. Tente novamente.")
      }
    } catch {
      setMessage("Não foi possível verificar a confirmação. Tente novamente com o mesmo horário e e-mail.")
    } finally {
      setSending(false)
    }
  }

  return <div className="contactBooking">
    <button className="primary" type="button" aria-controls="ada-booking" aria-expanded={loading || Boolean(availability)}
      onClick={() => {
        if (availability) { setAvailability(undefined); setConfirmed(undefined); setMessage("") }
        else void load()
      }} disabled={loading || sending}><CalendarDays size={17}/> Agendar com a Ada</button>
    <div id="ada-booking" hidden={!loading && !availability} aria-busy={loading || sending}>
      {loading ? <p role="status">Consultando a agenda…</p>
        : confirmed ? <p role="status">Conversa confirmada para {slotLabel(confirmed)} (Brasília). Confira o convite no seu e-mail.</p>
        : availability?.state === "ready" ? <>
          {availability.slots.length ? <>
            <p id="ada-booking-window">Horários restantes de hoje e dos próximos dois dias úteis, no fuso de Brasília.</p>
            <form className="bookingForm" onSubmit={confirm} aria-describedby="ada-booking-window">
              <label>Horário disponível
                <select required value={selection} disabled={sending} onChange={event => setSelection(event.target.value)}>
                  <option value="">Escolha um horário</option>
                  {availability.slots.map(slot => <option key={slot.start} value={slot.start}>{slotLabel(slot)}</option>)}
                </select>
              </label>
              {availability.canBook && <>
                <label>E-mail para receber o convite<input name="email" type="email" autoComplete="email" maxLength={254} required disabled={sending}/></label>
                <button className="primary bookingSubmit" disabled={sending || !selection}>{sending ? "Confirmando…" : "Confirmar e receber convite"}</button>
              </>}
            </form>
            {!availability.canBook && <p role="status">Para confirmar o horário, fale diretamente com Jean pelo e-mail abaixo.</p>}
          </> : <p role="status">Sem horários livres até o fim dos próximos dois dias úteis. Podemos combinar por e-mail.</p>}
        </> : <p role="status">A agenda está indisponível agora. Podemos combinar um horário por e-mail.</p>}
      {message && <p role="alert">{message}</p>}
    </div>
  </div>
}
