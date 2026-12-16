import type { Metadata } from "next"
import "./ada.css"

export const metadata: Metadata = {
  title: "Ada · Jean Marcos",
}

export default function AdaLayout({ children }: { children: React.ReactNode }) {
  return <div className="ada-suite">{children}</div>
}
