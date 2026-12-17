# Painel da Ada

O acesso privado fica em `/ada/painel`. O chat do portfólio fica em `/ada/conversar` e usa `POST /api/ada/chat`.

## Configuração

Use as variáveis de [.env.ada.example](../.env.ada.example). Defina uma senha exclusiva de pelo menos 12 caracteres em `ADA_ADMIN_PASSWORD` e um segredo aleatório com pelo menos 32 caracteres em `ADA_SESSION_SECRET`. É possível gerar o segredo com `openssl rand -hex 32`. Configure `ADA_PUBLIC_URL` com a origem HTTPS real do portfólio. No desenvolvimento local, use a origem HTTP do próprio servidor.

Na prévia em `127.0.0.1:3137`, defina `ADA_LOCAL_ADMIN_PASSWORD` em `.env.local` para usar uma senha própria de pelo menos seis caracteres. Reinicie `npm run preview:local` para aplicar a troca.

A aplicação grava o conteúdo no arquivo `ada.json` dentro de `ADA_DATA_DIR`. No Docker, indique um caminho dentro de um volume persistente, como `/data/ada`, e dê acesso de escrita ao usuário da aplicação. Execute uma instância do Next.js por conjunto de dados. Faça backup do volume antes de trocar de servidor. Preserve o segredo junto da configuração privada para poder reusar a autorização da agenda após a migração.

No GitHub Actions, configure `ADA_ADMIN_PASSWORD` e `ADA_SESSION_SECRET` em **Settings → Environments → production → Environment secrets**. Adicione `ADA_GOOGLE_CLIENT_ID` e `ADA_GOOGLE_CLIENT_SECRET` para usar a agenda. O servidor monta o volume `portfolio-ada` em `/data`. A prévia local usa sua própria base.

A entrevista privada pode usar GPT-6.2 Sol com o Codex CLI conectado na seção abaixo. O Ollama, configurado por padrão com `qwen2.5:3b`, é opcional. Se ele estiver indisponível, o chat público responde com as fontes do portfólio e os registros publicados. A consulta de agenda funciona separadamente.

Na prévia local, a busca de projetos usa o índice de repositórios públicos em `src/lib/github-public-index.json`. O campo `updated` registra a data da última coleta. Em produção, a busca atualiza os dados pelo GitHub e usa esse índice se a atualização falhar.

## Entrevista e revisão

1. Em **Entrevista**, escolha uma etapa da carreira. As perguntas incluem o início em 2014, trajetória por empresa, transição para IA, projetos, decisões de arquitetura, incidentes e liderança.
2. Descreva um caso com suas palavras. A Ada aponta uma lacuna e faz uma pergunta complementar. Edite o rascunho antes de salvar.
3. Abra **Conhecimentos** para criar registros manuais, editar rascunhos, anexar links públicos e escolher o que publicar. Os valores de remuneração só aparecem na resposta salarial aprovada pelo dono do painel.
4. Em **Tom de voz**, responda aos exemplos de estilo ou escreva instruções. Em **Testar Ada**, simule a pergunta de um recrutador em modo privado, incluindo os rascunhos.
5. Use **Publicar para recrutadores** para tornar o registro apto a embasar o chat público. Para retirá-lo do chat, volte o registro a rascunho.

### Conectar o Sol à entrevista

1. No painel autenticado, abra **Entrevista → GPT-6.2 Sol · Conectar Codex** e clique em **Gerar código**.
2. No computador em que o Codex CLI já está conectado com sua conta ChatGPT, abra o terminal do projeto e execute `npm run ada:codex`. Para a prévia local, use `npm run ada:codex -- http://127.0.0.1:3137`.
3. Cole o código temporário quando solicitado e deixe o terminal aberto. Assim que aparecer **Sol conectado**, envie sua resposta na entrevista. A identificação **Revisão por GPT-6.2 Sol** aparece quando o modelo retorna um rascunho válido.
4. Edite e salve o rascunho. Use **Conhecimentos → Publicar para recrutadores** após conferir os fatos e o tom. O chat público consulta os registros aprovados.

