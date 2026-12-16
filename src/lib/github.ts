import { personal } from "./data"
import publicIndex from "./github-public-index.json"

type Repository = {
  name: string
  fork: boolean
  private: boolean
  owner: { login: string }
  language: string | null
  topics: string[]
  default_branch: string
}

type Evidence = { name: string; url: string; detail: string }
type IndexedRepository = {
  name: string
  language: string | null
  topics: string[]
  branch: string
  packages: { name: string; file: string }[]
}
const owner = "jeanmarcos552"
const cache = { revalidate: 3600 }

function normalize(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/react[ .-]native/g, "reactnative")
    .replace(/(node|next|three|react)\.js/g, "$1js")
    .replace(/socket[. -]io/g, "socketio")
    .replace(/[^a-z0-9]+/g, " ").trim()
}

async function manifest(repo: Repository) {
  const file = repo.language === "PHP" ? "composer.json" : "package.json"
  const path = [repo.name, repo.default_branch, file].map(encodeURIComponent).join("/")
  try {
    const response = await fetch("https://raw.githubusercontent.com/" + owner + "/" + path, {
      next: cache, signal: AbortSignal.timeout(8500),
    })
    if (!response.ok) return []
    const json = await response.json()
    const packages = file === "composer.json"
      ? { ...json.require, ...json["require-dev"] }
      : { ...json.dependencies, ...json.devDependencies }
    return Object.keys(packages).map(name => ({ name, file }))
  } catch {
    return []
  }
}

async function loadRepos(): Promise<IndexedRepository[]> {
  const response = await fetch("https://api.github.com/users/" + owner + "/repos?type=owner&sort=pushed&per_page=100", {
    next: cache, signal: AbortSignal.timeout(8500),
  })
  if (!response.ok) throw new Error("GitHub indisponível")
  const repos: Repository[] = await response.json()
  const publicRepos = repos.filter(repo => repo.private === false && !repo.fork && repo.owner.login === owner)
  return Promise.all(publicRepos.map(async repo => ({
    name: repo.name,
    language: repo.language,
    topics: repo.topics,
    branch: repo.default_branch,
    packages: ["JavaScript", "TypeScript", "PHP"].includes(repo.language ?? "") ? await manifest(repo) : [],
  })))
}

let index: Promise<Awaited<ReturnType<typeof loadRepos>>> | undefined
let expires = 0

async function repositories(): Promise<IndexedRepository[]> {
  const origin = process.env.ADA_PUBLIC_URL ?? ""
  const loopback = /^https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?(?:\/|$)/i.test(origin)
  if (process.env.NODE_ENV !== "production" || loopback) return publicIndex.repositories

  if (!index || Date.now() >= expires) {
    expires = Date.now() + 3600000
    index = loadRepos().catch(() => publicIndex.repositories)
  }
  return index
}

export async function findProjects(question: string): Promise<Evidence[]> {
  const repos = await repositories()
  const query = " " + normalize(question) + " "
  const matches = (word: string) => {
    const key = normalize(word)
    return key.length >= 3 && !["app", "api", "mobile", "web", "auth", "portfolio"].includes(key)
      && query.includes(" " + key + " ")
  }
  const results: Evidence[] = []
  const general = /^(github|projetos|repositorios|ver github|seu github)$/.test(query.trim())
  for (const repo of repos) {
    const { name, language, topics } = repo
    const url = personal.github + "/" + encodeURIComponent(name)
    const dependency = repo.packages.find(pkg => matches(pkg.name) || matches(pkg.name.split("/").at(-1)!))
    const topic = topics.find(matches)
    if (matches(name) || (general && topics.length)) results.push({ name, url, detail: [language, ...topics].filter(Boolean).join(", ") || "Repositório público" })
    else if (dependency) {
      const path = [repo.branch, dependency.file].map(encodeURIComponent).join("/")
      results.push({ name, url: url + "/blob/" + path, detail: dependency.name + " em " + dependency.file })
    }
    else if (topic) results.push({ name, url, detail: "Tópico no GitHub · " + topic })
    else if (language && matches(language)) results.push({ name, url, detail: "Linguagem principal · " + language })
  }
  return results.slice(0, 3)
}
