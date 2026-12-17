import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { mkdtemp, readFile, rm, rmdir, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import { createInterface } from "node:readline/promises"
import { setTimeout as delay } from "node:timers/promises"

const model = "gpt-6.2-sol"
const codexEnvironment = { ...process.env }
delete codexEnvironment.OPENAI_API_KEY
delete codexEnvironment.CODEX_API_KEY

function codexExecutable() {
  if (process.env.ADA_CODEX_BIN) return process.env.ADA_CODEX_BIN
  if (process.platform !== "win32") return "codex"

  const target = process.arch === "arm64" ? "aarch64-pc-windows-msvc" : "x86_64-pc-windows-msvc"
  for (const directory of (process.env.PATH ?? "").split(delimiter).filter(Boolean)) {
    const direct = join(directory, "codex.exe")
    if (existsSync(direct)) return direct
    const npmBinary = join(directory, "node_modules", "@openai", "codex", "node_modules", "@openai",
      "codex-win32-" + process.arch, "vendor", target, "bin", "codex.exe")
    if (existsSync(npmBinary)) return npmBinary
  }
  throw new Error("Codex CLI não encontrado. Defina ADA_CODEX_BIN com o caminho do codex.exe.")
}

function runCodex(executable, args, { cwd, input = "", timeout }) {
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd, env: codexEnvironment, windowsHide: true, timeout, stdio: ["pipe", "ignore", "pipe"],
    })
    let output = ""
    child.stderr.setEncoding("utf8").on("data", chunk => {
      if (output.length < 8000) output += chunk.slice(0, 8000 - output.length)
    })
    child.once("error", reject)
    child.once("close", (code, signal) => {
      if (code === 0) return resolve(output)
      if (signal) return reject(new Error("O Codex excedeu o tempo da revisão."))
      if (/acesso negado|access is denied|permission denied|unable to open database/i.test(output)) {
        return reject(new Error("O Codex não conseguiu acessar seu estado local. Execute a conexão no terminal da sua conta."))
      }
      reject(new Error("O Codex encerrou sem concluir. Confira o acesso ao modelo e os limites da sua sessão."))
    })
    child.stdin.on("error", () => {})
    child.stdin.end(input, "utf8")
  })
}

async function review(executable, job) {
  const folder = await mkdtemp(join(tmpdir(), "ada-codex-"))
  const schema = join(folder, "schema.json")
  const output = join(folder, "review.json")
  try {
    await writeFile(schema, JSON.stringify(job.format), { mode: 0o600 })
    await runCodex(executable, ["exec", "-m", model, "--sandbox", "read-only", "--skip-git-repo-check",
      "--ignore-user-config", "--ephemeral", "--disable", "shell_tool", "--disable", "apps", "--disable", "hooks",
      "-c", 'web_search="disabled"', "--output-schema", "schema.json", "--output-last-message", "review.json", "-"],
    { cwd: folder, input: job.prompt, timeout: 37_000 })
    try {
      return JSON.parse(await readFile(output, "utf8"))
    } catch {
      throw new Error("O Codex não devolveu a revisão no formato esperado.")
    }
  } finally {
    await Promise.all([rm(schema, { force: true }), rm(output, { force: true })])
    await rmdir(folder)
  }
}

async function main() {
  const base = new URL(process.argv[2] || "https://jeansilva.app.br")
  const local = base.hostname === "127.0.0.1" || base.hostname === "localhost"
  if (base.username || base.password || (base.protocol !== "https:" && !(local && base.protocol === "http:"))) {
    throw new Error("Use a origem HTTPS do portfólio ou uma prévia local.")
  }
  const endpoint = new URL("/api/ada/panel", base)
  const executable = codexExecutable()
  const auth = await runCodex(executable, ["login", "status"], { timeout: 8000 })
  if (!/logged in using chatgpt/i.test(auth)) throw new Error("Entre no Codex com sua conta do ChatGPT antes de conectar o painel.")

  const terminal = createInterface({ input: process.stdin, output: process.stdout })
  const code = (await terminal.question("Código temporário do painel da Ada: ")).trim()
  terminal.close()
  if (!/^[\w-]{32}$/.test(code)) throw new Error("Código inválido. Gere um novo código no painel.")

  async function send(data) {
    const response = await fetch(endpoint, {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json", "X-Ada-Panel": "1", Authorization: "Bearer " + code },
      body: JSON.stringify(data),
    })
    if (response.status === 401) throw new Error("A conexão expirou ou foi encerrada. Gere um novo código no painel.")
    if (response.status === 409) return null
    if (!response.ok) throw new Error("Falha na comunicação com o painel (HTTP " + response.status + ").")
    return response.json()
  }

  let polling = await send({ action: "codex-poll" })
  console.log("GPT-6.2 Sol conectado. Deixe este terminal aberto durante a entrevista.")
  for (;;) {
    const job = polling?.job
    if (job) {
      console.log("Revisando uma resposta do painel…")
      let result = null
      try { result = await review(executable, job) } catch (error) {
        console.error(error.message)
      }
      await send({ action: "codex-complete", id: job.id, result })
    } else {
      await delay(3000)
    }
    polling = await send({ action: "codex-poll" })
  }
}

main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
