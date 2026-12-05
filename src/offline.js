import {tasksFor} from './domain.js';

const dbName='forja-checklist-v1';

async function transaction(mode, action) {
  const db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open(dbName,1);
    request.onupgradeneeded=()=>{
      const store=request.result.createObjectStore('operations',{keyPath:'id'});
      store.createIndex('owner','owner');
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(Error('Feche outras abas do FORJA para atualizar a fila offline.'));
  });
  try {
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction('operations',mode);
      tx.oncomplete=()=>resolve(value?.result);
      tx.onabort=()=>reject(tx.error??Error('Não foi possível acessar a fila offline.'));
      let value;
      try {value=action(tx.objectStore('operations'));}
      catch(error){tx.abort();reject(error);}
    });
  } finally {db.close();}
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
