import { ArrowUpRight, AudioLines, Box, Bot, Plus, ScanFace, Smartphone, FileSearch } from "lucide-react"
import { projects } from "@/lib/data"

const icons = [Bot, ScanFace, Smartphone, AudioLines, Box, FileSearch]

export function Projects() {
  return <section className="wrap block" id="projetos">
    <p className="eyebrow">Portfólio</p>
    <h2>Projetos selecionados</h2>
    <div className="projects">
      {projects.map((project, index) => {
        const Icon = icons[index]
        return <article key={project.title}>
          <Icon size={29} strokeWidth={1.5}/>
          <h3>{project.title}</h3>
          <p>{project.description}</p>
          <ul className="tags">{project.stack.map(tag => <li key={tag}>{tag}</li>)}</ul>
          {project.highlights && <details>
            <summary>Detalhes <Plus size={16}/></summary>
            <ul>{project.highlights.map(item => <li key={item}>{item}</li>)}</ul>
          </details>}
          {project.github && <a href={project.github} target="_blank" rel="noreferrer">Código no GitHub <ArrowUpRight size={16}/></a>}
          {project.status === "em-breve" && <small>Em planejamento</small>}
        </article>
      })}
    </div>
  </section>
}
