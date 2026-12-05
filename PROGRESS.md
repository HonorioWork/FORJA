# FORJA 0.2 — checkpoint

- Base retomada em 6b9c551. Destino forja-0.2 em HonorioWork/FORJA. Main, site público e dados do Supabase preservados nesta revisão.
- Alpha.2 inclui foco offline idempotente, backup ZIP/importação parcial, prazos e módulos por curso, metas profissionais, avisos locais, bandeja/startup e gateway opcional. Matriz detalhada em ROADMAP.md.
- Lint, 40 testes e build web passaram. Teste no navegador em demonstração confirmou Perfil, Rotina e quatro abas principais. ZIP sintético aberto com biblioteca de arquivos do Windows. Testes no PostgreSQL local cobriram A/B, Storage e XP; testes remotos das migrações anteriores foram revertidos.
- Supabase: o painel sob a sessão atual exibiu "You do not have access to this project" para FORJA. CLI sem credencial administrativa e conector restrito ao banco. SMTP gratuito possível com remetente verificado; não foi configurado. Cadastro público desativado. Intervenção externa: sessão administrativa na organização proprietária e remetente SMTP autorizado pelo titular. Nunca enviar a credencial por chat.
- Catálogo Cisco: fontes oficiais de cargas históricas documentadas em docs/CISCO.md, com oferta atual pendente.
- Windows: acompanhar o workflow do commit alpha.2 e verificar os hashes finais. A compilação anterior 6b9c551 está no run 47483522838. Artefatos de commits anteriores não representam alpha.2.
- Zorin: nenhum acesso autorizado identificado. Gateway preparado, padrão local. Google OAuth, Web Push e SignPath seguem pendentes.
- Retomar pela validação do Windows, autenticação real e integração A/B. Próximos itens locais: exclusão de conta e restauração completa; concluir as lacunas na matriz antes de criar RC.
