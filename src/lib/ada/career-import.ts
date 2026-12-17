import { createHash } from "node:crypto"
import { AdaError, updateStore, type Entry } from "./store"

type Draft = Pick<Entry, "kind" | "title" | "body" | "aliases">
const separator = /^\|(?:\s*:?-+:?\s*\|)+$/

function parse(markdown: string): Draft[] {
  const drafts: Draft[] = []
  let section = 0
  let title = ""
  let lines: string[] = []

  function add(kind: Draft["kind"], heading: string, body: string, aliases = "") {
    body = body.trim()
    if (heading.length < 3 || body.length < 5) return
    if (heading.length > 150 || body.length > 8000 || aliases.length > 350) {
      throw new AdaError("Divida seções longas do Markdown antes de importar.")
    }
    drafts.push({ kind, title: heading, body, aliases })
  }

  function flush() {
    if (section >= 1 && section <= 10 && section !== 5) {
      const kind = section === 6 ? "project" : section === 7 ? "behavior" : "story"
      add(kind, title, lines.join("\n"))
    }
    lines = []
  }

  for (const line of markdown.split(/\r?\n/)) {
    const heading = line.match(/^(#{2,4}) +(.+?)\s*#*\s*$/)
    if (heading) {
      flush()
      if (heading[1] === "##") section = Number(heading[2].match(/^(\d+)\./)?.[1] ?? 0)
      title = heading[2].replace(/^\d+(?:\.\d+)*\.?\s+/, "")
      continue
    }
    if (section === 5) {
      const match = line.match(/^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/)
      if (match && !separator.test(line) && !/^tecnologia\s*\//i.test(match[1])) {
        const [name, ...aliases] = match[1].split(/\s+\/\s+|\s*,\s*/)
        add("technical", name, match[2], aliases.join(", "))
      }
      const item = title.startsWith("Integração de dispositivos") && line.match(/^- ([^:]+):\s*(.+)$/)
      if (item) add("technical", item[1], item[2])
      continue
    }
    lines.push(line)
  }
  flush()
  return drafts
}

export function importCareerMarkdown(markdown: string) {
  const candidates = parse(markdown)
  if (!candidates.length) throw new AdaError("O Markdown precisa conter seções numeradas da base de carreira.", 422)
  const updated = new Date().toISOString()
  const drafts: Entry[] = candidates.map(draft => ({
    ...draft, source: "", status: "draft", revision: 1, updated,
    id: "md-" + createHash("sha256").update(JSON.stringify(draft)).digest("hex").slice(0, 32),
  }))
  return updateStore(database => {
    const existing = new Set(database.entries.map(entry => entry.id))
    const added = drafts.filter(draft => {
      if (existing.has(draft.id)) return false
      existing.add(draft.id)
      return true
    })
    if (database.entries.length + added.length > 600) throw new AdaError("Limite de 600 registros atingido.")
    database.entries.unshift(...added)
    return { imported: added.length, duplicates: drafts.length - added.length }
  })
}
