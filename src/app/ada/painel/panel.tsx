"use client"

import { useEffect, useState, type FormEvent } from "react"
import { answerExamples, interview, kinds, sources } from "@/lib/ada/interview"
import type { Entry, Schedule, Status } from "@/lib/ada/store"
import type { Reply } from "@/lib/ada/replies"
import { AdaReply } from "../reply"

type AuthState = { authenticated: false; configured: boolean }
type PanelData = {
  authenticated: true
  configured: true
  entries: Entry[]
  voice: string
  schedule: Schedule
  calendar: { connected: boolean; configured: boolean; canBook: boolean }
}
type Review = { observation: string; nextQuestion: string; draft: string; source?: string }
type Editing = Pick<Entry, "kind" | "title" | "body" | "aliases" | "source"> & Partial<Pick<Entry, "id" | "revision" | "topic">>
const empty: Editing = { kind: "project", title: "", body: "", aliases: "", source: "" }
const tabs = ["Entrevista", "Conhecimentos", "Tom de voz", "Agenda", "Testar Ada"] as const
type Tab = typeof tabs[number]
const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"]

async function panelRequest<T>(body?: object, path = "/api/ada/panel"): Promise<T> {
  const response = await fetch(path, body ? {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Ada-Panel": "1" },
    body: JSON.stringify(body),
  } : { cache: "no-store" })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || "Falha na comunicação com o painel.")
  return data
}

export function Panel() {
  const [data, setData] = useState<PanelData | AuthState>()
  const [tab, setTab] = useState<Tab>("Entrevista")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [password, setPassword] = useState("")

  useEffect(() => {
    let current = true
    panelRequest<PanelData | AuthState>().then(result => {
      if (!current) return
      setData(result)
      const agenda = new URLSearchParams(location.search).get("agenda")
      if (agenda) {
        setTab("Agenda")
        if (agenda === "conectada") setNotice("Google Agenda conectado. Ative as sugestões para disponibilizá-las no chat.")
        else setError("A conexão com o Google Agenda não foi concluída.")
        history.replaceState(null, "", location.pathname)
      }
    }).catch(issue => { if (current) setError(issue.message) })
    return () => { current = false }
  }, [])

  async function execute(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError("")
    setNotice("")
    try { await action() } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Não foi possível concluir.")
    } finally { setBusy(false) }
  }

  async function refresh() {
    setData(await panelRequest<PanelData | AuthState>())
  }

  if (!data?.authenticated) return <section className="ada-wrap ada-signin">
    <div className="ada-title"><span className="ada-mark" aria-hidden="true">✦</span><div><h1>Painel da Ada</h1><p>Acesso de Jean Marcos</p></div></div>
    {error && <p className="ada-alert" role="alert">{error}</p>}
    {!data && !error && <p role="status">Conferindo acesso…</p>}
    {data && !data.configured && <div className="ada-card"><p>Configure a senha e o segredo do painel no servidor para ativar o acesso.</p></div>}
    {data?.configured && <form className="ada-card ada-form" onSubmit={event => {
      event.preventDefault()
      void execute(async () => { await panelRequest({ action: "login", password }); setPassword(""); await refresh() })
    }}>
      <label>Senha do painel<input type="password" autoComplete="current-password" maxLength={512} required value={password} onChange={event => setPassword(event.target.value)}/></label>
      <button className="ada-primary" disabled={busy}>Entrar</button>
    </form>}
  </section>

  return <section className="ada-wrap ada-panel">
    <div className="ada-heading">
      <div className="ada-title"><span className="ada-mark" aria-hidden="true">✦</span><div><h1>Painel da Ada</h1><p>Treine a Ada para apresentar sua trajetória a recrutadores.</p></div></div>
      <button className="ada-quiet" disabled={busy} onClick={() => execute(async () => { await panelRequest({ action: "logout" }); await refresh() })}>Sair</button>
    </div>
    <div className="ada-tabs" aria-label="Áreas do painel">
      {tabs.map(item => <button type="button" key={item} className={item === tab ? "active" : ""} aria-pressed={item === tab} disabled={busy} onClick={() => {
        setTab(item); setError(""); setNotice("")
      }}>{item}</button>)}
    </div>
    {error && <p className="ada-alert" role="alert">{error}</p>}
    {notice && <p className="ada-notice" role="status">{notice}</p>}
    {tab === "Entrevista" && <Interview entries={data.entries} busy={busy} execute={execute} onSaved={async () => {
      await refresh()
      setNotice("Rascunho salvo. Revise e publique quando estiver pronto.")
    }}/>}
    {tab === "Conhecimentos" && <Knowledge entries={data.entries} busy={busy} execute={execute} onChanged={async (message) => {
      await refresh()
      setNotice(message)
    }}/>}
    {tab === "Tom de voz" && <Voice data={data} busy={busy} execute={execute} onSaved={async () => {
      await refresh()
      setNotice("Tom de voz salvo.")
    }}/>}
    {tab === "Agenda" && <Calendar data={data} busy={busy} execute={execute} onSaved={async (message) => {
      await refresh()
      setNotice(message)
    }}/>}
    {tab === "Testar Ada" && <TestAda busy={busy} execute={execute}/>}
  </section>
}

