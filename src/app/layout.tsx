import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import "./globals.css"
import { Header } from "@/components/Header"

const title = "Jean Marcos — Engenheiro de IA e Software"
const description = "Agentes de IA, automação de processos e mais de 10 anos em engenharia de software web e mobile. Projetos e experiência de Jean Marcos em Goiânia."

export const metadata: Metadata = {
  title, description,
  authors: [{ name: "Jean Marcos Vieira da Silva" }],
  openGraph: { title, description, locale: "pt_BR", type: "website" },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={GeistSans.variable + " " + GeistMono.variable}>
      <body>
        <Header />
        <main>{children}</main>
      </body>
    </html>
  )
}
