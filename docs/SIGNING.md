# Assinatura e distribuição

Estado: preparação. Nenhuma assinatura foi gerada ou alegada.

O workflow desktop-test gera somente artefatos de teste, sem publicar release estável, sem privilégios de escrita no repositório e sem segredos. Ainda faltam validar a compilação e fixar Cargo.lock gerado pela primeira resolução bem-sucedida. Não distribuir como build reproduzível antes disso.

Na alpha.2 o pacote de teste é configurado para incluir instalador NSIS, executável direto, indicação Authenticode, `SHA256.txt` e `SOURCE-COMMIT.txt`. Compare o SHA registrado com o commit, e o hash com o binário antes de testar. Inicialização automática é opcional na bandeja. Fechar a janela recolhe o app; o menu da bandeja permite sair.

Atualizações automáticas estão desativadas até existir chave pública configurada, chave privada guardada fora do repositório e secret de CI protegido. Não gerar chave descartável: perder a chave impede atualizações futuras da instalação existente. A assinatura de updater Tauri não equivale a Authenticode.

Fluxo final: build verificado → aprovação/assinatura Authenticode → verificar assinatura Windows → assinatura Tauri do artefato final → SHA-256 dos bytes finais → publicação candidata. Nunca modificar instalador depois de assinar.

SignPath requer projeto OSS mantido e já lançado na forma a assinar. O FORJA ainda não tem release Windows verificada; solicitação não enviada. Confirmar licenças de todas as dependências e componentes incluídos, configurar política de assinatura baseada em CI e aprovação humana para releases. Não contratar certificado pago.

Referências verificadas em 04/12/2026:
- https://signpath.org/terms
- https://v2.tauri.app/plugin/updater/
- https://v2.tauri.app/release/

Não desativar Defender/SmartScreen. Builds de teste devem permanecer identificados como não assinados.
