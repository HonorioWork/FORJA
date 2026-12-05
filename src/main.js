import {saveDiary,deleteDiary,diaryPanel} from './diary.js';
import {addCalendarEvent, calendarPanel, calendarViews, editCalendarEvent, removeCalendarEvent, setCalendarZone, validCalendarDate, zonedDay} from './calendar.js';
import {muralPanel, printMural, printOptions} from './mural.js';
import {addCertificate, certificatePanel, certificateSummary, deleteCertificate, downloadCertificate, listCertificates, updateCertificate} from './certificates.js';
import {loadXp, xpPanel} from './xp.js';
import {clearChecks, forgetRoutine, pendingChecks, queueCheck, queueFocus, readRoutine, rememberRoutine, replayOffline} from './offline.js';
import {backupJSON, makeBackupZip, mergeHistory} from './backup.js';
import {dueReminders, reminderPanel, reminderSettings} from './reminders.js';
import {addCareerGoal, careerGoalPanel, completeCareerGoal} from './career-goals.js';
import {latestFriday,routineReportDay,weeklyReport,calendarICS} from './reports.js';
import {studyPanel} from './journey-ui.js';
import {careerPanel} from './career-ui.js';
import {journey,activeCourse,activateTrack,completeCourse,timerStart,timerPause,timerResume,timerFinish,courseNote,editCoursePlan,markCourseModule,addApplication,editApplication,changeApplication,elapsed,csv} from './journey.js';
import './style.css';
import {dayKey,addDays,initialState,tasksFor,toggleTask,completedLessons,startVacation,returnProposal,finishVacation,approveUnexpected,studyPlan,motivation} from './domain.js';
import {supabase,recovery,assertResult,loadState,saveState,redirectTo} from './backend.js';
import {answerQuestion,gatewayStatus,gatewayUrl,profileMetrics} from './assistant.js';
import {appendExchange,conversationPanel,priorContext,readChats} from './conversations.js';
import {recordActualMinutes,routineFor,routineGroups,saveRoutine} from './routine-plan.js';
import {applyRoutineActivity,applyRoutineSettings,prepareRoutineImport,projectedCourseEnd,routineEditor,routineMetrics,routineSummary} from './routine-views.js';

const app=document.querySelector('#app');
const aiEndpoint=gatewayUrl(import.meta.env.VITE_FORJA_AI_URL);
const chat={owner:null,id:null,rows:[],controller:null,status:null};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const logo=`<span class="brand"><img src="${import.meta.env.BASE_URL}icon.svg" alt="" width="42" height="42">FORJA</span>`;
let state=null,user=null,version=0,demo=false,tab='Início',filter='todos',date=dayKey(new Date(),'America/Sao_Paulo'),busy=false,notice='',authMode='login',authEmail='',verifiedRecovery=false,proposal=null;
const demoKey='forja:demonstracao:v1';
let calendarView='week', calendarDate=null;
let muralOptions=null;
let certificates={owner:null,rows:[]}, xp={owner:null,result:null};
let certificateEdit=null;
let pending=0, career={};
let snapshotOnly=false;
const ownCertificates=()=>user&&certificates.owner===user.id?certificates.rows:[];
const panels = {Início:()=>home()+routineSummary(state,date)+routineReportPanel(), Rotina:routinePage, 'Forja IA':ai, Perfil:()=>!demo&&(!navigator.onLine||snapshotOnly)?offlinePanel():profile()+offlinePanel()+xpPanel(!demo&&xp.owner===user?.id?xp.result:null)+muralPanel(date)+careerPanel(state,career)+careerGoalPanel(state)+reminderPanel(state.reminders)+diaryPanel(state,demo)+certificatePanel(ownCertificates(),demo?null:user?.id,certificateEdit)};

function reportText(end){
 const report=weeklyReport(state,end);
 const {completed,recorded,rate,studyMinutes}=report.current;
 const completion=rate===null?'Nenhuma marcação registrada.':`${completed}/${recorded} marcações concluídas (${rate}%).`;
 const metrics=routineMetrics(state,end,true);
 const extra=metrics?`Trabalho e projetos: ${metrics.work} min. Exercícios: ${metrics.workouts} dias. Sono: ${metrics.sleep===null?'sem registro':metrics.sleep+' min por noite em média'}. `:'';
 return `Semana encerrada em ${end}. ${completion} ${studyMinutes} min de foco. Semana anterior: ${report.previous.completed} conclusões. ${extra}${report.missing.slice(metrics?1:0).join(' ')}`;
}

function routineReportPanel(){
 if(snapshotOnly)return '';
 const end=routineReportDay(state,accountDay());
 return end?`<section class="panel"><h2>Resumo semanal</h2><p>${esc(reportText(end))}</p></section>`:'';
}

function offlinePanel() {
 if(demo||!user)return '';
 return `<section class="panel"><h2>Sincronização</h2><p>${navigator.onLine?'Online':'Offline'} · ${pending} alterações pendentes</p>${(pending||snapshotOnly)&&navigator.onLine?btn('Sincronizar checklist','sync-checks','secondary'):''} ${pending&&navigator.onLine?btn('Descartar fila local','discard-checks','quiet'):''}</section>`;
}

function chatOwner(){return demo?'demo':user?.id??null;}
function prepareChat(){
 const owner=chatOwner();
 if(owner!==chat.owner){
  chat.controller?.abort();
  const rows=readChats(state?.aiChats);
  Object.assign(chat,{owner,id:rows[0]?.id??crypto.randomUUID(),rows,controller:null,status:null});
 }
}
function resetChat(){chat.controller?.abort();Object.assign(chat,{owner:null,id:null,rows:[],controller:null,status:null});}
function canStoreChat(){return !!user&&!demo&&navigator.onLine&&!snapshotOnly&&!pending;}
async function saveChat(){if(canStoreChat()&&!busy)await persist({...state,aiChats:chat.rows});}

