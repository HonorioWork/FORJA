import {addDays,dateOf,dayKey,tasksFor} from './domain.js';

// Estimates supplied by the pilot; completion always requires explicit confirmation.
export const courses = [
 ['it-support','IT Support Specialist',30],['network','Network Technician',70],
 ['linux','Linux Unhatched',8],['cyber','Introdução à Cibersegurança',6],
 ['endpoint','Endpoint Security',27],['js1','JavaScript Essentials 1',40],
 ['js2','JavaScript Essentials 2',50],['python2','Python Essentials 2',40]
].map(([id,title,hours])=>({id,title,hours,url:id==='linux'?'https://www.netacad.com/pt/courses/linux-unhatched':'https://www.netacad.com/',verified:id==='linux'}));
export const statuses=['oportunidade','candidatura enviada','análise','entrevista','proposta','contratação','encerrada'];
export function journey(s){return s.journey??{completed:[],sessions:[],applications:[],notes:{},timer:null};}
export function activeCourse(s){return courses.find(c=>!journey(s).completed.includes(c.id))??null;}
function update(s,fn){const next=structuredClone(s);next.journey=structuredClone(journey(s));fn(next.journey);return next;}
const courseDay = s=>dayKey(new Date(),s.timeZone??'America/Sao_Paulo');
function scheduleActiveCourse(state,date) {
 const course=activeCourse(state);
 if(!course){state.goal.title='Trilha Cisco concluída';return state;}
 state.journey.plans??={};
 let due=date;
 for(let days=0;days<course.hours;){due=addDays(due,1);if(![0,6].includes(dateOf(due).getDay()))days++;}
 const suggested=course.id==='it-support'&&due<'2027-01-29'?'2027-01-29':due;
 const plan=state.journey.plans[course.id]??={deadline:suggested,modules:[],done:[]};
 state.goal={...state.goal,title:course.title,deadline:plan.deadline};
 return state;
}
export function activateTrack(s,date=courseDay(s)){return scheduleActiveCourse(update(s,j=>{j.track=true;}),date);}
export function completeCourse(s,id,date=courseDay(s)){
 if(activeCourse(s)?.id!==id)throw Error('Conclua o curso ativo antes de avançar.');
 if(journey(s).timer)throw Error('Finalize o foco antes de concluir o curso.');
 const next=update(s,j=>j.completed.push(id));
 return journey(s).track?scheduleActiveCourse(next,date):next;
}
export function editCoursePlan(s,deadline,moduleList){
 const course=activeCourse(s);
 const due=new Date(`${deadline}T00:00:00Z`);
 if(!course||!/^\d{4}-\d{2}-\d{2}$/.test(deadline)||!Number.isFinite(+due)||due.toISOString().slice(0,10)!==deadline)throw Error('Informe um prazo válido para o curso ativo.');
 const modules=[...new Set(String(moduleList).split('\n').map(item=>item.trim()).filter(Boolean))];
 if(modules.length>60||modules.some(item=>item.length>120))throw Error('Use até 60 itens com no máximo 120 caracteres cada.');
 const next=update(s,j=>{j.plans??={};j.plans[course.id]={deadline,modules,done:(j.plans[course.id]?.done??[]).filter(item=>modules.includes(item))};});
 next.goal.deadline=deadline;
 return next;
}
export function markCourseModule(s,index,done){
 const course=activeCourse(s), plan=journey(s).plans?.[course?.id], module=plan?.modules[index];
 if(!module)throw Error('Módulo não encontrado.');
 return update(s,j=>{const value=j.plans[course.id];const marked=new Set(value.done);if(done)marked.add(module);else marked.delete(module);value.done=[...marked];});
}
export function timerStart(s,minutes,now=Date.now()){
 if(!Number.isInteger(minutes)||minutes<1||minutes>180)throw Error('Escolha entre 1 e 180 minutos.');
 if(journey(s).timer)throw Error('Finalize a sessão atual primeiro.');
 const course=activeCourse(s);if(!course)throw Error('Nenhum curso ativo.');
 return update(s,j=>{j.timer={id:crypto.randomUUID(),courseId:course.id,targetMs:minutes*60000,elapsedMs:0,startedAt:now};});
}
export function elapsed(timer,now=Date.now()){return Math.min(timer.targetMs,Math.max(0,timer.elapsedMs+(timer.startedAt===null?0:Math.max(0,now-timer.startedAt))));}
export function timerPause(s,now=Date.now()){return update(s,j=>{if(!j.timer)throw Error('Sem sessão ativa.');j.timer.elapsedMs=elapsed(j.timer,now);j.timer.startedAt=null;});}
export function timerResume(s,now=Date.now()){return update(s,j=>{if(!j.timer||j.timer.startedAt!==null)throw Error('Sessão não está pausada.');j.timer.startedAt=now;});}
export function timerFinish(s,now=Date.now()) {
 const date=dayKey(new Date(now),s.timeZone??'America/Sao_Paulo');
 const next=update(s,j=>{if(!j.timer)return;const t=j.timer;if(!j.sessions.some(x=>x.id===t.id))j.sessions.push({id:t.id,courseId:t.courseId,milliseconds:elapsed(t,now),date});j.timer=null;});
 const total=journey(next).sessions.filter(x=>x.date===date).reduce((n,x)=>n+x.milliseconds,0);
 const task=total>=3600000?tasksFor(next,date).find(item=>item.id==='cisco-study'):null;
 if(task)next.checks[`${date}:${task.id}`]={...task,date,done:true};
 return next;
}
export function courseNote(s,text){if(text.length>10000)throw Error('Anotação muito longa.');return update(s,j=>{j.notes[activeCourse(s).id]=text;});}
function applicationFields(fields){
 const company=String(fields.company??'').trim(),role=String(fields.role??'').trim();
 if(!company||!role||company.length>160||role.length>160)throw Error('Informe empresa e cargo (até 160 caracteres).');
 if(fields.link&&!/^https:\/\//i.test(fields.link))throw Error('Use um link HTTPS.');
 const extra={};for(const name of ['salary','modality','location','nextStep','notes']){extra[name]=String(fields[name]??'').trim();if(extra[name].length>(name==='notes'?4000:200))throw Error('Campo muito longo.');}
 const date=String(fields.date||dayKey());if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Data inválida.');
 return {company,role,link:String(fields.link??'').trim(),...extra,date};
}
export function addApplication(s,fields){
 const values=applicationFields(fields);
 return update(s,j=>j.applications.push({id:crypto.randomUUID(),...values,status:'oportunidade',history:[]}));
}
export function editApplication(s,id,fields){
 const values=applicationFields(fields);
 return update(s,j=>{const entry=j.applications.find(item=>item.id===id);if(!entry)throw Error('Candidatura não encontrada.');Object.assign(entry,values);});
}
export function filterApplications(s,status,query){
 const needle=String(query??'').trim().toLocaleLowerCase('pt-BR');
 return journey(s).applications.filter(item=>(!status||item.status===status)&&(!needle||`${item.company} ${item.role}`.toLocaleLowerCase('pt-BR').includes(needle)));
}
export function changeApplication(s,id,status){if(!statuses.includes(status))throw Error('Situação inválida.');return update(s,j=>{const a=j.applications.find(x=>x.id===id);if(!a)throw Error('Candidatura não encontrada.');if(a.status!==status){a.history.push({from:a.status,to:status,date:dayKey()});a.status=status;}});}
export function csv(s){const cell=v=>'"'+String(v??'').replace(/^[=+@\-]/,"'$&").replaceAll('"','""')+'"';return [['data','atividade','concluída'],...Object.values(s.checks).map(x=>[x.date,x.title,x.done?'sim':'não'])].map(r=>r.map(cell).join(',')).join('\r\n');}
