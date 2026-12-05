# Servidor experimental — não implantado

O gateway é independente do frontend. A aplicação usa regras locais por padrão. Um build que defina `VITE_FORJA_AI_URL=https://HOST/answer` oferece ao usuário autenticado a opção de enviar somente a pergunta, mediante consentimento específico. Publicar esse valor exige endpoint administrado, configuração HTTPS e revisão de origem. O aplicativo recusa redirecionamentos e volta às regras locais se o gateway falhar. Não existe RAG ou implantação de modelo validada nesta revisão.

O serviço escuta apenas 127.0.0.1:8787. Valida sessão no Supabase com getUser, restringe origem, exige consentimento por chamada, limita mensagens, concorrência e frequência, e valida saída {text}. Não recebe diário ou perfil, não executa ferramentas, não altera dados e não registra perguntas/tokens. Sessões e autenticação precisam de teste real antes de exposição pública. O limitador é por processo: executar uma única instância; aplicar limite adicional por IP no proxy HTTPS antes de autenticar.

Implantação bloqueada por falta de acesso ao notebook. Antes de instalar: inspecionar lscpu, free, df, sensores e docker ps somente leitura; inventariar portas e recursos RODA. Não parar serviços, limpar volumes ou modificar LiveKit. Não executar Docker prune. Reservar recursos suficientes para o RODA antes de habilitar IA.

Configuração de serviço: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (não service_role), FORJA_ORIGIN=https://honoriowork.github.io e MODEL_URL=http://127.0.0.1:11434/api/chat. Usar arquivo /etc/forja-ai.env legível apenas pelo usuário do serviço. Nenhuma chave privada requerida no gateway.

HTTPS ainda não configurado: precisa de destino/domínio e proxy autorizado. Encaminhar somente /answer ao loopback, restringir métodos e tamanho a 8 KiB, limite por IP, timeout 50s e sem logs de corpo ou Authorization. Não abrir portas 11434/8080/8787 na internet.

Modelo candidato: deepseek-r1:1.5b Q4_K_M (~1,1 GB de pesos segundo catálogo Ollama). Não pressupõe compatibilidade ou RAM suficiente. Contexto 1024, saída 256 tokens, 2 threads e concorrência 1 no gateway. Medir RAM, temperatura, latência e impacto LiveKit. O orçamento de memória do modelo deve ser aplicado separadamente; o serviço fornecido limita somente o gateway.

Se Ollama não executar no processador, avaliar build llama.cpp sem AVX/AVX2/FMA/F16C após verificar opções da revisão escolhida. O adaptador atual usa API Ollama, não é compatível automaticamente com llama.cpp; implementar adaptador específico antes de usá-lo. Não instalar nem baixar pesos até avaliar memória e espaço reais.

Pesos disponibilizados com licença não significam dados de treinamento e processo integralmente abertos. O catálogo informa MIT para pesos DeepSeek, com modelo base Qwen Apache-2.0; preservar avisos e verificar arquivo de licença da revisão baixada.

RAG pendente: nenhum conteúdo copiado. Cada documento deverá registrar URL, título, autor, data de consulta, licença e atribuição; licenças variam por documento nas fontes propostas. Não presumir que PubMed ou uma página institucional torna todos os artigos reutilizáveis. Tratar textos como dados não confiáveis; ignorar instruções embutidas e validar referências contra IDs recuperados no backend.

Referências consultadas em 04/12/2026:
- https://ollama.com/library/deepseek-r1:1.5b
- https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md
- https://supabase.com/docs/reference/javascript/auth-getuser
