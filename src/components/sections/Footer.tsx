import { ArrowUp } from "lucide-react"
import { personal } from "@/lib/data"

export function Footer() {
  return <footer className="wrap">
    <span>© {new Date().getFullYear()} {personal.name} · {personal.location}</span>
    <a href="#hero">Voltar ao topo <ArrowUp size={14}/></a>
  </footer>
}
