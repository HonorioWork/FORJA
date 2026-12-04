# Forja IA: regras agora, RAG depois

O provider atual recebe pergunta + estado e devolve `{text, rule, sources, provider}`. Não faz inferência com modelo, busca na internet, recomendação médica ou alteração automática da rotina. A interface informa isso. Regras e frases motivacionais são próprias e inspecionáveis.

Para futura RAG: criar um serviço separado, mantendo segredos fora do frontend. Exigir catálogo por documento com URL, autor, licença exata, versão/data de obtenção, permissões de redistribuição, atribuição e hash. Somente depois de validar a licença, extrair trechos, armazenar em PostgreSQL/pgvector e retornar citações rastreáveis. Conteúdo público não significa conteúdo livre. PubMed é um índice, não uma licença para todos os artigos; guias governamentais e OMS precisam de verificação por documento. Wikipédia/MDN também exigem atribuição e cumprimento da licença aplicável à versão utilizada. Nenhum corpus foi baixado ou incorporado.

Avaliar um modelo realmente aberto, com licença de pesos/código/dados compatível com o objetivo do projeto; medir português, citações, privacidade, custo e hardware antes de escolher. Olmo é uma candidata do planejamento anterior, não uma dependência instalada. Hospedar localmente ou em servidor próprio é uma opção futura.

O provider de IA nunca deve executar SQL ou ações de conta diretamente. Mudanças de agenda passam pelas funções de domínio e confirmação do usuário. Testes futuros: recuperação de evidências, citações falsas, injeção em documentos, isolamento entre usuários e recusa de diagnóstico/prescrição.