type Run = (action: () => Promise<void>) => Promise<void>

function CodexConnection({ busy, execute }: { busy: boolean; execute: Run }) {
  const [code, setCode] = useState("")
  const [connection, setConnection] = useState({ paired: false, online: false })
  const [open, setOpen] = useState(false)
  const [origin, setOrigin] = useState("")

  useEffect(() => {
    if (!open) return
    let current = true
    async function update() {
      try {
        const status = await panelRequest<typeof connection>({ action: "codex-status" })
        if (current) setConnection(status)
      } catch {
        if (current) setConnection(previous => ({ ...previous, online: false }))
      }
    }
    void update()
    const timer = setInterval(update, 4000)
    return () => { current = false; clearInterval(timer) }
  }, [open])

  const command = origin ? `npm run ada:codex -- ${origin}` : "npm run ada:codex"
  return <details className="ada-references" onToggle={event => {
    setOpen(event.currentTarget.open)
    setOrigin(window.location.origin)
  }}>
    <summary>GPT-6.2 Sol · Conectar Codex</summary>
    <div className="ada-form">
      <p role="status">{connection.online ? "Sol conectado" : connection.paired ? "Aguardando o terminal" : "Codex desconectado"}</p>
      {!connection.online && <>
        <p>No terminal do projeto, execute <code>{command}</code> e informe o código gerado aqui.</p>
        {connection.paired && code && <label>Código temporário<input value={code} readOnly spellCheck={false}/></label>}
        <button type="button" className="ada-quiet" disabled={busy} onClick={() => execute(async () => {
          const { code } = await panelRequest<{ code: string }>({ action: "codex-pair" })
          setConnection({ paired: true, online: false })
          setCode(code)
        })}>{connection.paired ? "Gerar outro código" : "Gerar código"}</button>
      </>}
      {connection.paired && <button type="button" className="ada-quiet" disabled={busy} onClick={() => execute(async () => {
        await panelRequest({ action: "codex-disconnect" })
        setConnection({ paired: false, online: false })
        setCode("")
      })}>Desconectar Codex</button>}
    </div>
  </details>
}

