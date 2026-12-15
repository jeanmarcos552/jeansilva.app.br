import { experiences } from "@/lib/data"

export function Experience() {
  return <section className="wrap block" id="experiencia">
    <p className="eyebrow">Trajetória</p>
    <h2>Experiência profissional</h2>
    {experiences.map(job => <details key={job.company} className="job" open={job.current}>
      <summary>
        <small>{job.period}</small>
        <span><strong>{job.role}</strong>{job.company} · {job.location}</span>
      </summary>
      <ul>{job.highlights.map(item => <li key={item}>{item}</li>)}</ul>
    </details>)}
  </section>
}