async function chatAction(action,id){
 prepareChat();
 if(action==='stop'){chat.controller?.abort();return;}
 if(chat.controller)return;
 if(action==='new')chat.id=crypto.randomUUID();
 if(action==='select'&&chat.rows.some(row=>row.id===id))chat.id=id;
 if(action==='delete'){
  if(!window.confirm('Excluir esta conversa do histórico?'))return;
  const saved=state.aiChats?.some(row=>row.id===chat.id);
  if(saved&&!canStoreChat())return message('Reconecte e sincronize a conta para excluir a conversa salva.');
  chat.rows=chat.rows.filter(row=>row.id!==chat.id);
  chat.id=chat.rows[0]?.id??crypto.randomUUID();
  await saveChat();
 }
 if(action==='status'&&aiEndpoint&&user&&!demo){
  const owner=chat.owner;
  chat.status='Verificando servidor…';render();
  const result=await gatewayStatus(aiEndpoint);
  if(chat.owner!==owner)return;
  chat.status=result.available?`Servidor disponível · ${result.engine}`:'Servidor indisponível · regras locais';
 }
 render();
}

async function sendChat(form){
 prepareChat();
 const question=String(form.get('question')??'').trim();
 if(!question||question.length>1000||chat.controller)return;
 if(!chat.rows.some(row=>row.id===chat.id)&&chat.rows.length>=8)return message('Exclua uma conversa antes de iniciar outra.');
 const owner=chat.owner, id=chat.id, current=state;
 const consent=!!user&&!demo&&navigator.onLine&&form.get('aiConsent')==='on';
 const controller=new AbortController();chat.controller=controller;notice='';render();
 try{
  const response=await answerQuestion({question,state:current,consent,endpoint:aiEndpoint,signal:controller.signal,
   metrics:consent&&form.get('aiMetrics')==='on'?profileMetrics(current):undefined,
   context:consent?priorContext(chat.rows.find(row=>row.id===id)):undefined,
   getAccessToken:async()=>{const session=assertResult(await supabase.auth.getSession()).session;return session?.user.id===owner?session.access_token:null;}});
  if(controller.signal.aborted||chatOwner()!==owner||chat.controller!==controller)return;
  chat.rows=appendExchange(chat.rows,id,question,response);
  if(response.model)chat.status=`Servidor disponível · ${response.engine}`;
  else if(response.unavailable)chat.status='Servidor indisponível · regras locais';
  await saveChat();
 }catch(error){if(!controller.signal.aborted&&chatOwner()===owner)notice=error.message??'Não foi possível responder.';}
 finally{if(chat.controller===controller){chat.controller=null;render();document.querySelector('#assistant-form textarea')?.focus();}}
}

async function syncChecks(discard=false) {
 if(!user||demo||busy||!navigator.onLine)return;
 const owner=user.id;
 busy=true;
 try {
  const operations=await pendingChecks(owner);
  pending=operations.length;
  if(!operations.length&&!snapshotOnly)return;
  const remote=await loadState(owner);
  if(user?.id!==owner)return;
  const merged=discard?remote.payload:replayOffline(remote.payload,operations);
  const final=merged===remote.payload?remote:await saveState(owner,merged,remote.version);
  if(user?.id!==owner)return;
  await clearChecks(operations);
  const remaining=await pendingChecks(owner);
  if(user?.id!==owner)return;
  pending=remaining.length;
  state=final.payload;
  version=final.version;
  snapshotOnly=false;
  await rememberRoutine(owner,final).catch(()=>{});
  notice=discard?'Fila local descartada.':'Checklist sincronizado.';
 } catch(error){if(user?.id===owner)notice=error.message??'Sincronização pendente.';}
 finally {busy=false;render();}
}

async function changeCheck(task) {
 if(busy)return;
 const next=toggleTask(state,task,date);
 if(demo||navigator.onLine)return persist(next);
 const owner=user?.id;
 if(!owner)return;
 const key=`${date}:${task.id}`;
 busy=true;
 try {
  await queueCheck(owner,date,task.id,state.checks[key]?.done??null,next.checks[key].done,version);
  if(user?.id!==owner)return;
  state=next;
  pending++;
  notice='Salvo neste dispositivo. Sincronização pendente.';
 } catch {notice='Não foi possível salvar no dispositivo.';}
 finally {busy=false;render();if(navigator.onLine&&pending)void syncChecks();}
}

async function changeFocus(next) {
 if(demo||navigator.onLine)return persist(next);
 const owner=user?.id;
 if(busy||!owner)return;
 busy=true;
 try {
  await queueFocus(owner,version,state,next);
  if(user?.id!==owner)return;
  state=next;
  pending++;
  notice='Sessão salva no dispositivo. Sincronização pendente.';
 } catch {notice='Não foi possível salvar a sessão no dispositivo.';}
 finally {busy=false;render();if(navigator.onLine&&pending)void syncChecks();}
}

async function refreshXp(owner) {
 try {
  const result=await loadXp(supabase,owner);
  if(user?.id===owner&&!demo){xp={owner,result};if(tab==='Perfil'&&!busy)render();}
 } catch { /* The rest of the profile remains available if XP cannot synchronize. */ }
}