function Interview({ entries, busy, execute, onSaved }: { entries: Entry[]; busy: boolean; execute: Run; onSaved: () => Promise<void> }) {
  const [selected, select] = useState(() => interview.find(item => !entries.some(entry => entry.topic === item.id))?.id ?? interview[0].id)
  const topic = interview.find(item => item.id === selected)!
  const [response, setResponse] = useState("")
  const [review, setReview] = useState<Review>()
  const [followup, setFollowup] = useState("")
  const [draft, setDraft] = useState("")
  const coverage = interview.filter(item => entries.some(entry => entry.topic === item.id)).length

  function switchTopic(id: string) {
    select(id)
    setResponse("")
    setDraft("")
    setReview(undefined)
    setFollowup("")
  }

  function ask(event: FormEvent) {
    event.preventDefault()
    const material = followup.trim() && review ? response + "\n\n" + review.nextQuestion + "\n" + followup : response
    void execute(async () => {
      const result = await panelRequest<Review>({ action: "interview", topic: selected, response: material })
      setResponse(material)
      setReview(result)
      setDraft(result.draft)
      setFollowup("")
    })
  }

  return <div className="ada-two">
    <aside className="ada-card ada-index">
      <h2>Roteiro de entrevista</h2><p>{coverage} de {interview.length} etapas com registros</p>
      <progress value={coverage} max={interview.length} aria-label="Etapas com registros"/>
      {interview.map(item => <button type="button" className={item.id === selected ? "active" : ""} aria-pressed={item.id === selected} disabled={busy} key={item.id} onClick={() => switchTopic(item.id)}>
        <span>{item.title}</span>{entries.some(entry => entry.topic === item.id) && <small aria-label="Com registro">✓</small>}
      </button>)}
    </aside>
    <div className="ada-card">
      <p className="ada-label">{kinds[topic.kind]}</p>
      <h2>{topic.question}</h2>
      <p className="ada-muted"><strong>O que ajuda a responder</strong><br/>{topic.expected}</p>
      <details className="ada-references"><summary>Ver modelo de resposta</summary>
        <p className="ada-muted">{answerExamples[topic.id]}</p>
      </details>
      <details className="ada-references"><summary>Referências da pergunta</summary>
        {topic.sources.map(id => <a key={id} href={sources[id].url} target="_blank" rel="noreferrer">{sources[id].title} ↗</a>)}
      </details>
      <CodexConnection busy={busy} execute={execute}/>
      <form className="ada-form" onSubmit={ask}>
        <label>Sua resposta<textarea value={response} onChange={event => setResponse(event.target.value)} rows={7} minLength={5} maxLength={7800} required placeholder="Escreva do jeito que falaria numa conversa."/></label>
        {review && <div className="ada-coach">
          {review.source && <small className="ada-label">Revisão por {review.source}</small>}
          <p>{review.observation}</p>
          <label>{review.nextQuestion}<textarea value={followup} onChange={event => setFollowup(event.target.value)} rows={3} maxLength={2000} placeholder="Complete a resposta, se quiser."/></label>
        </div>}
        <button className="ada-primary" disabled={busy}>{busy ? "Analisando…" : review ? "Revisar com a Ada" : "Enviar para a Ada"}</button>
      </form>
      {review && <form className="ada-form ada-draft" onSubmit={event => {
        event.preventDefault()
        void execute(async () => {
          await panelRequest({ action: "save", ...empty, title: topic.title, body: draft, kind: topic.kind,
            aliases: topic.aliases, topic: topic.id, original: response, status: "draft" })
          await onSaved()
          const next = interview[interview.indexOf(topic) + 1]
          switchTopic(next?.id ?? topic.id)
        })
      }}>
        <label>Rascunho para sua revisão<textarea value={draft} onChange={event => setDraft(event.target.value)} required minLength={5} maxLength={8000} rows={6}/></label>
        <button className="ada-primary" disabled={busy}>Salvar rascunho</button>
      </form>}
    </div>
  </div>
}

