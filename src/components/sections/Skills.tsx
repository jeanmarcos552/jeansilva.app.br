import { skills } from "@/lib/data"

export function Skills() {
  return <section className="wrap block" id="habilidades">
    <p className="eyebrow">Habilidades</p>
    <h2>Tecnologias que utilizo</h2>
    {skills.map(skill => <div className="skill" key={skill.category}>
      <h3>{skill.category}</h3>
      <ul className="tags">{skill.items.map(item => <li key={item}>{item}</li>)}</ul>
    </div>)}
  </section>
}
