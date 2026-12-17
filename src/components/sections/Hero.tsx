"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { ArrowDown, ArrowUp, ArrowUpRight, Bot, Cpu, Sparkles, X, Move, Pause, Play, RotateCcw } from "lucide-react"
import type { Reply } from "@/lib/ada/replies"
import { personal, recruiterGreeting as greeting } from "@/lib/data"
import { AnswerTyping } from "../AnswerTyping"
import type { CorePhase } from "../Core"

const Core = dynamic(() => import("../Core"), { ssr: false })
const prompts = ["Como funciona a Ada?", "Quais resultados alcançou?", "Projetos com Flutter no GitHub?"]

const regions = [
  { name: "remuneracao", point: [0.87, 0.7], match: /\b(?:salari\w*|remuner\w*|pretensao|faixa|ganha\w*)\b/ },
  { name: "agenda", point: [-0.72, -0.86], match: /\b(?:agenda\w*|reuniao|horarios?|marcar|call|entrevista)\b/ },
  { name: "contato", point: [0.84, -0.69], match: /\b(?:contato|linkedin|e-mail|email|whatsapp)\b/ },
  { name: "resultados", point: [0.08, -1.03], match: /\b(?:resultados?|impacto|metricas?|alcanc\w*|desempenho)\b/ },
  { name: "projetos", point: [-0.9, 0.46], match: /\b(?:projetos?|repositorios?|github|codigo aberto|case)\b/ },
  { name: "agentes", point: [0.02, 1.02], match: /\b(?:ada|agentes?|ia|assistente|llm|ollama|automac\w*)\b/ },
  { name: "tecnologias", point: [1.04, 0.06], match: /\b(?:tecnologias?|stack|framework\w*|linguagens?|flutter|react|node|typescript|python|laravel)\b/ },
  { name: "experiencia", point: [-1, -0.27], match: /\b(?:carreira|experiencias?|trajetoria|trabalho|empresas?|equipe|lider\w*)\b/ },
] as const
const defaultRegion = { name: "perfil", point: [0.08, 0.17] } as const

function questionRegion(question: string) {
  const plain = question.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  return regions.find(region => region.match.test(plain)) ?? defaultRegion
}