function Knowledge({ entries, busy, execute, onChanged }: { entries: Entry[]; busy: boolean; execute: Run; onChanged: (message: string) => Promise<void> }) {
  const [editing, setEditing] = useState<Editing>(empty)
  const [filter, setFilter] = useState<"all" | Status>("all")
  const [search, setSearch] = useState("")
  const [confirm, setConfirm] = useState(false)
  const list = entries.filter(entry => (filter === "all" || entry.status === filter) &&
    (entry.title + " " + entry.aliases).toLowerCase().includes(search.trim().toLowerCase()))
  const entry = entries.find(item => item.id === editing.id)
  function importMarkdown(file: File) {
    void execute(async () => {
      if (!/\.md$/i.test(file.name) || file.size > 120_000) {
        throw new Error("Escolha um arquivo .md de até 120 KB.")
      }
      const result = await panelRequest<{ imported: number; duplicates: number }>(
        { markdown: await file.text() }, "/api/ada/panel/import",
      )
      setFilter("draft")
      setSearch("")
      await onChanged(result.imported
        ? `${result.imported} registros importados como rascunho. Revise antes de publicar.`
        : "Os registros desse arquivo já foram importados.")
    })
  }
  function save(status: Status) {
    void execute(async () => {
      const saved = await panelRequest<Entry>({ action: "save", ...editing, status })
      setEditing(saved)
      await onChanged(status === "published" ? "Registro publicado para recrutadores." : "Registro salvo como rascunho privado.")
    })
  }

  return <div className="ada-two">
    <aside className="ada-card ada-index">
      <h2>Seus registros</h2>
      <div className="ada-controls"><input aria-label="Buscar registros" placeholder="Buscar registros" value={search} onChange={event => setSearch(event.target.value)}/>
        <select aria-label="Filtrar registros" value={filter} onChange={event => setFilter(event.target.value as typeof filter)}>
          <option value="all">Todos</option><option value="draft">Rascunhos</option><option value="published">Publicados</option>
        </select></div>
      <button className="ada-primary" disabled={busy} onClick={() => { setEditing(empty); setConfirm(false) }}>+ Novo conhecimento</button>
      <label className="ada-form">Importar base de carreira (.md)
        <input type="file" accept=".md,text/markdown" disabled={busy} onChange={event => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ""
          if (file) importMarkdown(file)
        }}/>
        <small>Os registros entram como rascunhos para revisão.</small>
      </label>
      {!list.length && <p>Nenhum registro nesta lista.</p>}
      {list.map(item => <button type="button" key={item.id} className={editing.id === item.id ? "active" : ""} aria-pressed={editing.id === item.id} disabled={busy} onClick={() => { setEditing(item); setConfirm(false) }}>
        <span>{item.title}</span><small>{item.status === "published" ? "Publicado" : "Rascunho"}</small>
      </button>)}
    </aside>
    <div className="ada-card">
      <h2>{entry ? "Editar conhecimento" : "Novo conhecimento"}</h2>
      {entry?.original && <details className="ada-references">
        <summary>Conferir seu relato original</summary>
        <p className="ada-original">{entry.original}</p>
      </details>}
      <form className="ada-form" onSubmit={event => {
        event.preventDefault()
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null
        save(submitter?.value === "published" ? "published" : "draft")
      }}>
        <label>Categoria<select value={editing.kind} onChange={event => setEditing({ ...editing, kind: event.target.value as Editing["kind"] })}>
          {Object.entries(kinds).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
        </select></label>
        {editing.kind === "highlight" && <p className="ada-muted">Ao publicar, o destaque aparece nos slides da página inicial. Use um título curto e explique sua contribuição em até 200 caracteres.</p>}
        <label>Título ou pergunta<input value={editing.title} onChange={event => setEditing({ ...editing, title: event.target.value })} minLength={3} maxLength={editing.kind === "highlight" ? 60 : 150} required/></label>
        <label>{editing.kind.startsWith("salary_") || editing.kind === "custom" ? "Resposta exata ao recrutador" : "O que a Ada pode contar"}<textarea value={editing.body} onChange={event => setEditing({ ...editing, body: event.target.value })} minLength={5} maxLength={editing.kind === "highlight" ? 200 : 8000} rows={editing.kind === "highlight" ? 4 : 9} required/></label>
        <label>Palavras-chave ou outras formas de perguntar<input maxLength={350} value={editing.aliases} onChange={event => setEditing({ ...editing, aliases: event.target.value })}/></label>
        <label>Link público da evidência <small>(opcional)</small><input type="url" maxLength={350} value={editing.source} onChange={event => setEditing({ ...editing, source: event.target.value })} placeholder="https://"/></label>
        <div className="ada-controls">
          <button className="ada-quiet" type="submit" value="draft" disabled={busy}>{entry?.status === "published" ? "Voltar a rascunho" : "Salvar rascunho"}</button>
          <button className="ada-primary" type="submit" value="published" disabled={busy}>Publicar para recrutadores</button>
          {entry && !confirm && <button className="ada-quiet" type="button" disabled={busy} onClick={() => setConfirm(true)}>Excluir</button>}
        </div>
        {entry && confirm && <div className="ada-controls"><span>Excluir este registro?</span>
          <button className="ada-quiet" type="button" onClick={() => setConfirm(false)}>Cancelar</button>
          <button className="ada-primary" type="button" disabled={busy} onClick={() => execute(async () => {
            await panelRequest({ action: "delete", id: entry.id, revision: entry.revision })
            setEditing(empty); setConfirm(false); await onChanged("Registro excluído.")
          })}>Confirmar exclusão</button></div>}
      </form>
    </div>
  </div>
}

