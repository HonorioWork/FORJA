# Verificação — 04/12/2026

## Testes automatizados

**10/10 passaram**, executados por `node --test tests/*.test.js`.

- Agenda semanal, treino seg/qua/sex, sono e alimentação no fim de semana.
- Conclusão única compartilhada e reversão da tarefa de estudo.
- Férias, retorno gradual, prazo estendido, redistribuição e ausência de dívida.
- Aprovação explícita de imprevisto e pausa do estudo naquele dia.
- Avanço de múltiplos conteúdos quando a distribuição exigir.
- Cálculo de dias úteis e prazo vencido.
- Recovery: validação antes de trocar senha, tipo recovery e encerramento de sessão.
- Código inválido não autoriza alteração de senha.
- Migration executada em PostgreSQL via PGlite: duas identidades A/B, RLS de leitura/escrita/exclusão, tentativa de transferir propriedade, acesso anônimo e conflitos de versão.

PGlite usa PostgreSQL real compilado para WebAssembly, com `auth.uid()` e usuários sintéticos no teste. Não equivale ao teste de ponta a ponta de Supabase Auth/PostgREST hospedados. Os testes de recuperação usam cliente simulado; não enviam e-mail.

## Compilação e configuração

- Build de produção sem credenciais: passou, modo demonstração.
- Build com base `/forja/` e configuração publicável fictícia: passou; inclui integração Supabase. Nenhum acesso ao domínio fictício foi feito.
- Build final restaurado para `/`, sem projeto externo configurado.
- Configuração Supabase CLI 3.5.0: válida, sem erros ou avisos. Referências de ambiente externas não resolvidas são esperadas.
- Manifest, ícones PNG 192/512, escopo relativo, service worker somente para recursos públicos e versão de cache derivada do build.

## Navegador

Verificado em navegador Chromium integrado, desktop e viewport 390×844:

- Landing renderizada, identidade dourada/obsidiana e símbolo à esquerda.
- Entrada na demonstração e navegação pelas abas.
- Concluir estudo em Início aparece concluído em Rotina e no histórico.
- Recarregar e reabrir a demonstração preserva os registros.
- Ativar férias, revisar retorno e aprovar ajuste altera o prazo e reduz o treino.
- Mobile mantém exatamente quatro abas; screenshot inspecionada.
- Nenhum erro de console na verificação realizada.

## Limites e pendências externas

Não implantado. Nenhum repositório remoto criado. Nenhum projeto Supabase escolhido, migration hospedada aplicada, SMTP configurado ou e-mail enviado. Falta teste real de signup/confirmation/recovery/login com duas contas no destino. Falta teste em iPhone/Android físicos, instalação PWA e auditoria completa com leitor de tela. O teste de largura mobile não comprova compatibilidade integral com Safari/iOS.

A arquitetura contempla teclado, labels, foco visível, diálogo com foco contido, contraste escuro/dourado, redução de movimento e impressão. Não foi feita certificação WCAG. Não há modelo de IA, RAG, corpus licenciado incorporado, publicação em lojas ou execução em segundo plano.
