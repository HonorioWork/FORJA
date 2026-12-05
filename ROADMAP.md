# FORJA 0.2 — matriz de entrega

Estado: alpha incremental, não é entrega integral dos 17 RF.

| RF | Estado real nesta revisão | Falta |
| --- | --- | --- |
| 01 Estudos | Lista sequencial, confirmação explícita, notas, sessões persistidas | Validar catálogo, módulos oficiais, unificar objetivo anterior/agenda, prazos por curso |
| 02 Certificados | Cadastro, competências, resumo profissional, upload e download privados; RLS aplicada e isolamento de metadados verificado | Testar upload/download com conta real, edição e ZIP |
| 03 XP | Livro de XP transacional no Postgres, pontos e histórico por usuário; repetição testada local e remotamente | Validar interface com conta real e módulos Cisco; metas semanais personalizáveis e sem penalização por pausas |
| 04 Férias | Base 0.1 preservada | Períodos completos, pausas seletivas, incidentes com duração |
| 05 Relatórios | Resumo sob demanda de registros e comparação | Agendamento sexta, sono, consistência com metas históricas |
| 06 Diário | CRUD e consentimento por registro; exportação JSON; bloqueado na demonstração | Teste ponta a ponta com conta real; IA não consome o diário |
| 07 Notificações | Pendente | Push, backend, silêncio e desktop |
| 08 Google Agenda | Pendente | OAuth backend, credenciais, sincronização incremental |
| 09 Foco | Implementado básico | Validação visual/dispositivos, vínculo com metas diárias |
| 10 Carreira | Cadastro e edição dos dados, busca por empresa/cargo, filtro por situação e histórico de situação | Metas profissionais, lembretes e teste de interface com conta real |
| 11 Offline | Cache público e fila IndexedDB por conta para checklist em sessão já aberta; reconexão, detecção de conflito e descarte confirmado | Teste no navegador autenticado; reabrir rotina offline, registrar sessões e operar cronômetro offline |
| 12 Calendário | Dia, semana, mês e ano; rotina, prazo, registros e eventos manuais; fuso da data de referência; ICS de prazo | Feriados automáticos, edição/exclusão de eventos, integração Google e fuso compartilhado com rotina/sessões |
| 13 Mural | Semana escolhida, horários e marcações, A4/A3 em preto e branco, ocultação de estudo/saúde/marcações | Validar prévia A3 e impressora física; rotina piloto completa |
| 14 Backup | JSON, CSV, ICS e impressão existentes | Importação validada, ZIP, exclusão de conta |
| 15 Desktop | Tauri e workflow Windows geraram instalador de teste no commit d49454d | Testar instalação, notificações, bandeja, startup e updater |
| 16 Assinatura | Pesquisa inicial | Chaves updater seguras, solicitação SignPath e assinatura real |
| 17 IA | Motor local preservado; gateway separado testado com autenticação simulada e serviço preparado | HTTPS, autenticação real, modelo, RAG, implantação e benchmark |

Nenhum serviço novo contratado. Nenhum acesso ao notebook identificado; LiveKit não foi alterado.
