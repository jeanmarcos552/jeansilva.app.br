import type { Metadata } from "next"
import { Panel } from "./panel"

export const metadata: Metadata = {
  title: "Painel da Ada",
  robots: { index: false, follow: false },
}

export default function PanelPage() {
  return <Panel />
}