const voiceQuestions = [
  "Como você se apresentaria numa conversa de 30 segundos com RH?",
  "Quando não sabe uma resposta, como você costuma dizer isso?",
  "Como você explica uma decisão técnica para alguém de outra área?",
  "Que palavras, formalidades ou frases você prefere evitar?",
]

function Voice({ data, busy, execute, onSaved }: { data: PanelData; busy: boolean; execute: Run; onSaved: () => Promise<void> }) {
  const [voice, setVoice] = useState(data.voice)
  const [current, setCurrent] = useState(0)
  const [example, setExample] = useState("")
  function addExample() {
    const marker = voiceQuestions[current]
    const combined = [voice.trim(), marker + "\n" + example.trim()].filter(Boolean).join("\n\n")
    if (!example.trim() || combined.length > 2400) return
    setVoice(combined)
    setExample("")
    setCurrent(Math.min(current + 1, voiceQuestions.length - 1))
  }

  return <div className="ada-two">
    <aside className="ada-card">
      <h2>Como você fala?</h2>
      <p className="ada-muted">Responda com suas palavras. A Ada usa esses exemplos para ajustar o tom das respostas públicas.</p>
      <form className="ada-form" onSubmit={event => { event.preventDefault(); addExample() }}>
        <label>{voiceQuestions[current]}<textarea value={example} onChange={event => setExample(event.target.value)} maxLength={1500} rows={5} required/></label>
        <div className="ada-controls">
          <button className="ada-quiet" type="button" onClick={() => setCurrent((current + 1) % voiceQuestions.length)}>Próxima pergunta</button>
          <button className="ada-primary" type="submit" disabled={!example.trim() || (voice.length + example.length + voiceQuestions[current].length + 4 > 2400)}>Adicionar exemplo</button>
        </div>
      </form>
    </aside>
    <div className="ada-card">
      <h2>Preferências de escrita</h2>
      <form className="ada-form" onSubmit={event => {
        event.preventDefault()
        void execute(async () => { await panelRequest({ action: "settings", voice, schedule: data.schedule }); await onSaved() })
      }}>
        <label>Instruções e exemplos de tom
          <textarea value={voice} maxLength={2400} rows={13} onChange={event => setVoice(event.target.value)}
            placeholder="Ex.: primeiro respondo direto, depois explico a decisão com um exemplo. Evito expressões vagas."/>
        </label>
        <small className="ada-muted">{voice.length} / 2400</small>
        <button className="ada-primary" disabled={busy}>Salvar tom de voz</button>
      </form>
    </div>
  </div>
}

