export const personal = {
  name: "Jean Marcos",
  fullName: "Jean Marcos Vieira da Silva",
  title: "Engenheiro de IA",
  location: "Goiânia, GO",
  email: "jean.silva552@gmail.com",
  github: "https://github.com/jeanmarcos552",
  linkedin: "https://www.linkedin.com/in/jean-marcos-full-stack/",
  summary:
    "Crio agentes de IA que conectam sistemas e automatizam tarefas. São mais de 10 anos desenvolvendo produtos web e mobile.",
  openToWork: "Aberto a oportunidades remotas, híbridas ou presenciais em Goiânia.",
}

export const recruiterGreeting = "Olá, sou a Ada, assistente do portfólio do Jean. Posso falar sobre a experiência dele, mostrar projetos ou ajudar a marcar uma conversa. O que você gostaria de saber?"

export const stats = [
  { value: "10+", label: "anos em engenharia de software" },
  { value: "10 mil+", label: "usuários mensais em um aplicativo de eventos" },
  { value: "2,8 → 4,0", label: "evolução da nota do aplicativo nas lojas" },
  { value: "4 a 6", label: "desenvolvedores que coordenei" },
]

export const skills = [
  {
    category: "Inteligência artificial",
    items: ["OpenAI", "Claude", "Claude Code", "Tool calling", "Orquestração multiagente", "AWS Rekognition"],
  },
  {
    category: "Mobile",
    items: ["React Native", "Flutter", "Expo", "EAS Build", "Push Notifications", "Deep Linking", "Apple Store", "Google Play"],
  },
  {
    category: "Frontend",
    items: ["React.js", "Next.js", "TypeScript", "Redux", "Zustand", "Tailwind CSS", "SSR / SSG"],
  },
  {
    category: "Backend",
    items: ["Node.js", "NestJS", "APIs RESTful", "Laravel", "Firebase", "MySQL", "Prisma"],
  },
  {
    category: "Testes & QA",
    items: ["Jest", "React Testing Library", "Detox", "Cypress"],
  },
  {
    category: "DevOps",
    items: ["GitHub Actions", "Fastlane", "Docker", "Git / GitFlow", "CI/CD"],
  },
  {
    category: "Observabilidade",
    items: ["Sentry", "Crashlytics", "Datadog"],
  },
]

export const experiences = [
  {
    role: "Engenheiro de Inteligência Artificial",
    company: "Seja B2 / eFormei",
    location: "Goiânia, GO",
    period: "Jul 2026 — atual",
    current: true,
    highlights: [
      "Desenvolvo agentes que consultam APIs, bancos de dados e sistemas corporativos para automatizar processos.",
      "Orquestro agentes com Claude Code e defino quando uma ação externa, um merge ou um deploy precisa de revisão humana.",
      "Acompanho cada entrega desde a definição do problema com as equipes até os testes e a validação com os usuários.",
    ],
  },
  {
    role: "Desenvolvedor Full Stack e Mobile Sênior",
    company: "Seja B2",
    location: "Goiânia, GO",
    period: "Jul 2023 — Jun 2026",
    current: false,
    highlights: [
      "Referência técnica de portfólio com 10+ apps mobile, coordenando time de 4 a 6 devs com mentoria e code review.",
      "Elevei avaliação do App do Formando (10k+ usuários/mês) de 2,8 para 4,0 via refatoração, melhorias de performance e processo de QA.",
      "Implantei CI/CD com GitHub Actions + Fastlane, reduzindo publicação nas lojas de dias a minutos por release.",
      "Introduzi Git/GitFlow, testes automatizados (Jest, Detox) e observabilidade (Sentry, Datadog) na equipe.",
    ],
  },
  {
    role: "Desenvolvedor Sênior Frontend (PJ)",
    company: "Quasar Flash",
    location: "São Paulo, SP",
    period: "Ago 2021 — Jun 2023",
    current: false,
    highlights: [
      "Produtos web para o setor financeiro em React.js e Next.js com foco em SSR/SSG e performance.",
      "Gestão de estado com Redux/Zustand, estilização com Tailwind CSS, padronização com Docker e CI/CD.",
    ],
  },
  {
    role: "Desenvolvedor Full Stack",
    company: "Agência B2",
    location: "Goiânia, GO",
    period: "Abr 2021 — Jul 2021",
    current: false,
    highlights: [
      "Desenvolvi produtos digitais para eventos e educação, incluindo uma plataforma para jogos estudantis.",
      "Trabalhei com PHP, Laravel, JavaScript e MySQL.",
    ],
  },
  {
    role: "Desenvolvedor Full Stack Pleno",
    company: "Interagi Tecnologia",
    location: "Goiânia, GO",
    period: "Fev 2019 — Mar 2021",
    current: false,
    highlights: [
      "Soluções para órgãos públicos federais (CNMP, CNJ, IPEA, Ministério da Defesa) com foco em escalabilidade e segurança.",
      "Stack: PHP, React.js, MySQL. Liderança técnica de frentes e automação de rotinas internas.",
    ],
  },
  {
    role: "Desenvolvedor Full Stack",
    company: "B/300",
    location: "Goiânia, GO",
    period: "Jun 2015 — Jan 2019",
    current: false,
    highlights: [
      "E-commerces e plataformas web com foco em SEO e performance.",
      "Stack: PHP, React.js, JavaScript, MySQL.",
    ],
  },
]

