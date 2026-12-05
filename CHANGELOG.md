# Alterações

## 0.2.0-beta.2 — rotina pessoal

- O resumo da rotina mais recente com fechamento na sexta-feira aparece no Início.
- Os filtros da rotina quebram em linhas em telas estreitas, preservando o checklist e o calendário.

## 0.2.0-beta.1 — piloto pessoal

- Login com conta criada pelo administrador e cadastro público fechado no novo projeto Supabase.
- Agenda privada e trilha Cisco verificadas com sessão real. Separação por usuário e XP conferidos com dados sintéticos revertidos.
- Desktop conectado ao mesmo projeto do aplicativo web. Recuperação por e-mail permanece pendente.

## 0.2.0-alpha.3
- Conversas FORJA com histórico privado, nova conversa, exclusão, status de conexão e interrupção da geração.
- O gateway aceita Ollama ou llama.cpp. O DeepSeek R1 Distill 1.5B Q4_K_M foi executado localmente no Windows com autenticação sintética no gateway. O motor local exige chave privada para gerar.
- Contagens de progresso só são enviadas ao DeepSeek quando selecionadas. Sem um servidor disponível, as regras locais identificam a resposta e o app permanece utilizável.
- Unidades systemd e preparação isolada sem AVX para Zorin, com limites de recursos. A implantação no notebook ainda aguarda acesso autorizado.

## 0.2.0-alpha.2
- Foco offline com fila por conta, resolução de conflitos e sessões idempotentes.
- Backup ZIP de dados e certificados, além de importação JSON validada de marcações e sessões.
- Prazos e módulos pessoais por curso, data civil compartilhada entre calendário, rotina e sessões.
- Metas profissionais e lembretes optativos enquanto o app estiver aberto.
- Forja IA com endpoint HTTPS opcional, consentimento por pergunta e fallback local.
- Bandeja e inicialização opcional em Tauri. Compilação e assinatura separadas.

## 0.2.0-alpha.1 — em desenvolvimento
- Edição de dados dos certificados com permissões limitadas aos campos editáveis.
- Reabertura offline da rotina com cópia mínima por conta e sessão válida.
- Pausas seletivas, histórico de férias e horário e duração em imprevistos. Resumo semanal fecha na sexta e exclui marcações pausadas.
- Edição e exclusão de eventos pessoais e feriados nacionais fixos do [calendário federal de 2026](https://legis.sigepe.gov.br/sigepe-bgp-ws-legis/legis-service/download/?id=0026440285-ALPDF%2F2025#page=1), projetados para anos seguintes.
- Certificados, anexos privados e competências com exportação de resumo profissional.
- XP calculado no PostgreSQL com histórico, níveis e créditos únicos por atividade, dia, semana ou curso.
- Fila do checklist para sessões abertas sem conexão, com sincronização ao reconectar e aviso de conflito.
- Edição e filtros de oportunidades de carreira.
- Calendário em quatro períodos na Rotina, com prazos, eventos pessoais e fuso configurável para a data de referência.
- Mural semanal A4/A3 em preto e branco, baseado na rotina e nas marcações reais, com opções para ocultar informação.
- Diário privado com edição, exclusão e consentimento por registro. Gateway de IA experimental separado da PWA.
- Primeira compilação Windows de teste concluída no GitHub Actions, sem assinatura.
- Central Cisco sequencial com horas estimadas fornecidas pelo piloto, explicitamente não validadas.
- Confirmação de conclusão independente das horas estudadas; anotações por curso.
- Cronômetro persistente por timestamps, pausa/retomada e sessões sem duplicação por finalização repetida.
- Cadastro inicial de oportunidades com histórico de situação.
- CSV protegido contra fórmulas e exportação de prazo em ICS.
- Resumo comparativo semanal sem inventar dados ausentes.
- Ajuste às quatro cores aprovadas.
- Sem alteração do esquema remoto ou habilitação prematura de autenticação real.
