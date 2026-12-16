"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { AdaReply } from "../reply"
import type { Reply } from "@/lib/ada/replies"

const suggestions = ["Como foi sua trajetória profissional?", "Conte sobre um projeto de IA.", "Podemos marcar uma conversa?"]

export function RecruitingChat() {
  const [turns, setTurns] = useState<{ question: string; reply: Reply }[]>([])
  const [pending, setPending] = useState("")
  const [input, setInput] = useState("")
  const [failure, setFailure] = useState<{ question: string; message: string }>()
  const scroll = useRef<HTMLDivElement>(null)
  const request = useRef<AbortController | null>(null)

  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight
  }, [turns, pending, failure])
  useEffect(() => () => request.current?.abort(), [])

  async function ask(raw: string) {
    const question = raw.trim()
    if (question.length < 2 || request.current) return
    const controller = new AbortController()
    request.current = controller
    setFailure(undefined)
    setInput(draft => draft.trim() === question ? "" : draft)
    setPending(question)
    try {
      const result = await fetch("/api/ada/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history: turns.slice(-3).map(turn => turn.question) }),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(26000)]),
      })
      if (!result.ok) {
        const message = result.status === 429
          ? "Muitas consultas neste minuto. Aguarde um instante antes de tentar novamente."
          : "Não consegui responder a esta pergunta."
        setFailure({ question, message })
        return
      }
      const reply: Reply = await result.json()
      setTurns(previous => [...previous.slice(-29), { question, reply }])
    } catch (issue) {
      if (!controller.signal.aborted) {
        const message = issue instanceof TypeError ? "Perdi a conexão com o servidor."
          : issue instanceof DOMException && issue.name === "TimeoutError" ? "A consulta demorou mais que o esperado."
          : "Não consegui responder a esta pergunta."
        setFailure({ question, message })
      }
    } finally {
      if (request.current === controller) request.current = null
      setPending("")
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void ask(input)
  }

  return <div className="ada-card ada-chat">
    <div className="ada-feed" role="log" aria-live="polite" ref={scroll} tabIndex={0}>
      <p>Olá, sou a Ada. Posso contar sobre os projetos do Jean, falar sobre a experiência dele ou sugerir um horário para vocês conversarem.</p>
      {turns.map((turn, index) => <div key={index}>
        <p className="ada-question">{turn.question}</p>
        <AdaReply reply={turn.reply}/>
      </div>)}
      {pending && <><p className="ada-question">{pending}</p><p role="status">Consultando as fontes…</p></>}
      {failure && <div>
        <p className="ada-question">{failure.question}</p>
        <p className="ada-alert" role="alert">{failure.message}</p>
        <button type="button" className="ada-quiet" onClick={() => ask(failure.question)}>Tentar novamente</button>
      </div>}
    </div>
    {!turns.length && <div className="ada-chips">
      {suggestions.map(question => <button type="button" className="ada-quiet" disabled={Boolean(pending)} key={question} onClick={() => ask(question)}>{question}</button>)}
    </div>}
    <form onSubmit={submit} className="ada-compose">
      <input aria-label="Pergunta para Ada" placeholder="Pergunte sobre a experiência do Jean" value={input} onChange={event => setInput(event.target.value)} minLength={2} maxLength={600} required/>
      <button className="ada-primary" disabled={Boolean(pending)}>Enviar <span aria-hidden="true">↑</span></button>
    </form>
  </div>
}
