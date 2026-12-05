import {addDays,dayKey,tasksFor,vacationPause} from './domain.js';
import {activeCourse,journey} from './journey.js';
import {routineFor,routineGroups,saveRoutine,validateActivity,validRoutineDate} from './routine-plan.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const weekdays=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const kinds={task:'Atividade',wake:'Despertar',sleep:'Sono',exercise:'Exercício',study:'Estudo',recovery:'Recuperação do treino',rest:'Descanso',medication:'Lembrete de medicação'};
const options=(values,selected)=>Object.entries(values).map(([id,label])=>`<option value="${id}" ${id===selected?'selected':''}>${esc(label)}</option>`).join('');
const number=(name,label,value,min,max)=>`<label>${label}<input name="${name}" type="number" required min="${min}" max="${max}" value="${esc(value)}"></label>`;

function emptyPlan(date){return {schema:1,effectiveFrom:date,activities:[],goals:{study:0,work:0,exercise:0,sleep:480},sleep:{preferred:'00:00',latest:'00:30',bedtime:'00:00'}};}

export function prepareRoutineImport(state,source,date){
 let input;
 try{input=JSON.parse(source);}catch{throw Error('Arquivo JSON inválido.');}
 if(input?.format!=='forja-routine-v1'||!input.routine||('useCisco' in input&&typeof input.useCisco!=='boolean'))throw Error('Arquivo de rotina FORJA incompatível.');
 const timeZone=input.timeZone??state.timeZone??'America/Sao_Paulo';
 if(typeof timeZone!=='string'||timeZone.length>80)throw Error('Fuso inválido.');
 try{dayKey(new Date(),timeZone);}catch{throw Error('Fuso inválido.');}
 const current=saveRoutine(state,{...input.routine,effectiveFrom:state.routine?.effectiveFrom??date});
 const next=current===state?state:saveRoutine(state,{...input.routine,effectiveFrom:date});
 return {state:next.timeZone===timeZone?next:{...next,timeZone},useCisco:input.useCisco===true};
}

export function applyRoutineActivity(state,form,date){
 const plan=state.routine??emptyPlan(date);
 const existing=String(form.get('id')??'');
 if(existing&&!plan.activities.some(item=>item.id===existing))throw Error('Atividade não encontrada.');
 const item=validateActivity({id:existing||`r-${crypto.randomUUID()}`,title:form.get('title'),start:form.get('start'),end:form.get('end')||null,kind:form.get('kind'),days:form.getAll('days').map(Number),group:form.get('group'),series:Number(form.get('series')),reps:Number(form.get('reps')),restMin:Number(form.get('restMin')),restMax:Number(form.get('restMax'))});
 return saveRoutine(state,{...plan,effectiveFrom:date,activities:existing?plan.activities.map(value=>value.id===existing?item:value):[...plan.activities,item]});
}

export function applyRoutineSettings(state,form,date){
 const plan=state.routine??emptyPlan(date);
 const timeZone=String(form.get('zone')??'').trim();
 if(!timeZone||timeZone.length>80)throw Error('Informe um fuso horário válido.');
 try{dayKey(new Date(),timeZone);}catch{throw Error('Informe um fuso horário válido.');}
 const next=saveRoutine(state,{...plan,effectiveFrom:date,goals:{study:Number(form.get('study')),work:Number(form.get('work')),exercise:Number(form.get('exercise')),sleep:Number(form.get('sleep'))},sleep:{preferred:form.get('preferred'),latest:form.get('latest'),bedtime:form.get('bedtime')}});
 return {...next,timeZone};
}

export function routineEditor(state,date,allowImport){
 const plan=state.routine??emptyPlan(date);
 const activityForm=item=>`<form data-routine-activity><input type="hidden" name="id" value="${esc(item?.id)}"><label>Atividade<input required maxlength="100" name="title" value="${esc(item?.title)}"></label><label>Categoria<select name="group">${options(routineGroups,item?.group??'rotina')}</select></label><label>Tipo<select name="kind">${options(kinds,item?.kind??'task')}</select></label><label>Início<input required name="start" type="time" value="${esc(item?.start)}"></label><label>Fim opcional<input name="end" type="time" value="${esc(item?.end)}"></label><fieldset><legend>Repetir nos dias</legend>${weekdays.map((label,i)=>`<label class="inline"><input type="checkbox" name="days" value="${i}" ${(item?.days??[1,2,3,4,5]).includes(i)?'checked':''}>${label}</label>`).join('')}</fieldset><details><summary>Séries, repetições e intervalo (exercícios)</summary>${number('series','Séries',item?.series??2,1,10)}${number('reps','Repetições',item?.reps??5,1,100)}${number('restMin','Intervalo mínimo em segundos',item?.restMin??60,30,300)}${number('restMax','Intervalo máximo em segundos',item?.restMax??90,30,300)}</details><button class="secondary">Salvar atividade</button>${item?` <button type="button" class="quiet" data-routine-delete="${esc(item.id)}">Retirar da rotina</button>`:''}</form>`;
 return `<section class="panel"><h2>Minha agenda recorrente</h2><p>Altere apenas a sua agenda. As marcações e os tempos já registrados ficam no histórico.</p>
 ${allowImport?'<details><summary>Importar modelo privado</summary><form id="routine-import"><label>Arquivo de rotina (.json)<input type="file" name="routine" accept=".json,application/json" required></label><button class="secondary">Revisar importação</button></form></details>':''}
 <details><summary>Adicionar atividade</summary>${activityForm()}</details>
 ${plan.activities.map(item=>`<details><summary>${esc(item.start)} · ${esc(item.title)}</summary>${activityForm(item)}</details>`).join('')}
 <details><summary>Metas, sono e fuso</summary><form id="routine-settings"><label>Fuso horário<input name="zone" required maxlength="80" value="${esc(state.timeZone??'America/Sao_Paulo')}"></label>${number('study','Minutos de estudo por semana',plan.goals.study,0,10080)}${number('work','Minutos de trabalho e projetos por semana',plan.goals.work,0,10080)}${number('exercise','Dias de exercício por semana',plan.goals.exercise,0,7)}${number('sleep','Meta de minutos de sono por noite',plan.goals.sleep,0,720)}<label>Hora preferencial<input name="preferred" type="time" required value="${esc(plan.sleep.preferred)}"></label><label>Limite desejado<input name="latest" type="time" required value="${esc(plan.sleep.latest)}"></label><label>Hora escolhida para dormir<input name="bedtime" type="time" required value="${esc(plan.sleep.bedtime)}"></label><button class="secondary">Salvar metas e horários</button></form></details>
 <p class="subtle">Lembretes de medicação seguem os horários que você cadastrou. Use a orientação da sua prescrição e mantenha um lembrete independente para horários essenciais.</p></section>`;
}