export function Hero() {
  const [chat, setChat] = useState(false)
  const [messages, setMessages] = useState<(Reply & { id: number; question: string })[]>([])
  const [animateReply, setAnimateReply] = useState(false)
  const [pending, setPending] = useState("")
  const [completed, setCompleted] = useState(false)
  const [failure, setFailure] = useState<{ question: string; message: string }>()
  const [paused, setPaused] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [webgl, setWebgl] = useState<boolean>()
  const [drag, setDrag] = useState({ x: 0, y: 0 })
  const input = useRef<HTMLInputElement>(null)
  const feed = useRef<HTMLDivElement>(null)
  const art = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const nextMessageId = useRef(0)
  const latest = messages.at(-1)
  const phase: CorePhase = !chat ? "idle" : pending ? "thinking" : completed ? "done" : "idle"
  const region = questionRegion(pending || latest?.question || "")
  const sceneStyle = {
    "--ada-focus-x": (50 + region.point[0] * 27) + "%",
    "--ada-focus-y": (50 - region.point[1] * 27) + "%",
  } as CSSProperties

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
  }, [chat, messages, pending, failure])

  useEffect(() => {
    if (!completed) return
    const timeout = window.setTimeout(() => setCompleted(false), 1800)
    return () => window.clearTimeout(timeout)
  }, [completed])

  function close() {
    setChat(false)
    setAnimateReply(false)
    setCompleted(false)
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
  }

  async function ask(question: string) {
    question = question.trim()
    if (question.length < 2 || pending) return
    setFailure(undefined)
    setCompleted(false)
    setPending(question)
    if (input.current?.value.trim() === question) input.current.value = ""
    try {
      const request = fetch("/api/ada/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history: messages.slice(-6).map(message => message.question), withSlotText: true }),
        signal: AbortSignal.timeout(46000),
      })
      // Keep fast lookups visible long enough to show the color change.
      const cue = matchMedia("(prefers-reduced-motion: reduce)").matches
        ? undefined : new Promise<void>(resolve => window.setTimeout(resolve, 560))
      const [response] = await Promise.all([request, cue])
      if (response.status === 429) {
        setFailure({ question, message: "Muitas consultas neste minuto. Aguarde um instante antes de tentar novamente." })
        return
      }
      if (!response.ok) throw new Error()
      const reply: Reply = await response.json()
      const id = ++nextMessageId.current
      setMessages(history => [...history.slice(-19), { ...reply, id, question }])
      setAnimateReply(true)
      setCompleted(true)
    } catch (error) {
      const message = error instanceof TypeError ? "Perdi a conexão com o servidor."
        : error instanceof DOMException && error.name === "TimeoutError" ? "A consulta demorou mais que o esperado."
        : "Não consegui responder a esta pergunta."
      setFailure({ question, message })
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
            <button className="primary adaTrigger" ref={trigger} onClick={() => setChat(true)}>
              Conversar com a Ada
              <span className="adaOrbit" aria-hidden="true">
                <Sparkles size={18}/>
                <Bot size={18}/>
                <Cpu size={18}/>
              </span>
            </button>
            <a className="secondary" href="#projetos">Ver projetos <ArrowDown size={17}/></a>
          </div>
        </div>
        {chat && <div className="chat" onKeyDown={e => { if (e.key === "Escape") close() }}>
          <div className="chatHead">
            <Sparkles size={21}/> Ada
            <button disabled={!!pending} aria-label="Limpar conversa" onClick={() => { setMessages([]); setFailure(undefined); setCompleted(false) }}><RotateCcw size={17}/></button>
            <button aria-label="Fechar conversa" onClick={close}><X size={20}/></button>
          </div>
          <div ref={feed} className="feed" role="log" aria-label="Histórico da conversa" aria-live="polite" tabIndex={0}>
            <p className="chatGreeting">
              <span className="sr-only">{greeting}</span>
              <span aria-hidden="true">
                {Array.from(greeting, (character, index) => (
                  <span key={index} style={{ animationDelay: (100 + index * 14) + "ms" }}>{character}</span>
                ))}
              </span>
            </p>
            {messages.map(message => <div key={message.id}>
              <p className="question">{message.question}</p>
              <AnswerTyping answer={message.answer} animate={animateReply && message.id === latest?.id} feed={feed}>
                {message.evidence?.map(item => item.url ? (
                  <a key={item.name} href={item.url} target="_blank" rel="noreferrer">
                    {item.name}{item.detail && " · " + item.detail} <ArrowUpRight size={13}/>
                  </a>
                ) : <p key={item.name}>{item.name}</p>)}
                {message.link && <a href={message.link} target={message.link.startsWith("https:") ? "_blank" : undefined} rel="noreferrer">
                  {message.source} · {message.label} <ArrowUpRight size={13}/>
                </a>}
              </AnswerTyping>
            </div>)}
            {pending && <><p className="question">{pending}</p><p>Consultando o perfil…</p></>}
            {failure && <div>
              <p className="question">{failure.question}</p>
              <p role="alert">{failure.message}</p>
              <button className="chatRetry" type="button" onClick={() => ask(failure.question)}>Tentar novamente</button>
            </div>}
          </div>
          {!messages.length && !pending && <div className="prompts">
            {prompts.map(prompt => <button key={prompt} onClick={() => ask(prompt)}>{prompt}</button>)}
          </div>}
          <form onSubmit={e => { e.preventDefault(); ask(input.current!.value) }}>
            <input ref={input} minLength={2} maxLength={500} required placeholder="Pergunte sobre o Jean…" aria-label="Pergunta sobre o Jean"/>
            <button className="primary" aria-label="Enviar" disabled={!!pending}><ArrowUp size={20}/></button>
          </form>
        </div>}
        <div ref={art} className="art" data-phase={phase} data-focus={region.name} data-paused={paused || hidden} style={sceneStyle}>
          <div className="scene" aria-hidden="true"
            onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={e => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                setDrag(value => ({ x: value.x + e.movementX * 0.008, y: value.y + e.movementY * 0.008 }))
              }
            }}>
            {webgl ? <Core paused={paused || hidden} drag={drag} phase={phase} focus={region.point}/> : <div className="fallback"/>}
          </div>
          {webgl && <div className="orbitControls">
            <button onClick={() => setPaused(!paused)} aria-label={paused ? "Animar visualização" : "Pausar animação"}>{paused ? <Play size={13}/> : <Pause size={13}/>}</button>
            {phase === "thinking" ? "Consultando fontes…" : phase === "done" ? "Resposta pronta."
              : chat && latest?.topic === "esclarecimento" ? "Aguardando sua resposta."
                : chat && latest?.label ? latest.source + " · " + latest.label : <><Move size={14}/> Arraste para girar</>}
          </div>}
        </div>
      </div>
    </section>
  )
}
