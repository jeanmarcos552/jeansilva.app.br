export const sources = {
  gupy: { title: "Gupy · Entrevista por competências", url: "https://www.gupy.io/blog/entrevista-por-competencias-como-usar" },
  omie: { title: "Gupy · Omie, engenharia de agentes", url: "https://carreirasomie.gupy.io/jobs/12777194" },
  zeeway: { title: "LinkedIn · Zeeway, engenharia de agentes", url: "https://br.linkedin.com/jobs/view/engenheiro-a-de-ia-%E2%80%94-agentes-llm-s%C3%AAnior-remoto-at-zeeway-4489762885" },
  amazon: { title: "Amazon Jobs · Entrevista de engenharia de software", url: "https://amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics" },
  indeed: { title: "Indeed · Pretensão salarial", url: "https://br.indeed.com/conselho-de-carreira/pagamento-salario/pretensao-salarial" },
  glassdoor: { title: "Glassdoor · Negociação salarial", url: "https://www.glassdoor.com.br/blog/como-negociar-um-salario-em-entrevistas-de-emprego/" },
}

export const kinds = {
  story: "Trajetória",
  project: "Projeto",
  behavior: "Comportamento",
  technical: "Conhecimento técnico",
  highlight: "Destaque do portfólio",
  salary_current: "Salário atual ou anterior · resposta exata",
  salary_target: "Pretensão salarial · resposta exata",
  custom: "Pergunta frequente · resposta exata",
} as const
export type Kind = keyof typeof kinds

type Topic = {
  id: string
  kind: Kind
  title: string
  question: string
  expected: string
  aliases: string
  sources: (keyof typeof sources)[]
}

export const interview: Topic[] = [
  {
    id: "origem", kind: "story", title: "Minha história a partir de 2014",
    question: "Voltando a 2014, como você começou a programar? Qual foi seu primeiro projeto ou oportunidade profissional?",
    expected: "Ano aproximado, o que despertou o interesse, seu papel no primeiro projeto e o que mudou na sua trajetória.",
    aliases: "início, primeiros projetos, começo, como começou, 2014, trajetória",
    sources: ["gupy", "amazon"],
  },
  {
    id: "carreira", kind: "story", title: "Minha experiência por empresa",
    question: "Quais foram as etapas da sua carreira desde então? Em cada empresa, que problema você ajudava a resolver e o que assumiu de responsabilidade?",
    expected: "Empresa ou setor, intervalo de anos, cargo, produtos e contribuição pessoal. Pode repetir esta etapa para registrar um período por vez.",
    aliases: "trajetória, empresas, experiência profissional, carreira, promoção, evolução",
    sources: ["gupy"],
  },
  {
    id: "ia", kind: "story", title: "Minha transição para engenharia de IA",
    question: "O que te levou a trabalhar com IA? Em qual projeto você saiu da experimentação para uma entrega usada por alguém?",
    expected: "Motivação, data, problema real, seu papel, usuários da solução e o que aprendeu com a primeira entrega.",
    aliases: "engenheiro de ia, transição, trabalha com ia, motivação, experiência com llm",
    sources: ["omie", "zeeway"],
  },
  {
    id: "projeto", kind: "project", title: "Um projeto que eu apresentaria em uma entrevista",
    question: "Escolha um projeto importante. Quem precisava dele, o que dependia de você e qual foi o resultado?",
    expected: "Situação, responsabilidade, decisões e resultado. Informe período, tecnologias e uma métrica verificável se houver. Sem número, descreva a mudança observada.",
    aliases: "projetos, case, impacto, resultados, entrega, desafio",
    sources: ["gupy", "amazon"],
  },
  {
    id: "agentes", kind: "technical", title: "Agentes em produção e uso de ferramentas",
    question: "Conte sobre um agente que você construiu. O que ele podia consultar ou executar, e quando precisava da aprovação de alguém?",
    expected: "Fluxo real, fonte do contexto, ferramentas chamadas, decisões de arquitetura, permissões, falhas esperadas, supervisão e resultado.",
    aliases: "agente, tool calling, function calling, segurança, guardrails, multiagente, ada",
    sources: ["omie", "zeeway"],
  },
  {
    id: "qualidade-ia", kind: "technical", title: "Como avalio qualidade em aplicações de IA",
    question: "Como você descobriu se um agente respondia bem e continuava funcionando depois de uma mudança?",
    expected: "Exemplos de casos reais de teste, critério de aceitação, rastreamento de falhas e alguma decisão baseada em qualidade, latência ou custo.",
    aliases: "evals, qualidade, avaliação, observabilidade, regressão, tracing, custo, latência",
    sources: ["omie", "zeeway"],
  },
  {
    id: "arquitetura", kind: "technical", title: "Uma decisão de arquitetura",
    question: "Que decisão de arquitetura exigiu escolher entre duas alternativas? Por que você escolheu a que foi para produção?",
    expected: "Limitações, alternativas consideradas, contribuição individual, decisões sobre testes ou operação e o que faria diferente hoje.",
    aliases: "arquitetura, trade-off, decisões técnicas, escalabilidade, testes, produção",
    sources: ["amazon", "zeeway"],
  },
  {
    id: "falha", kind: "behavior", title: "Um erro e o que fiz a respeito",
    question: "Me conte uma situação em que algo importante falhou. Como você descobriu o problema, comunicou e corrigiu a causa?",
    expected: "Um episódio específico, impacto, ação imediata, correção e aprendizado. Fale da sua contribuição sem expor pessoas ou clientes.",
    aliases: "erro, falha, fraqueza, feedback, crise, incidente, aprendeu",
    sources: ["gupy", "amazon"],
  },
  {
    id: "lideranca", kind: "behavior", title: "Liderança, autonomia e colaboração",
    question: "Quando você precisou alinhar uma decisão difícil com uma equipe ou área de negócio, como conduziu a conversa?",
    expected: "Quem precisava se alinhar, qual era o desacordo, o que você fez pessoalmente e como a equipe chegou ao resultado.",
    aliases: "liderança, conflito, mentoria, colaboração, stakeholder, time, trabalho em equipe",
    sources: ["gupy", "amazon"],
  },
  {
    id: "preferencias", kind: "story", title: "O tipo de oportunidade que procuro",
    question: "Que tipo de desafio você quer assumir agora? Quais condições de trabalho e modalidades de contrato fazem sentido?",
    expected: "Foco da vaga, escopo, autonomia, remoto/híbrido/presencial, CLT ou PJ e informações que deseja compartilhar.",
    aliases: "oportunidade, por que está buscando, remoto, contrato, CLT, PJ, motivação, disponibilidade de início",
    sources: ["gupy"],
  },
  {
    id: "salario-atual", kind: "salary_current", title: "Como responder sobre remuneração atual",
    question: "Se perguntarem quanto você ganha hoje ou quanto ganhou na última vaga, o que você quer que a Ada diga com as suas palavras?",
    expected: "Escreva a resposta pública completa. Pode preferir manter a remuneração reservada e perguntar pela faixa da vaga. Só escreva valores que queira publicar.",
    aliases: "salário atual, último salário, quanto ganha, remuneração atual",
    sources: ["indeed", "glassdoor"],
  },
  {
    id: "pretensao", kind: "salary_target", title: "Como responder sobre pretensão salarial",
    question: "Se perguntarem qual é a sua pretensão salarial, qual resposta você daria? Sua posição muda entre CLT e PJ?",
    expected: "Escreva a resposta pública completa. Se quiser citar valores, indique faixa, moeda, período e regime. Diga se prefere alinhar escopo ou pacote primeiro.",
    aliases: "pretensão, expectativa salarial, faixa salarial, salário esperado, valores, proposta",
    sources: ["indeed", "glassdoor"],
  },
]

