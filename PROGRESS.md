# FORJA 0.2 — checkpoint

## Auditoria
- Projeto 0.1 recuperado do repositório local, sem alterações pendentes na origem.
- Destino: HonorioWork/FORJA; frontend Vite/JavaScript; Supabase existente preservado.
- Pasta anterior preservada como cópia de segurança. Nenhum dado remoto alterado.

## Em execução
- Próxima revisão de 57e5eed: edição de metadados de certificados aplicada no Supabase e verificada com duas contas sintéticas em transação revertida. A CLI administrativa não tem credencial de acesso; o conector não expõe Auth/SMTP. O cadastro público segue desativado.
- Rotina offline reabre com sessão local válida e cópia de até 7 dias. A cópia não contém identidade de perfil, diário, certificados, carreira, eventos pessoais nem anotações. Operações de cronômetro sem conexão e teste no navegador autenticado ainda pendentes.
- Férias com pausa seletiva e histórico; imprevistos com horário e duração; resumo na sexta mais recente exclui marcações de metas pausadas; edição/exclusão de eventos e feriados nacionais fixos desde 2026.
- Nesta revisão passaram lint, 34 testes, build web e verificação do diff.
- Autenticação: OTP `Token` reconfirmado na documentação. O projeto correto está acessível no conector de banco, que não configura Auth/SMTP. Nenhuma credencial SMTP autorizada foi encontrada; conta pública continua desativada.
- Certificados: interface privada e migração aplicada ao Supabase FORJA. Bucket privado, limite de 8 MB, três políticas de arquivo e RLS de metadados verificados. PostgreSQL local testa arquivos A/B; Supabase remoto testa metadados A/B em transação revertida. Falta upload real autenticado.
- XP: migração aplicada ao Supabase FORJA. A/B e remarcação sem duplicidade verificados em transação revertida. Os registros pessoais são autodeclarados; XP não atesta realização externa. Meta semanal inicial: estudo em cinco dias úteis.
- Offline parcial: uma sessão já aberta pode registrar marcações sem conexão. A fila IndexedDB é separada por conta, guarda só mudanças de checklist e usa a versão atual do servidor no envio. Diário e certificados não são gravados no IndexedDB. Lint, 29 testes e build passaram. Teste da fila em navegador autenticado continua pendente.
- Carreira: edição preserva histórico de situação; busca por empresa/cargo combinada com filtro de situação.
- Branch `forja-0.2`, commit inicial d49454d publicado. Main/site preservados.
- Cursos sequenciais, ativação explícita na agenda, notas, foco persistente, carreira, diário privado, CSV/ICS e resumo semanal implementados parcialmente (matriz em ROADMAP.md).
- Em 05/12/2026, lint, 21 testes e build web passaram na revisão com diário e gateway.
- Calendário integrado à aba Rotina com dia, semana, mês e ano, eventos manuais e fuso da data de referência. Lint, 24 testes e build web passaram após essa mudança.
- Mural semanal A4/A3 integrado ao Perfil, derivado da rotina, com ocultação de dados. Lint, 25 testes e build web passaram. Prévia de impressão e teste físico pendentes.
- Build web passou; teste UI local confirmou ativação Cisco, cronômetro pausado persistente após reload e avanço explícito para segundo curso. Corrigidos resumos que ainda mostravam conteúdos JavaScript.
- CI Windows concluiu com sucesso no commit d49454d e gerou o artefato de teste sem assinatura: https://github.com/HonorioWork/FORJA/actions/runs/47397184053/artifacts/15876389465 . Instalação física e assinatura ainda pendentes. Esse instalador antecede diário e gateway.
- Gateway IA separado: validação de sessão injetável, consentimento, CORS, limites e esquema; testes HTTP locais passaram com permissão de loopback. Modelo e Supabase real não testados no gateway.
- Nenhuma release 0.2 publicada; requisitos ainda não verificados permanecem pendentes.

## Pendências externas conhecidas
- Autenticação real: configuração de e-mail/SMTP/templates e teste de entrega pendentes.
- Notebook Zorin/LiveKit: nenhum acesso identificado; não alterar serviços RODA.
- Rust não encontrado no PATH; assinatura Authenticode depende de aprovação externa.
- Catálogo Cisco não retornou conteúdo na consulta inicial; horas informadas pelo usuário ainda não validadas.

## Próximo checkpoint
- Conferir a compilação Windows do último commit na branch `forja-0.2`. Instalar e verificar o artefato antes de oferecer release candidata.
- Validar reabertura e fila em navegador com conta real e ampliar offline para operações de foco e estudo. Depois avançar nos demais itens da matriz.
- Ao retomar após limite de uso, continuar deste arquivo e consultar git status, sem recriar o projeto. Não há retomada automática durante interrupção da execução.
