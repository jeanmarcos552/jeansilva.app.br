import { ArrowUpRight, Mail } from "lucide-react"
import { personal } from "@/lib/data"
import { BookWithAda } from "./BookWithAda"

export function Contact() {
  return <section className="wrap block" id="contato">
    <p className="eyebrow">Contato</p>
    <h2>Vamos conversar?</h2>
    <p>{personal.openToWork}</p>
    <BookWithAda />
    <div className="actions">
      <a href={"mailto:" + personal.email}><Mail size={17}/>{personal.email}</a>
      <a href={personal.linkedin} target="_blank" rel="noreferrer">LinkedIn <ArrowUpRight size={16}/></a>
      <a href={personal.github} target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={16}/></a>
    </div>
  </section>
}