export const answerExamples: Record<string, string> = {
  origem: "Comecei em [ano] quando [contexto]. Meu primeiro projeto resolveu [problema]. Eu fiz [contribuição], e isso me levou a [etapa seguinte].",
  carreira: "Entre [ano] e [ano], trabalhei na [empresa] como [cargo]. Minha responsabilidade era [escopo]. A entrega que mais representa esse período foi [exemplo].",
  ia: "Passei a trabalhar com IA a partir de [problema]. No projeto [nome], assumi [responsabilidade]. A primeira entrega passou a ajudar [público] a [resultado].",
  projeto: "O problema era [situação]. Eu fiquei responsável por [tarefa]. Escolhi [ação] porque [motivo]. O resultado observado foi [evidência].",
  agentes: "O agente ajudava [público] a [tarefa]. Eu integrei [ferramentas] e coloquei [controle] na etapa de [risco]. Quando [condição], uma pessoa revisava a ação.",
  "qualidade-ia": "Antes de publicar uma mudança, testei [casos] e acompanhei [sinal]. Quando notei [falha], ajustei [decisão]. Verifiquei o efeito por [critério].",
  arquitetura: "Precisávamos escolher entre [alternativas] sob [restrição]. Recomendei [opção] porque [evidência]. Depois da entrega, [efeito ou aprendizado].",
  falha: "Detectei [problema] por [sinal]. Informei [equipe] e fiz [contenção]. Corrigi [causa] e acrescentei [controle] para evitar recorrência.",
  lideranca: "Havia um desacordo sobre [decisão]. Eu reuni [áreas], propus [ação] e combinei [critério]. O resultado foi [efeito observado].",
  preferencias: "Procuro uma oportunidade em [área] para assumir [escopo]. Posso atuar em [modalidade e regime] e me interesso por times que [condição relevante].",
  "salario-atual": "Prefiro conversar sobre o valor da posição. Vocês já têm uma faixa definida para esse escopo?",
  pretensao: "Para [regime e escopo], estou considerando [faixa e moeda] por [período]. Posso avaliar o pacote completo. Qual faixa vocês planejaram para a posição?",
}
