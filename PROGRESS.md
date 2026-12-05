# FORJA 0.2 — checkpoint

## Auditoria
- Projeto 0.1 recuperado do repositório local, sem alterações pendentes na origem.
- Destino: HonorioWork/FORJA; frontend Vite/JavaScript; Supabase existente preservado.
- Pasta anterior preservada como cópia de segurança. Nenhum dado remoto alterado.

## Em execução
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
- Continuar certificados/Storage e XP servidor, offline e demais pendências da matriz. Não interpretar código preparado como implantação.
- Ao retomar após limite de uso, continuar deste arquivo e consultar git status, sem recriar o projeto. Não há retomada automática durante interrupção da execução.
