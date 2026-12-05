import {tasksFor} from './domain.js';
import {validateRoutine} from './routine-plan.js';
import {activeCourse,journey} from './journey.js';

const dbName='forja-checklist-v1';

async function transaction(mode, action, storeName='operations') {
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open(dbName,2);
    request.onupgradeneeded=event=>{
      if(event.oldVersion<1){
        const store=request.result.createObjectStore('operations',{keyPath:'id'});
        store.createIndex('owner','owner');
      }
      if(event.oldVersion<2)request.result.createObjectStore('routine',{keyPath:'owner'});
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(Error('Feche outras abas do FORJA para atualizar a fila offline.'));
  });
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(storeName,mode);
      tx.oncomplete=()=>resolve(value?.result);
      tx.onabort=()=>reject(tx.error??Error('Não foi possível acessar a fila offline.'));
      let value;
      try {value=action(tx.objectStore(storeName));}
      catch(error){tx.abort();reject(error);}
    });
  } finally {db.close();}
}

const snapshotLifetime=7*24*60*60*1000;

export function routineSnapshot(state) {
  const {id,title,deadline,lessons}=state.goal;
  const checks=Object.fromEntries(Object.entries(state.checks).map(([key,task])=>{
    const {id,date,done,goalId,lesson,group,title,time,detail,kind,actualMinutes,optional}=task;
    return [key,{id,date,done,goalId,lesson,group,title:kind==='medication'?'Lembrete programado':title,time,detail,kind,actualMinutes,optional}];
  }));
  const study=state.journey;
  return {
    schema:1,name:'',goal:{id,title,deadline,lessons},checks,
    ...(state.routine?{routine:offlinePlan(state.routine),routineHistory:(state.routineHistory??[]).map(offlinePlan)}:{}),
    ...(state.reminders?{reminders:{start:state.reminders.start,end:state.reminders.end,categories:state.reminders.categories}}:{}),
    vacation:state.vacation?{start:state.vacation.start,paused:state.vacation.paused}:null,
    returnDate:state.returnDate,returnGoals:state.returnGoals,vacationHistory:(state.vacationHistory??[]).map(({start,end,paused})=>({start,end,paused})),reducedMotion:state.reducedMotion,timeZone:state.timeZone,
    events:state.events.filter(event=>event.type==='Imprevisto aprovado').map(event=>({date:event.date,type:event.type,detail:''})),
    ...(study?{journey:{track:study.track,completed:study.completed??[],sessions:(study.sessions??[]).map(({id,courseId,date,milliseconds})=>({id,courseId,date,milliseconds})),notes:{},applications:[],timer:study.timer?{id:study.timer.id,courseId:study.timer.courseId,targetMs:study.timer.targetMs,elapsedMs:study.timer.elapsedMs,startedAt:study.timer.startedAt}:null}}:{})
  };
}

function offlinePlan(plan){
 const value=validateRoutine(plan);
 return {...value,activities:value.activities.map(task=>task.kind==='medication'?{...task,title:'Lembrete programado'}:task)};
}

export function rememberRoutine(owner,{payload,version}) {
  return transaction('readwrite',store=>store.put({owner,payload:routineSnapshot(payload),version,savedAt:Date.now()}),'routine');
}

export async function readRoutine(owner) {
  const row=await transaction('readonly',store=>store.get(owner),'routine');
  if(!row||Date.now()-row.savedAt>snapshotLifetime)throw Error('Conecte-se para carregar a rotina neste dispositivo.');
  return row;
}

export function forgetRoutine(owner) {
  return transaction('readwrite',store=>store.delete(owner),'routine');
}

export async function pendingChecks(owner) {
  const operations=await transaction('readonly',store=>store.index('owner').getAll(owner));
  return operations.sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id));
}

export function queueCheck(owner, date, taskId, before, after, version) {
  return queueOperation(owner,version,{date,taskId,before,after});
}

function queueOperation(owner,version,operation) {
  return transaction('readwrite',store=>store.put({...operation,id:crypto.randomUUID(),owner,version,order:performance.timeOrigin+performance.now()}));
}

export function queueFocus(owner,version,state,next) {
  const before=journey(state).timer??null;
  const after=journey(next).timer??null;
  const session=before&&!after?journey(next).sessions.find(item=>item.id===before.id):null;
  const taskId='cisco-study';
  const key=session?`${session.date}:${taskId}`:'';
  const checkBefore=state.checks[key]?.done??null;
  const checkAfter=next.checks[key]?.done??null;
  const check=checkBefore===checkAfter?null:{date:session.date,taskId,before:checkBefore,after:checkAfter};
  return queueOperation(owner,version,{type:'focus',before,after,session,check,courseId:activeCourse(state)?.id});
}

export function clearChecks(operations) {
  if (!operations.length) return Promise.resolve();
  return transaction('readwrite',store=>{for(const {id} of operations)store.delete(id);});
}

export function replayChecks(payload, operations) {
  const grouped=new Map();
  for (const item of operations) {
    const key=`${item.date}:${item.taskId}`;
    const previous=grouped.get(key);
    if (previous && previous.after!==item.before) throw Error('Há edições concorrentes na fila local. Descarte a fila para manter a versão da conta.');
    grouped.set(key,previous?{...previous,after:item.after}:item);
  }
  let result=payload;
  for (const {date,taskId,before,after} of grouped.values()) {
    const task=tasksFor(result,date).find(item=>item.id===taskId);
    if (!task) throw Error('A rotina mudou. Descarte a fila para manter a versão da conta.');
    const current=result.checks[`${date}:${taskId}`]?.done??null;
    if (current===after) continue;
    if (current!==before) throw Error('Outro dispositivo alterou o checklist. Descarte a fila para manter a versão da conta.');
    result={...result,checks:{...result.checks,[`${date}:${taskId}`]:{...result.checks[`${date}:${taskId}`],...task,date,done:after}}};
  }
  return result;
}

const timerFields=['id','courseId','targetMs','elapsedMs','startedAt'];
const sameTimer=(a,b)=>!a||!b?!a&&!b:timerFields.every(field=>a[field]===b[field]);

export function replayOffline(payload,operations) {
  const focus=operations.filter(item=>item.type==='focus');
  const checks=operations.flatMap(item=>item.type==='focus'?(item.check?[item.check]:[]):[item]);
  if(!focus.length)return replayChecks(payload,checks);
  const conflict=()=>Error('O cronômetro mudou em outro dispositivo. Revise a fila local antes de sincronizar.');
  const current=journey(payload), final=focus.at(-1).after;
  const finished=focus.flatMap(item=>item.session?[item.session]:[]);
  const byId=new Map(current.sessions.map(session=>[session.id,session]));
  for(const session of finished){
    const saved=byId.get(session.id);
    if(saved&&(saved.date!==session.date||saved.courseId!==session.courseId||saved.milliseconds!==session.milliseconds))throw conflict();
  }
  if(sameTimer(current.timer,final)&&finished.every(item=>byId.has(item.id)))return replayChecks(payload,checks);
  if(!sameTimer(current.timer,focus[0].before))throw conflict();
  let previous=current.timer;
  for(const item of focus){
    if(!sameTimer(item.before,previous)||item.courseId!==activeCourse(payload)?.id)throw conflict();
    previous=item.after;
  }
  for(const session of finished)byId.set(session.id,session);
  return replayChecks({...payload,journey:{...current,timer:final,sessions:[...byId.values()]}},checks);
}
