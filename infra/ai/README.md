# DeepSeek gratuito no FORJA

## Estado verificado

O modelo DeepSeek R1 Distill Qwen 1.5B Q4_K_M foi baixado do registro oficial e conferido por SHA-256. O llama.cpp b12760 para Windows também teve o SHA-256 conferido. No Ryzen 5 5600G, com duas threads, um pedido por vez e rede restrita ao loopback, a consulta de estudo atravessou o gateway e retornou resposta real. A chamada dedicada levou cerca de 11 s; a diferença de memória livre do sistema chegou a 1,6 GiB durante essa rodada, sem medição de pico exclusivo do processo. O motor bloqueou geração sem a chave local. A autenticação do gateway nesse teste foi sintética. O modelo pequeno pode misturar idiomas e deve ser tratado como experimental.

O Zorin e o iPhone continuam sem teste real. Nenhum serviço foi instalado no computador principal, e nenhum serviço RODA foi acessado. Os executáveis e pesos do teste ficam em `artifacts/deepseek-smoke/`, fora do Git.

## Implantação isolada no Zorin

O perfil do i3-380M usa llama.cpp compilado sem AVX, AVX2, AVX-512, FMA ou F16C. A compatibilidade do binário depende do teste na máquina. Ollama é alternativa apenas se o teste local comprovar compatibilidade.

1. Abra uma sessão administrativa autorizada no notebook. Execute `sh infra/ai/prepare-zorin.sh --check` para verificar CPU, memória disponível, disco, sensores e o inventário Docker somente para leitura. Confira que 8081 e 8787 estão livres. Não pare nem reconfigure o LiveKit.
2. Reserve no mínimo 2,5 GiB disponíveis antes de iniciar o modelo. Com Git, compilador C/C++, CMake, curl e Node 24 disponíveis, execute `sh infra/ai/prepare-zorin.sh --prepare /opt/forja-model` para compilar o motor com um trabalho por vez e baixar os pesos verificados. Use um caminho exclusivo e inexistente. O script não inicia serviços.
3. Disponibilize o checkout e as dependências do FORJA em `/opt/forja`, com acesso de leitura pelo usuário restrito `forja-ai`. Prepare `/etc/forja-ai.env` conforme o exemplo. Gere uma chave local aleatória de 32 bytes em hexadecimal em `/etc/forja-model.token` com permissões 0600 para root. O systemd entrega o arquivo aos serviços via `LoadCredential`; a chave não deve ser publicada, enviada ao frontend ou anotada em logs.
4. Instale as duas unidades e inicie sem habilitar inicialização automática. O serviço do modelo limita RAM a 2.050 MiB, CPU a 100% de um núcleo, uma sessão simultânea e contexto 1.024. Observe RAM, temperatura, latência e LiveKit durante o teste. Se o notebook ficar pressionado, encerre somente as unidades FORJA. Habilite a inicialização automática de ambas somente após o teste. Não configure reinício automático do motor enquanto a memória estiver abaixo do limite.
5. Encaminhe apenas `/status` e `/answer` através de um proxy HTTPS autorizado, com limite de 8 KiB no corpo, limite por IP e timeout de até 100 s. Use a origem HTTPS exata do app em `FORJA_ORIGIN`. Não exponha diretamente 8081, 8787 ou 11434; não altere a rede do LiveKit. Não registre corpo nem cabeçalho Authorization no proxy.
6. Em um build de teste web, ajuste `VITE_FORJA_AI_URL=https://HOST/answer`. Para o desktop, a origem da WebView e o CSP devem autorizar estritamente o destino aprovado. Valide uma sessão Supabase real antes de ligar autenticação pública. Faça o teste no PC e no iPhone com a mesma origem web.

O gateway autentica cada geração no Supabase e aceita apenas a pergunta, até dois trechos da conversa e contagens explicitamente selecionadas. Ele limita a frequência por conta e uma solicitação simultânea, cancela a chamada ao motor se o navegador desconectar e valida a resposta como texto. Não recebe diário, certificados ou dados de outros usuários. O status público expõe apenas a disponibilidade e o modelo esperado. Sem conexão ou autorização, o motor convencional do FORJA é usado.

## Referências

- [DeepSeek 1.5B no Ollama](https://ollama.com/library/deepseek-r1:1.5b)
- [Build e interface do servidor llama.cpp](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md)
- [llama.cpp b12760](https://github.com/ggml-org/llama.cpp/releases/tag/b12760)
- [Validação de sessão pelo Supabase](https://supabase.com/docs/reference/javascript/auth-getuser)

A licença dos pesos disponibilizados (MIT, base Qwen sob Apache-2.0) não significa que dados e processo de treinamento estejam integralmente abertos. RAG e memória avançada estão adiados.