async function certificateOperation(operation, success='Certificados atualizados.') {
 if (!user || demo || busy) return;
 const owner=user.id;
 busy=true;
 let messageText=success;
 try {
  try { await operation(owner); }
  catch (error) { messageText=error.message??'Não foi possível concluir.'; }
  if (user?.id===owner) {
   const rows=await listCertificates(supabase,owner);
   if (user?.id===owner) certificates={owner,rows};
  }
 } catch { if (messageText===success) messageText='Não foi possível atualizar a lista de certificados.'; }
 finally {busy=false;if(user?.id===owner)message(messageText);}
}
const accountDay=()=>dayKey(new Date(),state?.timeZone??'America/Sao_Paulo');
const tabs=[['Início','⌂'],['Rotina','▦'],['Forja IA','✧'],['Perfil','◯']];
const btn=(text,action,cls='')=>`<button class="${cls}" data-action="${action}">${text}</button>`;
function message(text){notice=text;render();}
function progress(){const tasks=tasksFor(state,date).filter(task=>!task.optional),done=tasks.filter(t=>state.checks[`${date}:${t.id}`]?.done).length;return {done,total:tasks.length,percent:tasks.length?Math.round(done/tasks.length*100):0};}
function taskList(group='todos'){
 const tasks=tasksFor(state,date).filter(t=>group==='todos'||t.group===group);
 return `<div class="task-list">${tasks.map(t=>{
  const saved=state.checks[`${date}:${t.id}`];
  return `<div><label class="task ${saved?.done?'done':''}"><input type="checkbox" data-task="${esc(t.id)}" ${saved?.done?'checked':''} ${busy?'disabled':''}><span><strong>${esc(t.title)}</strong><small>${esc(t.detail)}${saved?.done&&saved.actualMinutes?` · ${Number(saved.actualMinutes)} min registrados`:''}</small></span><span class="task-time">${esc(t.time)}</span></label>${t.actualEnabled&&tab==='Rotina'&&(demo||navigator.onLine&&!snapshotOnly)?`<details><summary>Registrar tempo real</summary><form data-routine-minutes="${esc(t.id)}"><label>Minutos<input name="minutes" type="number" min="1" max="1440" required value="${esc(saved?.actualMinutes)}"></label><button class="secondary">Salvar tempo</button></form></details>`:''}</div>`;
 }).join('')||'<p>Sem atividades nesta categoria hoje.</p>'}</div>`;
}

function routineFilters(){
 const categories=routineFor(state,date)?Object.entries(routineGroups):[['saude','Saúde'],['estudos','Estudos']];
 return [['todos','Tudo'],...categories].map(([id,title])=>`<button data-filter="${id}" aria-pressed="${filter===id}">${title}</button>`).join('');
}