export function routineMetrics(state,date,friday=false){
 const plan=routineFor(state,date);
 if(!plan)return null;
 const weekday=new Date(`${date}T00:00:00Z`).getUTCDay();
 const start=friday?addDays(date,-6):addDays(date,-((weekday+6)%7));
 const end=friday?date:addDays(start,6);
 const checks=Object.values(state.checks).filter(item=>item.date>=start&&item.date<=date&&item.done);
 const sum=rows=>rows.reduce((total,item)=>total+(Number.isInteger(item.actualMinutes)&&item.actualMinutes>=1&&item.actualMinutes<=1440?item.actualMinutes:0),0);
 const work=sum(checks.filter(item=>['carreira','produtividade'].includes(item.group)));
 const sleepRecords=checks.filter(item=>item.kind==='sleep'&&item.actualMinutes>0);
 const study=Math.round(journey(state).sessions.filter(item=>item.date>=start&&item.date<=date).reduce((total,item)=>total+item.milliseconds,0)/60000);
 let workouts=0,pausedStudy=0,availableWorkout=0,plannedWork=0,availableWork=0;
 for(let d=start;d<=end;d=addDays(d,1)){
  const day=new Date(`${d}T00:00:00Z`).getUTCDay();
  const pause=vacationPause(state,d);
  const scheduledWork=(routineFor(state,d)??plan).activities.some(item=>['produtividade','carreira'].includes(item.group)&&item.days.includes(day));
  if(scheduledWork){plannedWork++;if(!pause.length)availableWork++;}
  if(plan.activities.some(item=>item.kind==='study'&&item.days.includes(day))&&(pause.includes('study')||state.events.some(x=>x.date===d&&x.type==='Imprevisto aprovado')))pausedStudy++;
  const exercises=tasksFor(state,d).filter(item=>item.kind==='exercise');
  if(exercises.length){availableWorkout++;if(d<=date&&exercises.every(item=>state.checks[`${d}:${item.id}`]?.done))workouts++;}
 }
 const studyDays=new Set(plan.activities.filter(item=>item.kind==='study').flatMap(item=>item.days)).size;
 const studyGoal=studyDays?Math.round(plan.goals.study*Math.max(0,studyDays-pausedStudy)/studyDays):plan.goals.study;
 return {study,work,workouts,sleep:sleepRecords.length?Math.round(sum(sleepRecords)/sleepRecords.length):null,studyGoal,workGoal:plannedWork?Math.round(plan.goals.work*availableWork/plannedWork):plan.goals.work,workoutGoal:Math.min(plan.goals.exercise,availableWorkout),sleepGoal:plan.goals.sleep};
}

function duration(minutes){return `${Math.floor(minutes/60)} h${minutes%60?` ${minutes%60} min`:''}`;}

export function routineSummary(state,date){
 const m=routineMetrics(state,date);
 if(!m)return '';
 return `<section class="panel"><h2>Metas da semana</h2><ul><li>Estudo: ${duration(m.study)} de ${duration(m.studyGoal)}</li><li>Trabalho e projetos: ${duration(m.work)} de ${duration(m.workGoal)}</li><li>Exercício: ${m.workouts} de ${m.workoutGoal} dias</li><li>Sono: ${m.sleep===null?'sem registro':duration(m.sleep)} · meta ${duration(m.sleepGoal)} por noite</li></ul><p class="subtle">Estudo usa sessões registradas. Trabalho e sono usam os minutos informados. As metas são ajustadas quando há férias ou pausas justificadas.</p></section>`;
}

export function nextRoutineTasks(state,date,time){
 if(!routineFor(state,date))return [];
 return tasksFor(state,date).filter(item=>item.kind!=='medication'&&item.start>=time&&!state.checks[`${date}:${item.id}`]?.done).slice(0,5);
}

export function projectedCourseEnd(state,date){
 const course=state.journey?.track?activeCourse(state):null;
 if(!course||!validRoutineDate(date)||!routineFor(state,date)?.activities.some(item=>item.kind==='study'&&item.end)||state.vacation?.paused?.includes('study')||state.vacation&&!state.vacation.paused)return null;
 let remaining=course.hours*60-journey(state).sessions.filter(item=>item.courseId===course.id).reduce((total,item)=>total+item.milliseconds/60000,0);
 if(remaining<=0)return date;
 for(let i=0;i<2200;i++){
  const d=addDays(date,i);
  for(const task of tasksFor(state,d).filter(item=>item.kind==='study')){
   if(!task.time.includes('–'))continue;
   const [start,end]=task.time.split('–').map(time=>{const [h,m]=time.split(':').map(Number);return h*60+m;});
   remaining-=end-start;
   if(remaining<=0)return d;
  }
 }
 return null;
}
