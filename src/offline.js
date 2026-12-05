import {tasksFor} from './domain.js';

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
    const {id,date,done,goalId,lesson,group,title,time,detail}=task;
    return [key,{id,date,done,goalId,lesson,group,title,time,detail}];
  }));
  const study=state.journey;
  return {
    schema:1,name:'',goal:{id,title,deadline,lessons},checks,
    vacation:state.vacation?{start:state.vacation.start,paused:state.vacation.paused}:null,
    returnDate:state.returnDate,returnGoals:state.returnGoals,vacationHistory:(state.vacationHistory??[]).map(({start,end,paused})=>({start,end,paused})),reducedMotion:state.reducedMotion,timeZone:state.timeZone,
    events:state.events.filter(event=>event.type==='Imprevisto aprovado').map(event=>({date:event.date,type:event.type,detail:''})),
    ...(study?{journey:{track:study.track,completed:study.completed??[],sessions:(study.sessions??[]).map(({id,courseId,date,milliseconds})=>({id,courseId,date,milliseconds})),notes:{},applications:[],timer:study.timer?{id:study.timer.id,courseId:study.timer.courseId,targetMs:study.timer.targetMs,elapsedMs:study.timer.elapsedMs,startedAt:study.timer.startedAt}:null}}:{})
  };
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
  return transaction('readwrite',store=>store.put({id:crypto.randomUUID(),owner,date,taskId,before,after,version,order:performance.timeOrigin+performance.now()}));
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
    result={...result,checks:{...result.checks,[`${date}:${taskId}`]:{...task,date,done:after}}};
  }
  return result;
}
