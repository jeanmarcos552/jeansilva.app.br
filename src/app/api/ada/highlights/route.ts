import { json } from "@/lib/ada/security"
import { readStore } from "@/lib/ada/store"
import { personal } from "@/lib/data"
import index from "@/lib/github-public-index.json"

const examples = [
  { repo: "emissor-nf-app", title: "Mobile com Flutter", body: "Exemplo público de aplicativo em Dart e Flutter para emissão de notas fiscais." },
  { repo: "node-ws-boilerplate", title: "Comunicação em tempo real", body: "Servidor WebSocket com Node.js e Socket.IO para distribuir atualizações em tempo real." },
  { repo: "app-receitas-api", title: "APIs com Laravel", body: "Exemplo público de API REST em PHP e Laravel com testes em PHPUnit." },
]

export function GET() {
  const github = examples.filter(item => index.repositories.some(repo => repo.name === item.repo))
    .map(({ repo, title, body }) => ({ title, body, source: personal.github + "/" + repo }))
  try {
    const published = readStore().entries
      .filter(entry => entry.kind === "highlight" && entry.status === "published")
      .map(({ title, body, source }) => ({ title, body, source }))
    return json({ github, published })
  } catch {
    return json({ github, published: [] })
  }
}
