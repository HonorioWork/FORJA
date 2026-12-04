export const dayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
export const dateOf = s => new Date(`${s}T12:00:00`);
export const addDays = (s, n) => { const d=dateOf(s); d.setDate(d.getDate()+n); return dayKey(d); };
export const weekdays = (from,to) => { let n=0; for(let d=from; d<=to; d=addDays(d,1)) if(![0,6].includes(dateOf(d).getDay())) n++; return n; };
export const lessons = ['Variáveis e tipos','Operadores e condições','Funções','Arrays','Objetos','Laços e iteração','DOM e eventos','Formulários','Promises','Fetch e APIs','Módulos','Projeto final'];
export function initialState(today=dayKey()) { return { schema:1, name:'', goal:{id:crypto.randomUUID(),title:'JavaScript',deadline:addDays(today,28),lessons:[...lessons]}, checks:{}, vacation:null, returnDate:null, events:[], reducedMotion:false }; }
export function completedLessons(s) { return new Set(Object.values(s.checks).filter(x=>x.done && x.goalId===s.goal.id && x.lesson!==undefined).map(x=>x.lesson)); }
export function tasksFor(s, date=dayKey()) {
  const base=[{id:'sleep',group:'saude',time:'00h–08h',title:'Uma noite de descanso',detail:'Meta de sono: 8 horas'},{id:'food',group:'saude',time:'Ao longo do dia',title:'Cuidar da alimentação',detail:'Reservar tempo para refeições e água'}];
  if (s.vacation && date>=s.vacation.start) return base;
  const weekday=dateOf(date).getDay(); if([0,6].includes(weekday)) return base;
  const gentle=s.returnDate && date>=s.returnDate && weekdays(s.returnDate,date)<=3;
  if([1,3,5].includes(weekday)) base.push({id:'pushups',group:'saude',time:'Movimento',title:`Flexões · ${gentle?'1':'2'} × 5`,detail:gentle?'Retorno gradual':'No seu ritmo'},{id:'abs',group:'saude',time:'Movimento',title:`Abdominais · ${gentle?'1':'2'} × 10`,detail:'Sem compensar treinos anteriores'});
  const done=completedLessons(s);
  if(s.journey?.track){if(!s.events.some(e=>e.date===date&&e.type==='Imprevisto aprovado'))base.push({id:'cisco-study',group:'estudos',time:'10h–11h',title:'Meta diária de estudo',detail:s.goal.title});return base;}
  const existing=Object.values(s.checks).filter(x=>x.date===date && x.goalId===s.goal.id && x.lesson!==undefined);
  for(const item of existing) base.push(item);
  const paused=s.events.some(e=>e.date===date && e.type==='Imprevisto aprovado');
  const count=Math.max(1,Math.ceil((s.goal.lessons.length-done.size+existing.filter(x=>x.done).length)/Math.max(1,weekdays(date,s.goal.deadline))));
  const lesson=s.goal.lessons.findIndex((_,i)=>!done.has(i));
  if(!paused && lesson>=0 && !existing.some(x=>x.lesson===lesson) && existing.length<(gentle?1:count)) base.push({id:`study:${s.goal.id}:${lesson}`,group:'estudos',time:gentle?'15 min':'30 min',title:s.goal.lessons[lesson],detail:s.goal.title,goalId:s.goal.id,lesson});
  return base;
}
export function toggleTask(s, task, date=dayKey()) {
  const next=structuredClone(s), key=`${date}:${task.id}`;
  next.checks[key]={...task,date,done:!s.checks[key]?.done}; return next;
}
export function returnProposal(s, date=dayKey()) {
  const missed=weekdays(s.vacation.start,addDays(date,-1));
  return {date,missed,deadline:addDays(s.goal.deadline,missed+3)};
}
export function finishVacation(s,proposal,strategy) {
  const next=structuredClone(s); next.vacation=null; next.returnDate=proposal.date;
  if(strategy==='extend') next.goal.deadline=proposal.deadline;
  next.events.push({date:proposal.date,type:'Retorno de férias',detail:strategy==='extend'?`Prazo estendido até ${proposal.deadline}.`:'Conteúdos redistribuídos no prazo atual.'}); return next;
}
export function studyPlan(s, date=dayKey()) {
  const remaining=s.goal.lessons.length-completedLessons(s).size;
  const days=weekdays(date,s.goal.deadline);
  return {remaining,days,perDay:days?Math.ceil(remaining/days):remaining,overdue:s.goal.deadline<date};
}
export function approveUnexpected(s, date, reason, strategy) {
  const next=structuredClone(s);
  if(strategy==='extend') next.goal.deadline=addDays(next.goal.deadline,1);
  next.events.push({date,type:'Imprevisto aprovado',detail:`${reason}. ${strategy==='extend'?'Prazo de estudo +1 dia':'Redistribuir conteúdos no prazo atual'}. Sono e treino não acumulam.`});
  return next;
}
export const motivations=['Pequenos passos também constroem grandes mudanças.','Consistência é voltar, sem se punir por ter parado.','Um objetivo. Um próximo passo. Hoje é suficiente.','Descansar faz parte de continuar.'];
export const motivation = (date=dayKey()) => motivations[Math.floor(dateOf(date).getTime()/86400000)%motivations.length];
