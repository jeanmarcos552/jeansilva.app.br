export function slotLabel(slot: { start: string; end: string }, timeZone = "America/Sao_Paulo") {
  const start = new Intl.DateTimeFormat("pt-BR", {
    timeZone, weekday: "short", day: "2-digit", month: "2-digit",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(slot.start))
  const end = new Intl.DateTimeFormat("pt-BR", {
    timeZone, hour: "2-digit", minute: "2-digit",
  }).format(new Date(slot.end))
  return start + " até " + end
}