A conexão dura até duas horas ou até você desconectar no painel. O código autoriza somente o envio e o recebimento de uma revisão privada por vez. O login do Codex fica no computador que executa o comando.

As perguntas salariais têm dois registros separados, um para remuneração atual ou anterior e outro para pretensão. A Ada usa o texto aprovado integralmente. Em perguntas sem base suficiente, ela encaminha o recrutador para contato.

Em **Conhecimentos**, use **Importar base de carreira (.md)** para dividir o documento numerado em registros de trajetória, competências e projetos. A Ada consulta os rascunhos em **Testar Ada**. Publique apenas os registros que podem embasar o chat público. Reimportar o mesmo conteúdo preserva as edições e publicações existentes. Para estimar o tempo de uso de uma tecnologia, a Ada soma os meses dos empregos em que ela aparece na stack. Meses sobrepostos contam uma vez. Novos registros de trajetória publicados com o formato da base podem atualizar o cálculo.

A Ada do portfólio fala sobre Jean em terceira pessoa e usa as mensagens recentes para entender perguntas como “e quanto tempo?”. Quando há mais de um assunto possível, ela pede que a pessoa especifique. Pedidos de dados pessoais ou internos recebem uma resposta de privacidade. Uma ofensa recebe um redirecionamento breve, com humor leve no primeiro caso. As funções de trabalho da Ada são descritas no portfólio como projeto.

## Google Agenda

No Google Cloud, habilite a Google Calendar API, crie um cliente OAuth do tipo Web Application e registre esta URI de redirecionamento para a origem do portfólio:

`https://jeansilva.app.br/api/ada/calendar/callback`

Configure `ADA_GOOGLE_CLIENT_ID` e `ADA_GOOGLE_CLIENT_SECRET` no Next.js. Em **Agenda**, clique em **Conectar Google Agenda** e autorize a consulta de disponibilidade e a criação de eventos. Se a agenda já estiver conectada apenas para consulta, use **Autorizar agendamentos**. Escolha os dias, o intervalo e a duração da reunião e ative **Oferecer horários no portfólio**.

A integração usa `calendar.freebusy` para consultar a agenda principal e `calendar.events.owned` para criar o evento confirmado. O contato lista horários restantes de hoje e dos dois próximos dias de segunda a sexta, dentro da disponibilidade configurada e no fuso de Brasília. Para bloquear feriados ou folgas, marque-os como ocupados na agenda principal. Após a seleção e a confirmação do recrutador, a Ada confere novamente a disponibilidade e pede ao Google que envie o convite. O chat continua oferecendo até três opções nos próximos 14 dias.

O aplicativo guarda o token de atualização cifrado no volume privado. **Desconectar agenda** elimina a cópia local do token e desliga as sugestões e confirmações.

## Destaques da página inicial

Em **Conhecimentos**, selecione **Destaque do portfólio** para preparar um título e uma descrição curta. **Publicar para recrutadores** inclui o destaque nos slides da página inicial. Voltar para rascunho ou excluir retira o destaque do site.

## Fontes do roteiro

Cada etapa exibe as próprias referências. O roteiro combina [entrevista por competências da Gupy](https://www.gupy.io/blog/entrevista-por-competencias-como-usar), [vaga de engenharia de agentes da Omie na Gupy](https://carreirasomie.gupy.io/jobs/12777194), [vaga de agentes LLM da Zeeway no LinkedIn](https://br.linkedin.com/jobs/view/engenheiro-a-de-ia-%E2%80%94-agentes-llm-s%C3%AAnior-remoto-at-zeeway-4489762885), [preparo técnico da Amazon Jobs](https://amazon.jobs/content/en-gb/how-we-hire/interview-prep/software-development-topics) e guias de remuneração do [Indeed](https://br.indeed.com/conselho-de-carreira/pagamento-salario/pretensao-salarial) e do [Glassdoor](https://www.glassdoor.com.br/blog/como-negociar-um-salario-em-entrevistas-de-emprego/).