function routinePage(){
 const today=accountDay(),forecast=projectedCourseEnd(state,today);
 const projection=forecast?`<p class="subtle">Previsão de conclusão pela agenda e sessões registradas: ${esc(forecast)}. A conclusão do curso continua explícita.</p>`:'';
 return routine()+studyPanel(state)+projection+calendarPanel(state,calendarView,calendarDate??today,forecast)+(demo||navigator.onLine&&!snapshotOnly?routineEditor(state,today,!!user&&!demo):'');
}
function landing(){return `<header class="landing-head">${logo}<nav aria-label="Acesso">${btn('Entrar','login','quiet')}${btn('Criar conta','signup','primary')}</nav></header>
<main id="main" class="landing"><section class="landing-hero"><div><p class="eyebrow">BRASILEIRO. ABERTO. SEU.</p><h1>Você não precisa<br>mudar tudo.<br><em>Só dar o<br>próximo passo.</em></h1><p class="intro">Transforme intenção em rotina. Um espaço para cuidar de você, aprender e construir o futuro — no seu ritmo.</p><div class="actions">${btn('Começar minha jornada','signup','primary')}${btn('Experimentar demonstração','demo','secondary')}</div><p class="subtle">Sem anúncios. Sem competição. Com espaço para recomeçar.</p></div>
<div class="hero-art" aria-label="Prévia ilustrativa de uma rotina"><div class="orbit"></div><div class="preview-card"><div class="eyebrow">UM DIA DE CADA VEZ</div><h2>O próximo passo<br>é seu.</h2><div class="preview-progress"><span>Seu ritmo, sua evolução</span><span>✧</span></div><div class="bar"><i style="width:65%"></i></div><div class="preview-task">✓ <span>Reservar tempo para você<small>Saúde & bem-estar</small></span></div><div class="preview-task">✓ <span>Aprender algo novo<small>Um objetivo de cada vez</small></span></div><div class="preview-task">○ <span>Celebrar o caminho<small>Progresso, sem perfeição</small></span></div><span class="badge">PRÉVIA ILUSTRATIVA</span></div><div class="art-caption">DISCIPLINA COM GENTILEZA.</div></div></section>
<section class="pillars"><article><span>01 / DIREÇÃO</span><h2>Menos ruído.<br>Mais intenção.</h2><p>Um único objetivo de estudo ativo. Pequenas tarefas conectadas ao seu dia.</p></article><article><span>02 / EQUILÍBRIO</span><h2>A vida acontece.<br>A rotina se adapta.</h2><p>Férias, imprevistos e retorno gradual. Sem acumular dívida de sono ou treino.</p></article><article><span>03 / AUTONOMIA</span><h2>Código aberto.<br>Dados privados.</h2><p>Projeto piloto brasileiro, preparado para hospedagem própria e evolução pela comunidade.</p></article></section><footer>FORJA · Beta 0.2 <span>Feito para evoluir com você.</span></footer></main>`;}
function auth(){
 const titles={login:'Bom ter você aqui.',signup:'Seu primeiro passo.',confirm:'Confirme seu e-mail.',recover:'Vamos recomeçar.',otp:'Confira sua caixa de entrada.',reset:'Uma nova senha.'};
 return `<header class="landing-head">${logo}${btn('Voltar','landing','quiet')}</header><main id="main" class="auth-layout"><section><p class="eyebrow">SUA EVOLUÇÃO COMEÇA AQUI</p><h1>Um espaço<br>para <em>você.</em></h1><p>Uma conta. Sua rotina. Seu próprio caminho.</p></section><section class="panel auth-card"><h2>${titles[authMode]}</h2>${!supabase?'<p class="alert">Contas reais aguardam a configuração do Supabase. A demonstração já está disponível.</p>':''}<form id="auth-form">
${authMode!=='reset'?`<label>E-mail<input name="email" type="email" autocomplete="email" required value="${esc(authEmail)}"></label>`:''}
${['login','signup','reset'].includes(authMode)?`<label>${authMode==='reset'?'Nova senha':'Senha'}<input name="password" type="password" autocomplete="${authMode==='login'?'current-password':'new-password'}" minlength="${authMode==='login'?1:12}" required></label>${authMode!=='login'?'<small>Use pelo menos 12 caracteres.</small><label>Confirme a senha<input name="confirmPassword" type="password" autocomplete="new-password" minlength="12" required></label>':''}`:''}
${['confirm','otp'].includes(authMode)?'<p>Digite o código numérico enviado por e-mail.</p><label>Código de segurança<input name="token" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label>':''}
<button class="primary wide" ${!supabase||busy?'disabled':''}>${busy?'Aguarde…':({login:'Entrar',signup:'Criar conta',confirm:'Confirmar e-mail',recover:'Enviar código',otp:'Validar código',reset:'Salvar nova senha'})[authMode]}</button></form>
<div class="auth-links">${authMode==='login'?btn('Esqueci minha senha','recover','quiet')+btn('Ainda não tenho conta','signup','quiet'):btn('Voltar ao login','login','quiet')}${authMode==='otp'?btn('Solicitar outro código','recover','quiet'):''}${authMode==='confirm'?btn('Reenviar confirmação','resend','quiet'):''}</div>${!supabase?btn('Abrir demonstração','demo','secondary wide'):''}</section></main>`;
}
function home(){const p=progress();return `<div class="page-heading"><p class="eyebrow">SEU DIA, SUA CONSTRUÇÃO</p><h1>Vamos dar o<br><em>próximo passo${state.name?', '+esc(state.name):''}?</em></h1><p>${esc(motivation(date))}</p></div><div class="dashboard-grid"><section class="panel day-panel"><div class="section-head"><h2>O essencial de hoje</h2><span class="badge">${p.done} DE ${p.total}</span></div>${taskList()}${btn('Ver minha rotina','routine','quiet')}</section><aside><section class="panel gold-panel"><p class="eyebrow">CADA PASSO CONTA</p><div class="big-number">${p.percent}<small>%</small></div><p>do seu dia concluído</p><div class="bar"><i style="width:${p.percent}%"></i></div></section><section class="panel goal-panel"><span class="eyebrow">SEU FOCO ATUAL</span><h2>${esc(state.goal.title)}</h2><p>${state.journey?.track?`${journey(state).completed.length} de 8 cursos concluídos`:`${completedLessons(state).size} de ${state.goal.lessons.length} conteúdos concluídos`}</p><small>Até ${esc(state.goal.deadline)}</small></section></aside></div>`;}
function routine(){const plan=studyPlan(state);return `<div class="page-heading"><p class="eyebrow">UM DIA DE CADA VEZ</p><h1>Sua <em>rotina.</em></h1><p>Saúde e estudos, no mesmo lugar. Marque uma vez, acompanhe em todo o app.</p></div><div class="section-head"><label>Dia da rotina<input type="date" id="routine-date" value="${date}" max="${accountDay()}"></label><div class="filters" aria-label="Categorias">${routineFilters()}</div></div><section class="panel">${taskList(filter)}</section><div class="two-col"><section class="panel"><h2>Um objetivo, um caminho</h2><p>${esc(state.goal.title)} · ${state.journey?.track?'Trilha Cisco sequencial':plan.remaining+' conteúdos restantes'}</p><p>${state.journey?.track?'Estudos das 10h às 11h nos dias úteis.':plan.overdue?'Prazo vencido. Ajuste o prazo em Perfil.':`${plan.days} dias úteis disponíveis · até ${plan.perDay} conteúdo(s) por dia.`}</p><p class="subtle">${state.journey?.track?'Marcar a meta diária não conclui um curso. Confirme a conclusão na Central de estudos.':'Meta de estudo: 30 min nos dias úteis; 15 min nos três primeiros dias úteis após férias. O conteúdo seguinte aparece quando o anterior é concluído, até a distribuição do dia.'}</p></section><section class="panel"><h2>A vida aconteceu?</h2><p>Revise o impacto antes de aprovar. Não acumulamos treinos ou horas de sono.</p><form id="unexpected-form"><label>O que mudou?<input name="reason" maxlength="180" required placeholder="Um compromisso inesperado"></label><label>Ajuste do estudo<select name="strategy"><option value="extend">Estender o prazo em 1 dia</option><option value="redistribute">Redistribuir no prazo atual</option></select></label><button class="secondary">Revisar ajuste</button></form></section></div>`;}
function ai(){
 prepareChat();
 const endpoint=user&&!demo&&navigator.onLine?aiEndpoint:null;
 return conversationPanel({chats:chat.rows,id:chat.id,running:!!chat.controller,endpoint,persisted:canStoreChat(),status:endpoint?(chat.status??'Servidor configurado · status não verificado'):'Regras locais'});
}
function profile(){const plan=studyPlan(state);const history=Object.values(state.checks).filter(x=>x.done).sort((a,b)=>b.date.localeCompare(a.date));return `<div class="page-heading"><p class="eyebrow">SUA JORNADA</p><h1>Feito por <em>você.</em></h1><p>${demo?'Demonstração salva somente neste navegador.':esc(user?.email)}</p></div><div class="two-col"><section class="panel"><h2>Seu objetivo ativo</h2><form id="profile-form"><label>Como quer ser chamado?<input name="name" value="${esc(state.name)}" maxlength="40"></label><label>Objetivo<input name="title" value="${esc(state.goal.title)}" maxlength="80" required></label><label>Prazo<input name="deadline" type="date" value="${esc(state.goal.deadline)}" required></label><label>Conteúdos (um por linha)<textarea name="lessons" rows="5" required>${esc(state.goal.lessons.join('\n'))}</textarea></label><p class="subtle">Mudar o objetivo ou os conteúdos inicia uma nova trilha. O histórico anterior é preservado.</p><button class="primary">Salvar objetivo</button></form><p>${plan.remaining} conteúdos restantes.</p></section><section class="panel"><h2>Descanso também é progresso.</h2><p>${state.vacation?'Você está de férias desde '+esc(state.vacation.start)+'.':'Pause os estudos e treinos quando precisar. Sono e alimentação continuam como lembretes.'}</p>${state.vacation?btn('Planejar meu retorno','return','secondary'):`<form id="vacation-start"><label class="inline"><input type="checkbox" name="pause" value="study" checked> Pausar estudos</label><label class="inline"><input type="checkbox" name="pause" value="workout" checked> Pausar treinos</label><button class="secondary">Ativar férias</button></form>`}<hr><h3>Preferências</h3><label class="inline"><input id="reduce-motion" type="checkbox" ${state.reducedMotion?'checked':''}> Reduzir animações</label><p class="subtle">O fuso da rotina pode ser alterado no calendário.</p><h3>Seus dados</h3><div class="actions">${btn('Exportar JSON','export','secondary')}${btn('Exportar ZIP','export-zip','secondary')}${btn('Exportar CSV','csv','secondary')}${btn('Exportar prazo ICS','ics','secondary')}${btn('Resumo semanal','report','secondary')}${btn('Mural imprimível','print','secondary')}${btn('Atualizar dados','reload','quiet')}</div><details><summary>Importar histórico</summary><form id="history-import"><label>Marcação e sessão de estudo (JSON)<input type="file" name="backup" accept=".json,application/json" required></label><button class="secondary">Revisar importação</button></form></details><p class="subtle">${demo?'Nenhuma conta ou e-mail é criado na demonstração.':'Registros privados no Supabase. Não há anúncios ou envio de perguntas a modelos externos.'}</p>${btn(demo?'Sair da demonstração':'Sair da conta','logout','quiet')}</section></div><section class="panel"><h2>Histórico</h2><div class="history">${state.events.slice().reverse().map(e=>`<p><small>${esc(e.date)} · ${esc(e.type)}</small>${esc(e.detail)}</p>`).join('')}${history.slice(0,60).map(x=>`<p><small>${esc(x.date)} · Concluído</small>${esc(x.title)}</p>`).join('')||'<p>Seu primeiro passo será registrado aqui.</p>'}</div><small>Últimas 60 conclusões nesta tela; exportação contém todo o histórico.</small></section>`;}
function dialog(){if(!proposal)return '';return `<div class="modal-backdrop"><section role="dialog" aria-modal="true" aria-labelledby="dialog-title" class="panel modal"><h2 id="dialog-title">${proposal.type==='return'?'Seu retorno, sem pressa.':'Revisar imprevisto'}</h2>${proposal.type==='return'?`<p>Retomada gradual nos primeiros três dias úteis para as atividades que foram pausadas.</p><p>Opção de novo prazo: ${esc(proposal.deadline)}. Nenhuma atividade de sono ou treino será recuperada.</p>${proposal.paused.includes('study')?`<label>Como continuar?<select id="return-strategy"><option value="extend">Estender prazo até ${esc(proposal.deadline)}</option><option value="redistribute">Redistribuir conteúdos até ${esc(state.goal.deadline)}</option></select></label>`:''}`:`<p>${esc(proposal.reason)} · ${esc(proposal.timing.time)}, ${proposal.timing.minutes} min</p><p>${proposal.strategy==='extend'?'O prazo de estudo será estendido em 1 dia.':'Os conteúdos serão redistribuídos nos próximos dias úteis.'} O estudo de hoje será pausado. Sono e treino não serão acumulados.</p>`}<div class="actions">${btn('Aprovar ajuste','approve','primary')}${btn('Cancelar','cancel','secondary')}</div></section></div>`;}
function render(){document.documentElement.classList.toggle('reduce-motion',!!state?.reducedMotion);
 if(!state){app.innerHTML=(authMode==='landing'?landing():auth())+`<div role="status" class="notice">${esc(notice)}</div>`;return;}
 app.innerHTML=`<div class="app-shell"><aside class="sidebar">${logo}<nav aria-label="Principal">${tabs.map(([name,icon])=>`<button data-tab="${name}" ${tab===name?'aria-current="page"':''}><span aria-hidden="true">${icon}</span>${name}</button>`).join('')}</nav><div class="sidebar-bottom"><span class="eyebrow">EVOLUIR É UM PROCESSO.</span><p>Respeite o seu ritmo.</p><small>FORJA / ALPHA 0.2</small></div></aside><div class="workspace"><header class="app-header"><span class="mobile-brand">${logo}</span><span class="header-date">${new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'long'}).format(new Date(date+'T12:00:00'))}</span><span class="badge">${demo?'DEMONSTRAÇÃO':busy?'SALVANDO…':pending?'SINCRONIZAÇÃO PENDENTE':navigator.onLine?'CONTA PRIVADA':'OFFLINE'}${state.vacation?' · FÉRIAS':''}</span></header><main id="main">${panels[tab]()}</main><footer class="app-footer">Sua evolução. Suas regras. Seu futuro.</footer></div></div><div role="status" class="notice">${esc(notice)}</div>${dialog()}${printMural(state,muralOptions??{date,paper:'A4'})}`;
 if(proposal){app.querySelector('.app-shell').inert=true;app.querySelector('.modal button')?.focus();}
}
async function persist(next){if(busy)return;if(!demo&&(pending||snapshotOnly))return message('Sincronize o checklist no Perfil antes de alterar outros dados.');busy=true;notice='';render();try{if(demo){localStorage.setItem(demoKey,JSON.stringify(next));state=next;}else{if(!navigator.onLine)throw Error('Sem conexão. Reconecte para salvar na sua conta.');const owner=user.id,row=await saveState(owner,next,version);if(user?.id!==owner)return;state=row.payload;version=row.version;await rememberRoutine(owner,row).catch(()=>{});}notice=demo?'Salvo nesta demonstração.':'Alteração salva.';}catch(e){notice=e.message||'Não foi possível salvar. Tente novamente.';}finally{busy=false;render();}}
async function reload(){if(demo){state=JSON.parse(localStorage.getItem(demoKey)||'null')||initialState();return;}const owner=user.id;
 const offline=!navigator.onLine;
 const row=offline?await readRoutine(owner):await loadState(owner);
 const items=await pendingChecks(owner).catch(()=>[]);
 if(user?.id!==owner)return;
 state=row.payload;version=row.version;pending=items.length;snapshotOnly=offline;
 if(!offline)await rememberRoutine(owner,row).catch(()=>{});
 if(user?.id!==owner)return;
 try{state=replayOffline(state,items);}catch(error){notice=error.message;}}
