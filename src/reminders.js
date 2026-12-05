import {dateOf,tasksFor,vacationPause} from './domain.js';
import {defaultZone,zonedDay} from './calendar.js';
import {routineFor} from './routine-plan.js';

const options={task:'Tarefas',study:'Estudos',meal:'Refeições',workout:'Treinos',sleep:'Sono',medication:'Lembrete pessoal',event:'Compromissos',career:'Carreira',report:'Relatórios'};
const clock=/^([01]\d|2[0-3]):[0-5]\d$/;
export function reminderSettings(form) {
 const start=form.get('start'),end=form.get('end');
 if(!clock.test(start)||!clock.test(end))throw Error('Informe os horários de silêncio.');
 return {start,end,categories:form.getAll('category').filter(key=>Object.hasOwn(options,key))};
}

export function dueReminders(state,instant) {
 const config=state.reminders;
 if(!config?.categories?.length)return [];
 const timeZone=state.timeZone??defaultZone;
 const date=zonedDay(instant,timeZone);
 const time=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone}).format(instant);
 const {start,end}=config;
 if(start!==end&&(start<end?time>=start&&time<end:time>=start||time<end))return [];
 const weekday=dateOf(date).getDay();
 const pause=vacationPause(state,date);
 const notices=[];
 const add=(key,scheduled,tag=key)=>{const id=`${date}:${tag}`;if(time===scheduled&&config.categories.includes(key)&&!notices.some(item=>item.id===id))notices.push({id,title:`FORJA · ${options[key]}`});};
 if(routineFor(state,date)){
  for(const task of tasksFor(state,date)){
   if(state.checks[`${date}:${task.id}`]?.done||task.kind==='recovery')continue;
   const key=({study:'study',exercise:'workout',sleep:'sleep',medication:'medication'})[task.kind]??({alimentacao:'meal',carreira:'career'})[task.group]??'task';
   add(key,task.start,task.kind==='exercise'?`workout-${task.start}`:task.id);
  }
 }else if(weekday>=1&&weekday<=5){
  add('task','08:05');
  if(!pause.includes('study'))add('study','10:00');
  if(!pause.includes('workout')&&[1,3,5].includes(weekday))add('workout','09:00');
 }
 if(!routineFor(state,date)){add('meal','12:30','meal-lunch');add('meal','19:30','meal-dinner');add('sleep','23:30');}
 if(weekday===5)add('report','17:00');
 for(const event of state.calendarEvents??[])if(event.date===date&&event.kind!=='Feriado')add('event',event.time,`event-${event.id}`);
 if(state.journey?.applications?.some(job=>job.date===date&&job.nextStep&&job.status!=='encerrada')||state.careerGoals?.some(goal=>!goal.done&&goal.deadline===date))add('career','16:00');
 return notices;
}

export function reminderPanel(settings) {
 const {start='23:45',end='07:30',categories=[]}=settings??{};
 return `<section class="panel"><h2>Lembretes</h2><p>Os avisos locais funcionam enquanto o FORJA estiver aberto. A entrega em segundo plano depende de Web Push.</p><form id="reminders-form"><label>Início do silêncio<input name="start" type="time" required value="${clock.test(start)?start:'23:45'}"></label><label>Fim do silêncio<input name="end" type="time" required value="${clock.test(end)?end:'07:30'}"></label>${Object.entries(options).map(([key,label])=>`<label class="inline"><input name="category" type="checkbox" value="${key}" ${categories.includes(key)?'checked':''}> ${label}</label>`).join('')}<button class="secondary">Salvar lembretes</button></form></section>`;
}
