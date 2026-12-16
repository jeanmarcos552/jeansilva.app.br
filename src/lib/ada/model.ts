let active = 0

async function requestReply<T>(system: string, input: object, format: object): Promise<T | null> {
  try {
    const service = process.env.OLLAMA_URL || "http://127.0.0.1:11434"
    const response = await fetch(new URL("/api/chat", service), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({
        model: process.env.OLLAMA_MODEL || "qwen2.5:3b", stream: false, keep_alive: "20m",
        options: { temperature: 0.2, num_ctx: 8192, num_predict: 380 },
        format,
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify(input) },
        ],
      }),
    })
    if (!response.ok) return null
    return JSON.parse((await response.json()).message.content) as T
  } catch {
    return null
  }
}

export async function structuredReply<T>(system: string, input: object, format: object, waitMs = 15_000): Promise<T | null> {
  if (active >= 2) return null
  active++
  // A cold model may take longer to load than the requester can wait.
  const reply = requestReply<T>(system, input, format).finally(() => { active-- })
  let timer: ReturnType<typeof setTimeout> | undefined
  const fallback = new Promise<null>(resolve => { timer = setTimeout(() => resolve(null), waitMs) })
  try {
    return await Promise.race([reply, fallback])
  } finally {
    clearTimeout(timer)
  }
}