export type ProjectStatus = "online" | "concluido" | "em-desenvolvimento" | "em-breve"

export type Project = {
  title: string
  description: string
  stack: string[]
  status: ProjectStatus
  github: string | null
  live: string | null
  highlights?: string[]
}

export const projects: Project[] = [
  {
    title: "Ada",
    description: "Minha assistente pessoal no dia a dia. Com uma mensagem, posso atualizar tarefas no Kanban, acompanhar meus OKRs e consultar ou atualizar meus recebimentos.",
    highlights: [
      "O modelo interpreta a solicitação e escolhe uma ferramenta a partir dos comandos disponíveis.",
      "A aplicação confere as permissões de cada contato e solicita aprovação antes de alterar uma tarefa.",
      "Cada conversa mantém o próprio contexto para que uma pessoa possa retomar o assunto.",
    ],
    stack: ["Rust", "Codex CLI", "SQLite", "APIs REST"],
    status: "online",
    github: null,
    live: null,
  },
  {
    title: "Check-in facial",
    description: "Entrada em eventos pelo celular, com reconhecimento facial para participantes e equipes.",
    highlights: [
      "Integrei o aplicativo à API de validação de acesso e ao AWS Rekognition.",
      "O fluxo permite confirmar a entrada sem bilhete impresso.",
    ],
    stack: ["React Native", "AWS Rekognition", "Laravel", "MySQL"],
    status: "concluido",
    github: null,
    live: null,
  },
  {
    title: "Design System Mobile",
    description:
      "Biblioteca de UI própria que serve de base para um app financeiro em React Native: 40+ componentes tipados, temáveis e composáveis, pensados para escalar features com consistência e velocidade.",
    highlights: [
      "Compound Components no Card (Card.Root, Card.Header, Card.Content, Card.Badge, Card.Collapsible) — composição flexível, sem prop drilling.",
      "API de formulários namespaced (Input.Text, Input.Select, Input.Date, Input.Radio, Input.Switch) integrada a react-hook-form + Zod.",
      "Sistema de tema tipado com variantes de fundo, borda e sombra; animações fluidas com Reanimated e TypeScript strict.",
    ],
    stack: ["React Native", "TypeScript", "Compound Components", "react-hook-form", "Zod", "Reanimated"],
    status: "concluido",
    github: "https://github.com/jeanmarcos552/toogether-app-front/tree/main/src/components/ui",
    live: null,
  },
  {
    title: "WebSocket Boilerplate",
    description:
      "Boilerplate de servidor WebSocket em tempo real com Node.js, TypeScript, Express e Socket.IO. Arquitetura em camadas pronta para produção, usada para broadcast de check-in de eventos (Laravel → React Native).",
    highlights: [
      "Arquitetura em camadas (controllers, services, repositories e validators sobre um core de infraestrutura) inspirada em Clean Architecture.",
      "Autenticação de sockets via JWT (middleware) com salas por evento e endpoint REST protegido por X-API-KEY para broadcast server-to-server.",
      "Pronto para produção: Docker/Compose, Nginx com WSS/TLS, Helmet, logging estruturado com Pino e healthcheck.",
    ],
    stack: ["Node.js", "TypeScript", "Socket.IO", "Express", "JWT", "Docker"],
    status: "concluido",
    github: "https://github.com/jeanmarcos552/node-ws-boilerplate",
    live: null,
  },
  {
    title: "Este portfólio",
    description: "Um assistente para consultar minha trajetória, com visualização 3D interativa e busca local.",
    stack: ["Next.js", "Three.js", "Ollama", "TypeScript"],
    status: "online",
    github: "https://github.com/jeanmarcos552/jeansilva.app.br",
    live: "#hero",
  },
  {
    title: "CV Reviewer Agent",
    description:
      "Agente de IA que analisa compatibilidade entre currículo e vaga com streaming de resposta em tempo real.",
    stack: ["Next.js", "TypeScript", "Claude API", "Tailwind CSS"],
    status: "em-breve",
    github: null,
    live: null,
  },
]
