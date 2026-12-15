"use client"

import { useState } from "react"
import { ArrowUpRight, Menu, X } from "lucide-react"

const links = [
  ["Início", "#hero"], ["Projetos", "#projetos"], ["Experiência", "#experiencia"],
  ["Habilidades", "#habilidades"], ["Sobre", "#sobre"],
]

export function Header() {
  const [open, setOpen] = useState(false)
  return (
    <header onKeyDown={e => { if (e.key === "Escape") setOpen(false) }}>
      <div className="wrap bar">
        <a className="brand" href="#hero" onClick={() => setOpen(false)}>
          <span className="logo" aria-hidden="true">JM</span> Jean Marcos
        </a>
        <nav id="menu" aria-label="Principal" className={open ? "expanded" : ""}>
          {links.map(([label, href]) => (
            <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
          ))}
        </nav>
        <a className="contact" href="#contato" onClick={() => setOpen(false)}>Contato <ArrowUpRight size={17}/></a>
        <button className="toggle" aria-label="Menu" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
          {open ? <X/> : <Menu/>}
        </button>
      </div>
    </header>
  )
}
