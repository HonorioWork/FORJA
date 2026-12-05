export const routineGroups={saude:'Saúde',rotina:'Rotina',alimentacao:'Alimentação',higiene:'Higiene',estudos:'Estudos',produtividade:'Produtividade',carreira:'Carreira',lazer:'Lazer',sono:'Sono',medicacao:'Medicação'};
const clock=/^([01]\d|2[0-3]):[0-5]\d$/;
const idPattern=/^[a-z][a-z0-9-]{0,63}$/;
const kinds=['task','wake','sleep','exercise','study','recovery','rest','medication'];
const numberIn=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const minute=time=>Number(time.slice(0,2))*60+Number(time.slice(3));
const hhmm=value=>`${String(Math.floor(value%1440/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
const protectedKinds={'cisco-study':'study',sleep:'sleep',pushups:'exercise',abs:'exercise'};

export function validRoutineDate(value){
 if(typeof value!=='string'||!/^20\d\d-\d\d-\d\d$/.test(value))return false;
 const date=new Date(`${value}T00:00:00Z`);
 return Number.isFinite(+date)&&date.toISOString().slice(0,10)===value;
}

export function validateActivity(value){
 const {id,title,start,end,days,group,kind='task',series,reps,restMin,restMax}=value??{};
 if(typeof id!=='string'||!idPattern.test(id)||typeof title!=='string'||!title.trim()||title.length>100||!clock.test(start)||!(end===null||clock.test(end)&&end>start)||!Array.isArray(days)||!days.length||!days.every(day=>numberIn(day,0,6))||!Object.hasOwn(routineGroups,group)||!kinds.includes(kind))throw Error('Revise título, horários, categoria e dias da atividade.');
 if(Object.hasOwn(protectedKinds,id)&&protectedKinds[id]!==kind)throw Error('Tipo incompatível com a atividade existente.');
 if(kind==='exercise'&&(!numberIn(series,1,10)||!numberIn(reps,1,100)||!numberIn(restMin,30,300)||!numberIn(restMax,restMin,300)))throw Error('Revise séries, repetições e intervalo em segundos.');
 return {id,title:title.trim(),start,end,days:[...new Set(days)].sort(),group,kind,...(kind==='exercise'?{series,reps,restMin,restMax}:{})};
}

export function validateRoutine(value){
 if(value?.schema!==1||!validRoutineDate(value.effectiveFrom)||!Array.isArray(value.activities)||value.activities.length>64)throw Error('Formato de rotina inválido.');
 const activities=value.activities.map(validateActivity);
 if(new Set(activities.map(item=>item.id)).size!==activities.length)throw Error('Há atividades repetidas na rotina.');
 const {study,work,exercise,sleep}=value.goals??{};
 if(!numberIn(study,0,10080)||!numberIn(work,0,10080)||!numberIn(exercise,0,7)||!numberIn(sleep,0,720))throw Error('Revise as metas semanais e os minutos de sono por noite.');
 const {preferred,latest,bedtime}=value.sleep??{};
 if(!clock.test(preferred)||!clock.test(latest)||!clock.test(bedtime)||latest<preferred||bedtime<preferred||bedtime>latest)throw Error('Revise a faixa de horário para dormir.');
 return {schema:1,effectiveFrom:value.effectiveFrom,activities,goals:{study,work,exercise,sleep},sleep:{preferred,latest,bedtime}};
}

export function routineFor(state,date){
 if(state.routine?.effectiveFrom<=date)return state.routine;
 return state.routineHistory?.findLast(plan=>plan.effectiveFrom<=date)??null;
}

export function saveRoutine(state,plan){
 const next=validateRoutine(plan);
 if(JSON.stringify(next)===JSON.stringify(state.routine))return state;
 const history=[...(state.routineHistory??[])];
 if(state.routine&&state.routine.effectiveFrom!==next.effectiveFrom)history.push(state.routine);
 return {...state,routine:next,routineHistory:history.sort((a,b)=>a.effectiveFrom.localeCompare(b.effectiveFrom)).slice(-16)};
}

export function personalTasks(plan,date,paused,gentle=[],incidents=[]){
 const day=new Date(`${date}T00:00:00Z`).getUTCDay();
 const earlyWake=minute(plan.sleep.preferred)+480;
 const wake=minute(plan.sleep.bedtime)+480;
 return plan.activities.filter(item=>item.days.includes(day)&&!(item.kind==='study'&&(paused.includes('study')||incidents.includes('study')))&&!(['exercise','recovery'].includes(item.kind)&&paused.includes('workout')))
 .map(item=>{
  let start=minute(item.start),end=item.end?minute(item.end):null;
  let title=item.title,detail=routineGroups[item.group];
  if(item.kind==='wake'){detail+=` · janela planejada ${item.start}${item.end?'–'+item.end:''}; despertar ajustado para 8 h`;start=Math.max(start,wake);end=null;}
  else if(item.kind==='sleep'){start=minute(plan.sleep.bedtime);detail+=` · preferência ${plan.sleep.preferred}, até ${plan.sleep.latest}; despertar às ${hhmm(wake)}`;}
  else if(item.start>plan.sleep.preferred&&start>earlyWake&&start<600){const shift=wake-earlyWake;start+=shift;if(end!==null)end+=shift;}
  if(item.kind==='study'&&gentle.includes('study')){end=start+15;detail+=' · retorno gradual';}
  if(item.kind==='exercise'){const series=gentle.includes('workout')?1:item.series;title+=` · ${series} × ${item.reps}`;detail+=` · ${item.restMin}–${item.restMax} s entre séries`;}
  const time=end===null?hhmm(start):`${hhmm(start)}–${hhmm(end)}`;
  const work=['produtividade','carreira'].includes(item.group);
  const optional=item.kind==='rest'||item.kind==='recovery'||item.group==='lazer'||work&&paused.length>0;
  return {id:item.id,title,detail,group:item.group,kind:item.kind,time,start:hhmm(start),actualEnabled:item.kind==='sleep'||work,optional,activity:true};
 }).sort((a,b)=>(a.kind==='sleep'?1440:minute(a.start))-(b.kind==='sleep'?1440:minute(b.start)));
}

export function recordActualMinutes(state,task,date,value){
 if(!task.actualEnabled||!numberIn(value,1,1440)||!validRoutineDate(date))throw Error('Informe de 1 a 1.440 minutos para esta atividade.');
 const key=`${date}:${task.id}`;
 return {...state,checks:{...state.checks,[key]:{...task,date,done:true,actualMinutes:value}}};
}
