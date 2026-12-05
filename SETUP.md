# Configurar o piloto

O projeto hospedado já existe e a migration já foi aplicada: consulte `DEPLOYMENT-STATUS.md`. Após validar e-mails, definir `VITE_AUTH_ENABLED=true` no ambiente local e nas Repository Variables e recompilar. Sem essa opção o site serve apenas a demonstração.

## 1. Identificar destino

Antes de qualquer implantação, registrar organização/projeto Supabase e proprietário/nome do repositório GitHub. Não reutilizar projeto existente sem revisar tabelas e políticas. A migration cria `public.forja_state`; colidir com uma tabela existente interrompe a operação em vez de substituí-la.

## 2. Banco e ambiente local

O CLI 3.5.0 está fixado; confirme comandos com `pnpm exec supabase --help`. O arquivo `supabase/config.jsonc` foi gerado pelo CLI. Com Docker disponível:

```sh
pnpm exec supabase start
pnpm exec supabase migration up --help
pnpm exec supabase migration up
```

Não execute reset em banco com dados reais. Para hospedado, selecione primeiro o projeto certo e confira `supabase link --help` e `supabase db push --help`; revise a migration antes de aplicá-la. Alternativamente, execute o SQL da migration no editor SQL do projeto identificado, registrando a aplicação para não executá-la duas vezes. Nenhuma migration foi aplicada em serviço hospedado nesta entrega.

A tabela concede apenas SELECT/INSERT/UPDATE/DELETE a `authenticated`, com RLS explícita em todas as operações. `anon` e `public` não têm acesso. `user_id` referencia `auth.users`; a autorização nunca usa `user_metadata`. A função de versão é `SECURITY INVOKER`, com `search_path` vazio. Não há views nem funções privilegiadas públicas. Verifique que o schema public e a tabela estão expostos na Data API do projeto (as regras atuais exigem grants explícitos).

## 3. Supabase Auth e e-mail

1. Ativar provedor Email, cadastro e **Confirm email**. Desativar login anônimo. Mínimo de senha: 12 caracteres.
2. Em Auth → Email templates, aplicar `supabase/templates/confirmation.html` em **Confirm signup** e `recovery.html` em **Reset password**. Ambos usam `{{ .Token }}`, não `ConfirmationURL`. Configurar OTP de 6 dígitos, expiração de 600 segundos e intervalo mínimo entre envios de 60 segundos. Ajustar rate limits no servidor; a interface não é barreira contra abuso.
3. Configurar SMTP próprio no painel: host, porta, usuário, senha, remetente/domínio verificado e nome FORJA. Manter credenciais somente no servidor/painel. Configurar SPF/DKIM/DMARC no domínio do provedor. O SMTP padrão do Supabase é limitado e não deve ser usado para público geral.
4. Em URL Configuration, usar a URL final exata como Site URL e na lista de redirect URLs. Para testes: `http://localhost:5173/`, `http://127.0.0.1:5173/`, `http://localhost:4173/`. Para Pages: `https://PROPRIETARIO.github.io/REPOSITORIO/`. Preservar a barra final e a mesma base do build. Não liberar curingas amplos em produção.
5. Preencher `.env` usando `.env.example`. URL + chave publicável apenas. Reiniciar Vite após alterar.

### Recovery OTP verificado na documentação

Fluxo implementado: `resetPasswordForEmail(email)` → e-mail com `{{ .Token }}` → `verifyOtp({email, token, type: 'recovery'})` → `updateUser({password})` → `signOut()`. A redefinição usa um cliente separado com sessão apenas em memória. Recarregar a página durante a recuperação exige iniciar novamente. Erros de código inválido/expirado não liberam o formulário de senha.

O tipo `recovery` consta nos tipos oficiais `EmailOtpType`; os templates documentam Token como OTP numérico. O projeto FORJA `jmjtqycdancyjscbjsop` existe. Faltam configurar Auth no painel e um remetente SMTP autorizado e testar a entrega real. O remetente padrão aceita somente membros da equipe do projeto. Na confirmação inicial, usa-se `verifyOtp` com `type: 'email'`. Os dois templates numéricos são necessários.

Referências consultadas em 03–04/12/2026:

- [Templates e Token](https://supabase.com/docs/guides/auth/auth-email-templates)
- [verifyOtp](https://supabase.com/docs/reference/javascript/auth-verifyotp)
- [Tipos oficiais incluindo recovery](https://github.com/supabase/auth-js/blob/master/src/lib/types.ts)
- [Autenticação por senha](https://supabase.com/docs/guides/auth/passwords)
- [SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
- [URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Changelog](https://supabase.com/changelog.md)

## 4. Teste real obrigatório antes do uso público

Em um projeto de teste identificado, criar duas contas fictícias controladas A/B. Confirmar ambos os e-mails. Com A, salvar uma tarefa; com B, verificar que ela não aparece. Pela Data API autenticada como B, tentar SELECT/UPDATE/DELETE do UUID A e INSERT com user_id A: nenhum dado deve vazar ou ser alterado. Repetir no sentido contrário. Repetir sem sessão. Rodar os advisors de segurança do projeto.

Solicitar recuperação de A, testar código incorreto e expirado, validar código novo, redefinir senha e testar senha antiga/nova; reutilizar código deve falhar. Verificar rate limit, confirmação obrigatória e persistência em dois navegadores. Nenhum teste deve imprimir senhas, tokens ou chaves. Os testes locais em `tests/rls.test.js` já exercitam as políticas em PostgreSQL/PGlite; o servidor Auth e a entrega de e-mail não são simulados como implantação real.

## 5. GitHub Pages

Após identificar/criar o repositório apropriado, enviar apenas o código, lockfile e documentação; nunca node_modules, `.env`, dados exportados ou credenciais. Em Settings → Pages, selecionar GitHub Actions. Configurar Repository Variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_BASE_PATH` (`/REPOSITORIO/`; `/` para domínio raiz). As duas primeiras são públicas por definição, nunca use chaves secretas.

O workflow testa e compila em PRs e main, mas só publica quando `FORJA_DEPLOY_ENABLED` for `true`. Só habilitar após confirmar destino, migrations, Auth, SMTP e licença. Para domínio próprio, configurar DNS/HTTPS e ajustar URLs no Supabase. Pages hospeda somente arquivos estáticos; Auth/banco permanecem no Supabase, que pode ser auto-hospedado.

## 6. Privacidade operacional

Sem analytics e sem coleta externa pela IA local. Sessões persistentes permitem manter login; em aparelho compartilhado use Sair. Exportações contêm dados pessoais: não publicar. Exclusão de conta deve ser tratada pelo operador usando ferramenta administrativa no servidor; excluir auth.users remove o estado por cascade. Não há tela de exclusão de conta no piloto. Antes do uso público, definir contato/controlador, política de privacidade, retenção, backup e procedimento de exclusão. A entrega não declara conformidade legal automática.