async function signout(){if(!demo&&supabase){const owner=user.id,items=await pendingChecks(owner).catch(()=>null);if(!items&&pending)throw Error('Não foi possível verificar a fila local. Tente novamente.');if(items?.length&&!window.confirm('Há alterações pendentes. Descartar a fila e sair da conta?'))return;if(items?.length)await clearChecks(items);await forgetRoutine(owner).catch(()=>{});pending=0;assertResult(await supabase.auth.signOut());}resetChat();state=null;user=null;certificates={owner:null,rows:[]};pending=0;career={};snapshotOnly=false;certificateEdit=null;demo=false;verifiedRecovery=false;authMode='landing';notice='';proposal=null;render();}
app.addEventListener('click',async e=>{const target=e.target.closest('button');if(!target||busy)return;const action=target.dataset.action;try{
 if(target.dataset.routineDelete){
  const plan=state.routine;
  if(plan&&window.confirm('Retirar esta atividade das próximas recorrências? O histórico será preservado.'))await persist(saveRoutine(state,{...plan,effectiveFrom:accountDay(),activities:plan.activities.filter(item=>item.id!==target.dataset.routineDelete)}));
  return;
 }
 if(target.dataset.ai||target.dataset.chat){await chatAction(target.dataset.ai??'select',target.dataset.chat);return;}
 if(target.dataset.diaryEdit&&!demo){const item=state.diary.find(x=>x.id===target.dataset.diaryEdit),form=document.querySelector('#diary-form');for(const name of ['id','date','mood','energy','text'])form.elements[name].value=item[name];form.elements.aiConsent.checked=item.aiConsent;form.elements.text.focus();return;}
 if(target.dataset.diaryDelete&&!demo){if(window.confirm('Excluir definitivamente este registro do diário?'))await persist(deleteDiary(state,target.dataset.diaryDelete));return;}
 if(action==='activate-track'){await persist(activateTrack(state));return;}
 if(target.dataset.journey){const actions={pause:timerPause,resume:timerResume,finish:timerFinish};await changeFocus(actions[target.dataset.journey](state));return;}
 if(action==='ics'){download(calendarICS(state),'text/calendar','forja.ics');return;}
 if(action==='report'){
  message(reportText(latestFriday(accountDay())));
  return;
 }
 if(action==='csv'){download(csv(state),'text/csv',`forja-${accountDay()}.csv`);return;}
 if(target.dataset.tab){tab=target.dataset.tab;date=accountDay();notice='';render();window.scrollTo(0,0);if(tab==='Perfil'&&user&&!demo&&navigator.onLine&&!snapshotOnly){const owner=user.id;await Promise.all([refreshXp(owner),certificates.owner!==owner?certificateOperation(()=>{}):Promise.resolve()]);}return;}
 if(action==='sync-checks'){await syncChecks();return;}
 if(action==='discard-checks'){if(window.confirm('Descartar alterações locais e manter a versão da conta?'))await syncChecks(true);return;}
 if(target.dataset.careerEdit||action==='career-cancel'){career.editId=target.dataset.careerEdit??null;render();document.querySelector('#career-add input')?.focus();return;}
 if(action==='cert-refresh'){await certificateOperation(()=>{});return;}
 if(target.dataset.calendarDelete){if(window.confirm('Excluir este evento do calendário?'))await persist(removeCalendarEvent(state,target.dataset.calendarDelete));return;}
 if(target.dataset.certEdit||action==='cert-cancel'){certificateEdit=ownCertificates().find(row=>row.id===target.dataset.certEdit)?.id??null;render();document.querySelector('#certificate-form input')?.focus();return;}
 if(action==='cert-summary'&&user&&!demo){download(certificateSummary(ownCertificates()),'text/plain','forja-resumo-profissional.txt');return;}
 if(target.dataset.certDownload&&user&&!demo){const owner=user.id,row=ownCertificates().find(item=>item.id===target.dataset.certDownload);if(row?.file_extension){const blob=await downloadCertificate(supabase,row);if(user?.id===owner)download(blob,'application/octet-stream',`certificado.${row.file_extension}`);}return;}
 if(target.dataset.certDelete&&user&&!demo){const row=ownCertificates().find(item=>item.id===target.dataset.certDelete);if(row&&window.confirm('Excluir o certificado e seu anexo?'))await certificateOperation(()=>deleteCertificate(supabase,row),'Certificado excluído.');return;}
 if(target.dataset.filter){filter=target.dataset.filter;render();return;}
 if(['landing','login','signup','recover'].includes(action)){authMode=action;notice='';verifiedRecovery=false;render();}
 if(action==='demo'){demo=true;await reload();tab='Início';render();window.scrollTo(0,0);}
 if(action==='routine'){tab='Rotina';render();window.scrollTo(0,0);}
 if(action==='logout')await signout();
 if(action==='reload'){await reload();message('Dados atualizados.');}
 if(action==='return'){proposal={type:'return',...returnProposal(state)};render();}
 if(action==='cancel'){proposal=null;render();}
 if(action==='approve'){const next=proposal.type==='return'?finishVacation(state,proposal,document.querySelector('#return-strategy')?.value??'redistribute'):approveUnexpected(state,accountDay(),proposal.reason,proposal.strategy,proposal.timing);proposal=null;await persist(next);}
 if(action==='print'){const panel=document.querySelector('#mural-options');panel?.scrollIntoView();panel?.querySelector('input')?.focus({preventScroll:true});}
 if(action==='export'||action==='export-zip'){
  if(!demo&&(!navigator.onLine||pending||snapshotOnly))return message('Sincronize os dados antes de exportar.');
  const owner=user?.id;
  busy=true;
  try {
   const rows=owner&&!demo?await listCertificates(supabase,owner):[];
   if(user?.id!==owner)return;
   const content=backupJSON(state,rows);
   if(action==='export'){download(content,'application/json',`forja-${accountDay()}.json`);return;}
   const files=[{name:'forja.json',data:content}];
   let size=new TextEncoder().encode(content).length;
   for(const [index,row] of rows.entries())if(row.file_extension){
    if(user?.id!==owner)return;
    const data=await downloadCertificate(supabase,row);
    size+=data.size;
    if(size>32*1024*1024)throw Error('O backup excede 32 MB. Exporte JSON ou baixe anexos separadamente.');
    files.push({name:`certificados/anexo-${index+1}.${row.file_extension}`,data});
   }
   const zip=await makeBackupZip(files);
   if(user?.id===owner)download(zip,'application/zip',`forja-${accountDay()}.zip`);
  } finally {busy=false;render();}
 }
 if(action==='resend'){assertResult(await supabase.auth.resend({type:'signup',email:authEmail,options:{emailRedirectTo:redirectTo()}}));message('Se aplicável, um novo código foi enviado. Aguarde antes de solicitar outro.');}
 }catch(error){message(error.message||'Não foi possível concluir.');}});
