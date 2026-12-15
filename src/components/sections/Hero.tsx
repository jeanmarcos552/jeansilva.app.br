"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState } from "react"
import { ArrowDown, ArrowUp, ArrowUpRight, Sparkles, X, Move, Pause, Play, RotateCcw } from "lucide-react"
import { personal } from "@/lib/data"

const Core = dynamic(() => import("../Core"), { ssr: false })
const prompts = ["Como funciona a Ada?", "Quais resultados alcançou?", "Projetos com Flutter no GitHub?"]

type Message = {
  question: string
  topic: string
  answer: string
  source: string
  label: string
  link: string
  evidence?: { name: string; url: string; detail: string }[]
}

export function Hero() {
  const [chat, setChat] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [pending, setPending] = useState("")
  const [error, setError] = useState("")
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [webgl, setWebgl] = useState<boolean>()
  const [drag, setDrag] = useState({ x: 0, y: 0 })
  const input = useRef<HTMLInputElement>(null)
  const feed = useRef<HTMLDivElement>(null)
  const art = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const latest = messages.at(-1)

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => setPaused(media.matches)
    sync()
    media.addEventListener("change", sync)
    let checked = false
    const observer = new IntersectionObserver(([entry]) => {
      setHidden(!entry.isIntersecting)
      if (!checked && entry.isIntersecting) {
        checked = true
        const probe = document.createElement("canvas").getContext("webgl2")
        setWebgl(Boolean(probe))
        probe?.getExtension("WEBGL_lose_context")?.loseContext()
      }
    })
    observer.observe(art.current!)
    return () => {
      observer.disconnect()
      media.removeEventListener("change", sync)
    }
  }, [])

  useEffect(() => {
    if (chat) {
      input.current?.focus({ preventScroll: true })
      feed.current?.scrollTo(0, feed.current.scrollHeight)
    }
  }, [chat, messages, pending])

  function close() {
    setChat(false)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }

  async function ask(question: string) {
    question = question.trim()
    if (!question || pending) return
    setError("")
    setPending(question)
    input.current!.value = ""
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, previous: messages.slice(-3).map(message => message.topic) }),
        signal: AbortSignal.timeout(46000),
      })
      if (response.status === 429) {
        setError("Muitas consultas neste minuto. Tente novamente em instantes.")
        return
      }
      if (!response.ok) throw new Error()
      const reply = await response.json()
      setMessages(history => [...history.slice(-19), { question, ...reply }])
    } catch {
      setError("Não consegui consultar o perfil. Tente novamente.")
    } finally {
      setPending("")
    }
  }

  return (
    <section className={chat ? "hero chatting" : "hero"} id="hero">
      <div className="wrap intro">
        <div className="pitch" hidden={chat}>
          <div className="availability"><i/> Disponível para oportunidades</div>
          <h1>{personal.name}<span>.</span></h1>
          <p className="role">{personal.title}</p>
          <p className="summary">{personal.summary}</p>
          <div className="actions">
            <button className="primary" ref={trigger} onClick={() => setChat(true)}><Sparkles size={19}/> Conversar com minha IA</button>
            <a className="secondary" href="#projetos">Ver projetos <ArrowDown size={17}/></a>
          </div>
        </div>
        {chat && <div className="chat" onKeyDown={e => { if (e.key === "Escape") close() }}>
          <div className="chatHead">
            <Sparkles size={21}/> Assistente do Jean
            <button disabled={!!pending} aria-label="Limpar conversa" onClick={() => { setMessages([]); setError("") }}><RotateCcw size={17}/></button>
            <button aria-label="Fechar conversa" onClick={close}><X size={20}/></button>
          </div>
          <div ref={feed} className="feed" role="log" aria-live="polite">
            <p>Olá! Posso consultar a trajetória do Jean e encontrar exemplos nos projetos públicos dele no GitHub.</p>
            {messages.map((message, index) => <div key={index}>
              <p className="question">{message.question}</p>
              <p>{message.answer}</p>
              {message.evidence?.map(item => (
                <a key={item.name} href={item.url} target="_blank" rel="noreferrer">
                  {item.name} · {item.detail} <ArrowUpRight size={13}/>
                </a>
              ))}
              <a href={message.link} target={message.link.startsWith("https:") ? "_blank" : undefined} rel="noreferrer">
                {message.source} · {message.label} <ArrowUpRight size={13}/>
              </a>
            </div>)}
            {pending && <><p className="question">{pending}</p><p>Consultando o perfil…</p></>}
            {error && <p role="alert">{error}</p>}
          </div>
          {!messages.length && !pending && <div className="prompts">
            {prompts.map(prompt => <button key={prompt} onClick={() => ask(prompt)}>{prompt}</button>)}
          </div>}
          <form onSubmit={e => { e.preventDefault(); ask(input.current!.value) }}>
            <input ref={input} maxLength={500} required placeholder="Pergunte sobre o Jean…" aria-label="Pergunta sobre o Jean"/>
            <button className="primary" aria-label="Enviar" disabled={!!pending}><ArrowUp size={20}/></button>
          </form>
        </div>}
        <div ref={art} className="art">
          <div className="scene" aria-hidden="true"
            onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={e => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                setDrag(value => ({ x: value.x + e.movementX * 0.008, y: value.y + e.movementY * 0.008 }))
              }
            }}>
            {webgl ? <Core paused={paused || hidden} drag={drag} busy={!!pending} topic={chat ? latest?.topic : undefined}/> : <div className="fallback"/>}
          </div>
          {webgl && <div className="orbitControls">
            <button onClick={() => setPaused(!paused)} aria-label={paused ? "Animar visualização" : "Pausar animação"}>{paused ? <Play size={13}/> : <Pause size={13}/>}</button>
            {chat && (pending || latest) ? pending ? "Consultando fontes…" : latest?.source + " · " + latest?.label : <><Move size={14}/> Arraste para girar</>}
          </div>}
        </div>
      </div>
    </section>
  )
}
