import { cpSync, existsSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import nextEnv from "@next/env"

const root = fileURLToPath(new URL("../", import.meta.url))
const bundle = resolve(root, ".next", "standalone")
const server = resolve(bundle, "server.js")
if (!existsSync(server)) {
  console.error("Gere a prévia com npm run build e execute npm run preview:local novamente.")
  process.exit(1)
}

nextEnv.loadEnvConfig(root)
process.env.ADA_DATA_DIR = resolve(root, process.env.ADA_DATA_DIR || ".ada-private")
process.env.HOSTNAME = "127.0.0.1"
process.env.PORT = "3137"
process.env.ADA_PUBLIC_URL = "http://127.0.0.1:3137"
process.env.ADA_LOCAL_PREVIEW = "1"
if (process.env.ADA_LOCAL_ADMIN_PASSWORD) {
  process.env.ADA_ADMIN_PASSWORD = process.env.ADA_LOCAL_ADMIN_PASSWORD
}

cpSync(resolve(root, "public"), resolve(bundle, "public"), { recursive: true })
cpSync(resolve(root, ".next", "static"), resolve(bundle, ".next", "static"), { recursive: true })

await import(pathToFileURL(server).href)
