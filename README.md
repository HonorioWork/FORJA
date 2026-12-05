# FORJA — piloto brasileiro

## Desenvolvimento 0.2

A branch `forja-0.2` contém a **0.2.0-alpha.3**, com trilha sequencial, foco offline, certificados, carreira, diário privado, backup ZIP e exportações. Veja [ROADMAP.md](ROADMAP.md) e [PROGRESS.md](PROGRESS.md) para os critérios pendentes. Esta revisão roda em demonstração; o site público continua na versão anterior.

Verificação: `pnpm lint` (sintaxe JavaScript), `pnpm test`, `pnpm build`. Testes HTTP locais exigem permissão de loopback. Diário exige conta real. O gateway em `infra/ai/` pode ser configurado com `VITE_FORJA_AI_URL` e fica desativado por padrão. A interface oferece histórico privado, status e cancelamento. A implantação do DeepSeek gratuito está em [infra/ai](infra/ai/README.md). Desktop: [política e pendências de assinatura](docs/SIGNING.md).

O backup ZIP contém dados e anexos privados quando há conta conectada. A importação JSON adiciona somente marcações e sessões ausentes, após confirmação. O ZIP e a importação não restauram certificados, diário, configurações ou credenciais. Guarde a exportação em local privado.

Repositório: https://github.com/HonorioWork/FORJA. Estado atual em [DEPLOYMENT-STATUS.md](DEPLOYMENT-STATUS.md). Contas reais desativadas até validação de e-mail; demonstração independente.

PWA responsiva em português, com preto obsidiana, grafite e dourado. Código próprio sob proposta **AGPL-3.0-only** (texto em `LICENSE`; confirmar a adoção antes da primeira publicação). Sem conta proprietária de IA e sem chamadas a modelos externos.

## Rodar

O ZIP inclui a demonstração já compilada em `dist/`. Com Node.js instalado, execute `node scripts/preview.mjs` (ou `ABRIR-FORJA.cmd` no Windows) e abra `http://127.0.0.1:4173/`. Essa opção não exige instalar dependências. Não abra `index.html` diretamente pelo explorador: módulos e PWA precisam de HTTP.

Requisitos: Node.js 22+ (24 recomendado) e pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abra o endereço exibido e clique em **Experimentar demonstração**. A demonstração usa armazenamento local e não envia e-mails. Para testar a PWA: `pnpm build` e `pnpm preview`. Para testes: `pnpm test`.

## Implementado

- Landing page, quatro abas mobile (Início, Rotina, Forja IA, Perfil), animação discreta e redução de movimento.
- Login/cadastro, confirmação por código e recuperação numérica via Supabase Auth. E-mails e banco reais requerem configuração.
- Um registro canônico por dia/atividade: Saúde, Estudos e Início compartilham o mesmo checklist.
- Metas pessoais: sono 00h–08h; alimentação; flexões 2×5 e abdominais 2×10 seg/qua/sex; estudo em dias úteis.
- Um único objetivo ativo, JavaScript inicial, conteúdos editáveis, prazo e progresso.
- Férias manuais; retorno aprovado com três dias úteis de carga reduzida e escolha entre prazo estendido ou redistribuição. Sono e treino nunca acumulam dívida.
- Imprevistos com revisão/aprovação, motivação diária, histórico, exportação JSON e mural imprimível.
- Regras locais desacopladas em `src/assistant.js`; nenhuma RAG ou modelo está conectado.
- PostgreSQL, RLS por `user_id`, controle de concorrência por versão, migration e testes.
- Manifest, ícones, service worker, workflow de GitHub Pages com publicação desativada por padrão.

## Configuração externa

Siga [SETUP.md](SETUP.md). Defina primeiro o projeto Supabase e o repositório de destino. Nenhum projeto remoto foi criado ou modificado. A busca por FORJA nas instalações conectadas e na conta GitHub consultada não retornou repositório; isso não comprova inexistência em contas não conectadas.

Copie `.env.example` para `.env` e preencha **somente** URL e chave `sb_publishable_`. Nunca use `service_role`, `sb_secret`, senha de banco ou SMTP em variáveis `VITE_`.

## Arquitetura e limites do piloto

`src/domain.js` concentra regras puras; `backend.js` persiste o estado; `recovery.js` controla recuperação; `main.js` renderiza a interface. O estado é um documento JSONB por usuário, com um único objeto `goal`. As conclusões usam chave `data:atividade`; cada conteúdo tem ID estável. Essa escolha torna alterações atômicas e evita registros divergentes entre telas. Limite de 2 MB por usuário no piloto; antes de escalar, normalizar histórico e adicionar paginação/arquivamento.

Contas reais leem e salvam no Supabase; o app mantém os dados da conta em memória, além da sessão padrão do Auth. Não há fila offline de alterações pessoais. Sem conexão, salvar é bloqueado e o usuário recebe aviso. Sincronização ocorre ao abrir/recarregar ou usar **Atualizar dados**. Escritas concorrentes são rejeitadas e exigem atualizar antes de repetir; não há fusão automática ou Realtime.

Datas seguem o fuso local do dispositivo. Histórico preserva conclusões anteriores; mudar o conteúdo inicia nova trilha. O mural é uma semana modelo, com notas de férias/retorno, não uma prescrição. Sono/treino/alimentação são metas fornecidas pelo usuário. A IA local não diagnostica nem prescreve.

O service worker guarda apenas a estrutura pública e recursos do próprio site, nunca Auth ou respostas do banco. A primeira visita precisa de internet. iPhone: Safari → Compartilhar → Adicionar à Tela de Início. Android/PC: instalar pelo menu do navegador quando disponível. Instalação em aparelhos físicos ainda não foi verificada.

## Validação

Veja [TEST-REPORT.md](TEST-REPORT.md). Testes locais não substituem a validação com o projeto Supabase final e o provedor SMTP.

## Evolução aberta

Veja [AI-ROADMAP.md](AI-ROADMAP.md). Para contribuir: abra uma issue com comportamento esperado, implemente em branch e execute testes/build. Não inclua dados reais, arquivos `.env`, e-mails pessoais ou credenciais em commits/issues. Dependências mantêm suas próprias licenças; a AGPL do FORJA não relicencia conteúdo de terceiros.
