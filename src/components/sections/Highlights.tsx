"use client"

import { useEffect, useState } from "react"
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"
import { stats } from "@/lib/data"

type Highlight = { title: string; body: string; source?: string }
type Slide = { title: string; items?: Highlight[] }

const base: Slide[] = [
  { title: "Impacto em números" },
  { title: "Setores em que atuei", items: [
    { title: "Mercado financeiro", body: "Desenvolvi produtos web com foco em desempenho e interfaces que carregam rápido." },
    { title: "Agências de publicidade", body: "Coordenei desenvolvedores e cuidei da qualidade e da publicação de aplicativos." },
    { title: "Setor público", body: "Desenvolvi sistemas para órgãos federais e automatizei rotinas internas." },
    { title: "Eventos", body: "Integrei reconhecimento facial ao check-in pelo celular." },
  ] },
]

function Written({ text }: { text: string }) {
  return <span className="highlightWriting">
    <span className="sr-only">{text}</span>
    <span aria-hidden="true">{text.split(/(\s+)/).map((word, index) => (
      <span key={index} style={{ animationDelay: Math.min(index * 16, 510) + "ms" }}>{word}</span>
    ))}</span>
  </span>
}

export function Highlights() {
  const [slides, setSlides] = useState(base)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const stopped = paused || hovered || focused
  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/ada/highlights", { signal: controller.signal })
      .then(async response => {
        if (!response.ok) return
        const { github, published }: { github: Highlight[]; published: Highlight[] } = await response.json()
        const extra: Slide[] = github.length ? [{ title: "Projetos públicos no GitHub", items: github }] : []
        for (let offset = 0; offset < published.length; offset += 4) {
          extra.push({ title: "Destaques profissionais", items: published.slice(offset, offset + 4) })
        }
        setSlides([...base, ...extra])
      })
      .catch(() => { /* The portfolio still has its built-in highlights. */ })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (stopped) return
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const canRotate = () => !motion.matches && !document.hidden
    let timer: number | undefined
    function schedule() {
      window.clearTimeout(timer)
      if (canRotate()) {
        timer = window.setTimeout(() => {
          if (canRotate()) setIndex((index + 1) % slides.length)
        }, 10_000)
      }
    }
    schedule()
    motion.addEventListener("change", schedule)
    document.addEventListener("visibilitychange", schedule)
    return () => {
      window.clearTimeout(timer)
      motion.removeEventListener("change", schedule)
      document.removeEventListener("visibilitychange", schedule)
    }
  }, [index, slides.length, stopped])

  const slide = slides[index]
  return <section className="wrap highlights" aria-label="Destaques profissionais"
    onMouseEnter={() => setHovered(true)}
    onMouseLeave={() => setHovered(false)}
    onFocus={() => setFocused(true)}
    onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
    }}>
    <div className="highlightBar">
      <p className="eyebrow" aria-live={stopped ? "polite" : "off"}>{slide.title}</p>
      <div className="highlightNav">
        <button className="highlightAuto" type="button" aria-label={paused ? "Retomar rotação dos destaques" : "Pausar rotação dos destaques"}
          onClick={() => setPaused(!paused)}>{paused ? <Play size={15}/> : <Pause size={15}/>}</button>
        <button type="button" aria-label="Destaques anteriores" onClick={() => setIndex((index + slides.length - 1) % slides.length)}><ChevronLeft size={17}/></button>
        <button type="button" aria-label="Próximos destaques" onClick={() => setIndex((index + 1) % slides.length)}><ChevronRight size={17}/></button>
      </div>
    </div>
    <dl className="metrics" key={index}>
      {slide.items ? slide.items.map(({ title, body, source }, position) => <div key={position}>
        <dt className="highlightTitle">{source
          ? <a href={source} target="_blank" rel="noreferrer"><Written text={title}/> <ArrowUpRight size={15} aria-hidden="true"/></a>
          : <Written text={title}/>}</dt>
        <dd className="highlightDescription"><Written text={body}/></dd>
      </div>) : stats.map(stat => <div key={stat.label}>
        <dt><Written text={stat.label}/></dt><dd><Written text={stat.value}/></dd>
      </div>)}
    </dl>
  </section>
}
