# Implantação FORJA

## Beta.2 — rotina automática

- A correção do relatório semanal e do layout móvel chegou ao [site publicado](https://honoriowork.github.io/FORJA/) a partir do commit `9ee47ac`. A sessão autenticada mostrou a rotina e a sincronização sem pendências. Cadastro público segue fechado.
- [Deploy Pages](https://github.com/HonorioWork/FORJA/actions/runs/47583919819) · [Build Windows](https://github.com/HonorioWork/FORJA/actions/runs/47583919804)
- [Beta.2 no GitHub Releases](https://github.com/HonorioWork/FORJA/releases/tag/v0.2.0-beta.2) com instalador, portátil e SHA-256 conferidos. O portátil abriu no Windows em perfil isolado.

## Beta pessoal — 05/12/2026

- Projeto ativo da Beta `cstgmvifksyingwsocvl`, criado em São Paulo na organização Work. As quatro migrações foram executadas e a API confirmou cadastro público fechado.
- Login real do piloto, sincronização da agenda privada e ativação da trilha Cisco confirmados no novo banco. Teste A/B com rollback validou isolamento de estado, certificados, Storage e XP.
- Recuperação por e-mail adiada. O gateway DeepSeek segue opcional, e o motor de regras locais funciona sem servidor de IA.
- GitHub Actions passou a usar o Supabase Work. [Site publicado e verificado](https://honoriowork.github.io/FORJA/) pelo [workflow Pages](https://github.com/HonorioWork/FORJA/actions/runs/47549394753).
- [Pré-release v0.2.0-beta.1](https://github.com/HonorioWork/FORJA/releases/tag/v0.2.0-beta.1) publicada a partir de `fed30bf`, com instalador e portátil Windows x64 sem assinatura e SHA-256 conferido. O portátil abriu no Windows. O layout do site e a tela de login foram verificados em tamanho de iPhone no navegador.

## Implantação inicial — 04/12/2026

- Repositório público criado e código enviado: https://github.com/HonorioWork/FORJA
- Pages configurado para GitHub Actions; publicação habilitada.
- Supabase FORJA criado na organização autorizada, região sa-east-1 (São Paulo).
- Projeto: jmjtqycdancyjscbjsop.
- Migration forja_private_state aplicada com sucesso em banco inicialmente vazio.
- Verificação de segurança Supabase concluída sem alertas.
- Configuração local .env contém apenas URL e chave publicável; arquivo ignorado pelo Git.
- Frontend publicado e verificado: https://honoriowork.github.io/FORJA/
- Workflow 47338955725 concluído com sucesso; demonstração online aberta e conferida.
- Teste no PostgreSQL hospedado passou: isolamento A/B, transferência de proprietário e acesso anônimo. Dados sintéticos revertidos por ROLLBACK.
- GitHub recebeu somente URL e chave publicável. Cadastro desativado por VITE_AUTH_ENABLED=false até validar Auth e SMTP.
- O navegador entrou em outra organização Supabase (mhyfgygwhaljkuwgwais); não foi criado outro projeto.
- Pendente: login na conta Supabase com acesso ao projeto autorizado, URLs Auth, templates OTP, SMTP e testes reais de e-mail. Depois habilitar VITE_AUTH_ENABLED=true e recompilar.
- Para retomar: verificar este arquivo e o último workflow; não recriar repositório/projeto.

O pacote ZIP anterior permanece como demonstração local. Não representa esta implantação parcial.
