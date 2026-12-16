import type { Reply } from "@/lib/ada/replies"
import { slotLabel } from "@/lib/ada/slot-label"

export function AdaReply({ reply }: { reply: Reply }) {
  return <div className="ada-response">
    <p>{reply.answer}</p>
    {!!reply.slots?.length && <ul className="ada-slots">
      {reply.slots.map(slot => <li key={slot.start}>
        <time dateTime={slot.start}>{slotLabel(slot, reply.timeZone)}</time>
      </li>)}
    </ul>}
    {!!reply.evidence?.length && <ul className="ada-sources" aria-label="Fontes da resposta">
      {reply.evidence.map((item, index) => <li key={item.name + index}>
        {item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.name} ↗</a> : item.name}
        {item.detail && <small> · {item.detail}</small>}
      </li>)}
    </ul>}
    <small className="ada-label">{reply.source}</small>
    {["contato", "agenda", "sem-fonte", "remuneracao"].includes(reply.topic) && <a className="ada-contact" href={reply.link}>Contato ↗</a>}
  </div>
}