app.addEventListener('change',async e=>{if(e.target.dataset.courseModule!==undefined){await persist(markCourseModule(state,Number(e.target.dataset.courseModule),e.target.checked));return;}if(e.target.dataset.careerGoal){await persist(completeCareerGoal(state,e.target.dataset.careerGoal,e.target.checked));return;}if(e.target.dataset.application){await persist(changeApplication(state,e.target.dataset.application,e.target.value));return;}if(e.target.dataset.task){const task=tasksFor(state,date).find(t=>t.id===e.target.dataset.task);if(task)await changeCheck(task);}if(e.target.id==='routine-date'){date=e.target.value||accountDay();if(date>accountDay())date=accountDay();render();}if(e.target.id==='reduce-motion')await persist({...state,reducedMotion:e.target.checked});});
app.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;const f=new FormData(e.target);
 if(e.target.id==='calendar-form'){
  const view=f.get('view'), selected=f.get('date');
  if(!Object.hasOwn(calendarViews,view)||!validCalendarDate(selected))return message('Período inválido.');
  calendarView=view;
  calendarDate=selected;
  render();
  document.querySelector('#calendar-form button')?.focus();
  return;
 }
 try {
 if(e.target.id==='routine-import'){
  if(!user||demo||snapshotOnly||!navigator.onLine)throw Error('Entre na sua conta autenticada para importar o modelo privado.');
  const file=f.get('routine'),current=state,owner=user.id;
  if(!file?.size||file.size>65536)throw Error('Selecione um JSON de rotina de até 64 KB.');
  const input=await file.text();
  if(state!==current||user?.id!==owner||busy)return message('A conta ou os dados mudaram. Revise o arquivo antes de importar.');
  const imported=prepareRoutineImport(current,input,accountDay());
  const next=imported.useCisco&&!imported.state.journey?.track?activateTrack(imported.state,accountDay()):imported.state;
  if(next===current)return message('Este modelo já está aplicado.');
  if(window.confirm(`Aplicar ${next.routine.activities.length} atividades recorrentes ao perfil conectado? O histórico será preservado.`)){filter='todos';await persist(next);}
  return;
 }
 if(e.target.hasAttribute('data-routine-activity')){await persist(applyRoutineActivity(state,f,accountDay()));return;}
 if(e.target.id==='routine-settings'){await persist(applyRoutineSettings(state,f,accountDay()));return;}
 if(e.target.dataset.routineMinutes){const task=tasksFor(state,date).find(item=>item.id===e.target.dataset.routineMinutes);if(task)await persist(recordActualMinutes(state,task,date,Number(f.get('minutes'))));return;}
 if(e.target.id==='career-goal'){await persist(addCareerGoal(state,f.get('title'),f.get('deadline')));return;}
 if(e.target.id==='reminders-form'){
  const reminders=reminderSettings(f), current=state;
  if(reminders.categories.length&&'Notification' in window&&Notification.permission==='default')await Notification.requestPermission();
  if(state!==current||busy)return;
  await persist({...state,reminders});
  if(reminders.categories.length&&(!('Notification' in window)||Notification.permission!=='granted'))message('Este dispositivo não autorizou avisos.');
  return;
 }
 if(e.target.id==='history-import'){
  const file=f.get('backup');
  if(!file?.size||file.size>4*1024*1024)throw Error('Selecione um arquivo JSON de até 4 MB.');
  const current=state,raw=await file.text();
  if(state!==current||busy)return message('Os dados mudaram. Tente importar novamente.');
  const result=mergeHistory(current,raw);
  if(!result.added)return message('Nenhuma marcação ou sessão nova para importar.');
  if(window.confirm(`Importar ${result.added} registros históricos novos? Os registros existentes serão preservados.`))await persist(result.state);
  return;
 }
 if(e.target.id==='vacation-start'){await persist(startVacation(state,f.getAll('pause')));return;}
 if(e.target.id==='certificate-form'){
  const id=certificateEdit;
  await certificateOperation(async owner=>{if(id){await updateCertificate(supabase,owner,id,f);certificateEdit=null;}else await addCertificate(supabase,owner,f);},id?'Dados do certificado atualizados.':'Certificado cadastrado.');
  return;
 }
 if(e.target.id==='mural-form'){
  muralOptions=printOptions(Object.fromEntries(f));
  render();
  const rules=document.createElement('style');
  rules.textContent=`@page { size: ${muralOptions.paper} landscape; margin: 12mm; }`;
  document.head.append(rules);
  try {window.print();} finally {rules.remove();}
  return;
 }
 if(e.target.hasAttribute('data-calendar-event')){const id=e.target.dataset.calendarEvent, fields=Object.fromEntries(f);const next=id?editCalendarEvent(state,id,fields):addCalendarEvent(state,fields);calendarDate=fields.date;await persist(next);return;}
 if(e.target.id==='calendar-zone-form'){const next=setCalendarZone(state,f.get('zone'));calendarDate=null;await persist(next);return;}
 if(e.target.id==='diary-form'){if(demo)throw Error('Entre em uma conta para usar o diário.');await persist(saveDiary(state,{id:f.get('id')||undefined,date:f.get('date'),mood:Number(f.get('mood')),energy:Number(f.get('energy')),text:f.get('text'),aiConsent:f.get('aiConsent')==='on'}));return;}
 if(e.target.id==='focus-start'){await changeFocus(timerStart(state,Number(f.get('minutes'))));return;}
 if(e.target.id==='course-plan'){await persist(editCoursePlan(state,f.get('deadline'),f.get('modules')));return;}
 if(e.target.id==='course-note'){await persist(courseNote(state,String(f.get('note'))));return;}
 if(e.target.id==='course-complete'){await persist(completeCourse(state,activeCourse(state).id));return;}
 if(e.target.id==='career-filter'){career={...career,query:f.get('query'),status:f.get('status')};render();document.querySelector('#career-filter button')?.focus();return;}
 if(e.target.id==='career-add'){
  const data=Object.fromEntries(f),next=career.editId?editApplication(state,career.editId,data):addApplication(state,data);
  await persist(next);
  if(state===next||(!demo&&notice==='Alteração salva.')){career.editId=null;render();}
  return;
 }
 }catch(error){message(error.message);return;}

 if(e.target.id==='profile-form'){if(state.journey?.track)return message('A trilha Cisco está ativa. Conclua os cursos na Central de estudos.');const next=structuredClone(state),list=f.get('lessons').split('\n').map(x=>x.trim()).filter(Boolean);if(!list.length||list.length>100)return message('Informe de 1 a 100 conteúdos.');const changed=next.goal.title!==f.get('title')||JSON.stringify(next.goal.lessons)!==JSON.stringify(list);next.name=f.get('name').trim();next.goal={id:changed?crypto.randomUUID():next.goal.id,title:f.get('title').trim(),deadline:f.get('deadline'),lessons:list};await persist(next);return;}
 if(e.target.id==='unexpected-form'){proposal={type:'unexpected',reason:f.get('reason'),strategy:f.get('strategy'),timing:{time:f.get('time'),minutes:Number(f.get('minutes'))}};render();return;}
 if(e.target.id==='assistant-form'){await sendChat(f);return;}
 if(e.target.id!=='auth-form'||!supabase)return;
 const mode=authMode;authEmail=String(f.get('email')||authEmail).trim();busy=true;notice='';render();
 try{
  if(['signup','reset'].includes(mode)&&f.get('password')!==f.get('confirmPassword'))throw Error('As senhas precisam ser iguais.');
  if(mode==='signup'){assertResult(await supabase.auth.signUp({email:authEmail,password:f.get('password'),options:{emailRedirectTo:redirectTo()}}));authMode='confirm';notice='Se o cadastro puder ser realizado, você receberá um código por e-mail.';}
  if(mode==='login'){const data=assertResult(await supabase.auth.signInWithPassword({email:authEmail,password:f.get('password')}));user=data.user;await reload();tab='Início';}
  if(mode==='recover'){await recovery.send(authEmail,redirectTo());authMode='otp';notice='Se este e-mail estiver cadastrado, você receberá um código.';}
  if(mode==='otp'){if(authEmail!==recovery.email)throw Error('Use o e-mail informado ao solicitar o código.');await recovery.verify(f.get('token'));verifiedRecovery=true;authMode='reset';}
  if(mode==='confirm'){const data=assertResult(await supabase.auth.verifyOtp({email:authEmail,token:f.get('token'),type:'email'}));if(!data.session)throw Error('Não foi possível validar a sessão. Solicite um novo código.');user=data.user;await reload();tab='Início';}
  if(mode==='reset'){if(!verifiedRecovery)throw Error('Valide um novo código antes de trocar a senha.');await recovery.reset(f.get('password'));verifiedRecovery=false;authMode='login';notice='Senha atualizada. Entre novamente.';}
 }catch(error){notice=error.code==='invalid_credentials'?'E-mail ou senha incorretos.':error.code==='otp_expired'?'Código inválido ou expirado. Solicite outro.':error.message||'Não foi possível concluir. Tente novamente.';}finally{busy=false;render();}
});
document.addEventListener('keydown',e=>{if(!proposal)return;if(e.key==='Escape'){proposal=null;render();}if(e.key==='Tab'){const focusable=[...document.querySelectorAll('.modal button,.modal select')];const first=focusable[0],last=focusable.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
window.addEventListener('offline',()=>message('Sem conexão. Marcações do checklist ficam pendentes neste dispositivo.'));
window.addEventListener('online',()=>{if(user&&!demo)void syncChecks();else message('Conexão restabelecida.');});
authMode='landing';render();
if(supabase){supabase.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'&&user&&session?.user.id!==user.id&&!demo){resetChat();state=null;user=null;certificates={owner:null,rows:[]};pending=0;career={};snapshotOnly=false;certificateEdit=null;notice='A conta mudou em outra aba. Entre novamente ou recarregue.';authMode='login';render();}if(event==='SIGNED_OUT'&&!demo){resetChat();state=null;user=null;certificates={owner:null,rows:[]};pending=0;career={};snapshotOnly=false;certificateEdit=null;verifiedRecovery=false;authMode='login';render();}});supabase.auth.getSession().then(async({data,error})=>{if(error)throw error;if(data.session&&!demo){user=data.session.user;await reload();render();}}).catch(e=>message(e.message));}
if('serviceWorker' in navigator&&import.meta.env.PROD)navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`,{scope:import.meta.env.BASE_URL}).catch(()=>message('Não foi possível ativar o modo instalável neste navegador.'));

function download(content,type,name){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
const sentReminders=new Set();
setInterval(async()=>{
 if(!state||!('Notification' in window)||Notification.permission!=='granted')return;
 const owner=demo?'demo':user?.id;
 if(!owner)return;
 for(const due of dueReminders(state,new Date())){
  const tag=`${owner}:${due.id}`;
  if(sentReminders.has(tag))continue;
  if(sentReminders.size>=128)sentReminders.clear();
  sentReminders.add(tag);
  try {
   const registration=await navigator.serviceWorker?.getRegistration();
   if((demo?'demo':user?.id)!==owner)return;
   if(registration)await registration.showNotification(due.title,{tag});
   else new Notification(due.title,{tag});
  } catch { /* The browser may block notifications despite stored preferences. */ }
 }
},15000);
setInterval(()=>{const el=document.querySelector('#focus-clock'),t=state&&journey(state).timer;if(el&&t){const seconds=Math.ceil((t.targetMs-elapsed(t))/1000);el.textContent=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')} restantes`;}},1000);
