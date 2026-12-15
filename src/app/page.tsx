import { Hero } from "@/components/sections/Hero"
import { About } from "@/components/sections/About"
import { Skills } from "@/components/sections/Skills"
import { Experience } from "@/components/sections/Experience"
import { Projects } from "@/components/sections/Projects"
import { Contact } from "@/components/sections/Contact"
import { Footer } from "@/components/sections/Footer"
import { stats } from "@/lib/data"

export default function Home() {
  return <>
    <Hero />
    <dl className="wrap metrics">
      {stats.map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
    </dl>
    <Projects />
    <Experience />
    <Skills />
    <About />
    <Contact />
    <Footer />
  </>
}