function Calendar({ data, busy, execute, onSaved }: { data: PanelData; busy: boolean; execute: Run; onSaved: (message: string) => Promise<void> }) {
  const [schedule, setSchedule] = useState(data.schedule)
  const { connected, configured, canBook } = data.calendar
  return <div className="ada-two">
    <aside className="ada-card">
      <h2>Google Agenda</h2>
      <p className="ada-muted">{connected ? "Agenda principal conectada." : configured ? "Conecte sua conta para consultar horários livres." : "Configure as credenciais do Google no servidor para conectar sua agenda."}</p>
      <p className="ada-muted">{canBook ? "A Ada pode confirmar reuniões pelo portfólio, no fuso de Brasília."
        : "Autorize a criação de eventos para a Ada confirmar reuniões pelo portfólio."}</p>
      {configured && !canBook && <a className="ada-primary" href="/api/ada/calendar/start">{connected ? "Autorizar agendamentos" : "Conectar Google Agenda"} ↗</a>}
      {connected && <button className="ada-quiet" disabled={busy} onClick={() => execute(async () => {
        await panelRequest({ action: "disconnect" })
        setSchedule(previous => ({ ...previous, enabled: false }))
        await onSaved("Agenda desconectada do portfólio.")
      })}>Desconectar agenda</button>}
    </aside>
    <div className="ada-card">
      <h2>Horários para conversar</h2>
      <form className="ada-form" onSubmit={event => {
        event.preventDefault()
        void execute(async () => { await panelRequest({ action: "settings", voice: data.voice, schedule }); await onSaved("Disponibilidade salva.") })
      }}>
        <fieldset className="ada-days"><legend>Dias para reuniões</legend>
          {days.map((day, index) => <label key={day}><input type="checkbox" checked={schedule.weekdays.includes(index)} onChange={event => {
            const weekdays = event.target.checked ? [...schedule.weekdays, index] : schedule.weekdays.filter(item => item !== index)
            setSchedule({ ...schedule, weekdays })
          }}/>{day}</label>)}
        </fieldset>
        <div className="ada-field-grid">
          <label>Das<input type="time" value={schedule.start} onChange={event => setSchedule({ ...schedule, start: event.target.value })} required/></label>
          <label>Até<input type="time" value={schedule.end} onChange={event => setSchedule({ ...schedule, end: event.target.value })} required/></label>
          <label>Duração<select value={schedule.minutes} onChange={event => setSchedule({ ...schedule, minutes: Number(event.target.value) })}>
            {[15, 30, 45, 60].map(value => <option key={value} value={value}>{value} minutos</option>)}
          </select></label>
        </div>
        <label className="ada-switch"><input type="checkbox" disabled={!connected} checked={schedule.enabled}
          onChange={event => setSchedule({ ...schedule, enabled: event.target.checked })}/> Oferecer horários no portfólio</label>
        <button className="ada-primary" disabled={busy}>Salvar disponibilidade</button>
      </form>
    </div>
  </div>
}

function TestAda({ busy, execute }: { busy: boolean; execute: Run }) {
  const [question, setQuestion] = useState("")
  const [reply, setReply] = useState<Reply>()
  return <div className="ada-card ada-test">
    <h2>Teste uma pergunta de recrutador</h2><p className="ada-muted">Só você vê este teste. Os rascunhos salvos também podem aparecer na resposta.</p>
    <form className="ada-form" onSubmit={event => {
      event.preventDefault()
      void execute(async () => { setReply(await panelRequest<Reply>({ action: "preview", question })) })
    }}>
      <label>Pergunta<textarea rows={3} value={question} maxLength={600} minLength={2} onChange={event => setQuestion(event.target.value)} required/></label>
      <button className="ada-primary" disabled={busy}>{busy ? "Consultando…" : "Testar resposta"}</button>
    </form>
    {reply && <div aria-live="polite"><AdaReply reply={reply}/></div>}
    <a className="ada-back" href="/ada/conversar">Abrir conversa pública ↗</a>
  </div>
}
