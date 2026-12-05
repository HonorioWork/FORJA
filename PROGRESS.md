# FORJA 0.2 — checkpoint

- Base retomada em 6b9c551. Destino forja-0.2 em HonorioWork/FORJA. Main, site público e dados do Supabase preservados nesta revisão.
- Alpha.2 inclui foco offline idempotente, backup ZIP/importação parcial, prazos e módulos por curso, metas profissionais, avisos locais, bandeja/startup e gateway opcional. Matriz detalhada em ROADMAP.md.
- Lint, 40 testes e build web passaram. Teste no navegador em demonstração confirmou Perfil, Rotina e quatro abas principais. ZIP sintético aberto com biblioteca de arquivos do Windows. Testes no PostgreSQL local cobriram A/B, Storage e XP; testes remotos das migrações anteriores foram revertidos.
- Supabase: o painel sob a sessão atual exibiu "You do not have access to this project" para FORJA. CLI sem credencial administrativa e conector restrito ao banco. SMTP gratuito possível com remetente verificado; não foi configurado. Cadastro público desativado. Intervenção externa: sessão administrativa na organização proprietária e remetente SMTP autorizado pelo titular. Nunca enviar a credencial por chat.
- Catálogo Cisco: fontes oficiais de cargas históricas documentadas em docs/CISCO.md, com oferta atual pendente.
- Windows: acompanhar o workflow do commit alpha.2 e verificar os hashes finais. A compilação anterior 6b9c551 está no run 47483522838. Artefatos de commits anteriores não representam alpha.2.
- Zorin: nenhum acesso autorizado identificado. Gateway preparado, padrão local. Google OAuth, Web Push e SignPath seguem pendentes.
- Retomar pela validação do Windows, autenticação real e integração A/B. Próximos itens locais: exclusão de conta e restauração completa; concluir as lacunas na matriz antes de criar RC.

## Essencial + DeepSeek gratuito — alpha.3

- Retomada em 9e8172f. DeepSeek R1 Distill Qwen 1.5B Q4_K_M real validado no computador principal com llama.cpp b12760, com hashes do pacote e dos pesos verificados. Resposta de estudo em aproximadamente 11 s. Porta apenas local, chave exigida pelo motor, sessão Supabase simulada. Qualidade experimental, com palavras misturadas em alguns testes.
- Forja IA com conversas, histórico privado, cancelamento, status e consentimento para enviar pergunta, dois trechos anteriores e, separadamente, contagens de progresso. Sem acesso do modelo a diário, anexos ou operações que alterem dados. Fallback local identificado.
- Zorin sem endpoint de acesso autorizado. Preparação sem AVX e unidades systemd isoladas em infra/ai; LiveKit não foi acessado. Falta teste autenticado via HTTPS em PC e iPhone, com sessão administrativa Supabase e remetente SMTP autorizado para OTP. Cadastro público permanece desativado.
- Lint, 42 testes e build web passaram. Interface local testada em largura reduzida: quatro abas, duas conversas, abertura do histórico e resposta convencional, sem transbordamento.
- Próximo checkpoint: confirmar artefato Windows do último commit e SHA-256; validar instalação. Continuar em alpha até login/OTP e uso real no dispositivo. Google Agenda, Web Push avançado, Authenticode, updater, RAG e memória avançada adiados.
