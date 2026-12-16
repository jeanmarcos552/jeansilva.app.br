import Link from "next/link"
import { RecruitingChat } from "./chat"

export default function ConversationPage() {
  return <section className="ada-wrap ada-public">
    <Link className="ada-back" href="/">← Portfólio</Link>
    <div className="ada-title">
      <span className="ada-mark" aria-hidden="true">✦</span>
      <div><h1>Converse com a Ada</h1><p>Assistente virtual de Jean Marcos</p></div>
    </div>
    <RecruitingChat />
  </section>
}
