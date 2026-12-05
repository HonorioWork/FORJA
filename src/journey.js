import {dayKey} from './domain.js';

// Estimates supplied by the pilot; completion always requires explicit confirmation.
export const courses = [
 ['it-support','IT Support Specialist',30],['network','Network Technician',70],
 ['linux','Linux Unhatched',8],['cyber','Introdução à Cibersegurança',6],
 ['endpoint','Endpoint Security',27],['js1','JavaScript Essentials 1',40],
 ['js2','JavaScript Essentials 2',50],['python2','Python Essentials 2',40]
].map(([id,title,hours])=>({id,title,hours,url:'https://www.netacad.com/',verified:false}));
export const statuses=['oportunidade','candidatura enviada','análise','entrevista','proposta','contratação','encerrada'];
export function journey(s){return s.journey??{completed:[],sessions:[],applications:[],notes:{},timer:null};}
export function activeCourse(s){return courses.find(c=>!journey(s).completed.includes(c.id))??null;}
function update(s,fn){const next=structuredClone(s);next.journey=structuredClone(journey(s));fn(next.journey);return next;}
export function activateTrack(s){const next=update(s,j=>{j.track=true;});next.goal={...next.goal,title:activeCourse(next)?.title??'Trilha Cisco concluída'};return next;}
export function completeCourse(s,id){if(activeCourse(s)?.id!==id)throw Error('Conclua o curso ativo antes de avançar.');if(journey(s).timer)throw Error('Finalize o foco antes de concluir o curso.');const next=update(s,j=>j.completed.push(id));if(journey(s).track)next.goal.title=activeCourse(next)?.title??'Trilha Cisco concluída';return next;}
export function timerStart(s,minutes,now=Date.now()){
 if(!Number.isInteger(minutes)||minutes<1||minutes>180)throw Error('Escolha entre 1 e 180 minutos.');
 if(journey(s).timer)throw Error('Finalize a sessão atual primeiro.');
 const course=activeCourse(s);if(!course)throw Error('Nenhum curso ativo.');
 return update(s,j=>{j.timer={id:crypto.randomUUID(),courseId:course.id,targetMs:minutes*60000,elapsedMs:0,startedAt:now};});
}
export function elapsed(timer,now=Date.now()){return Math.min(timer.targetMs,Math.max(0,timer.elapsedMs+(timer.startedAt===null?0:Math.max(0,now-timer.startedAt))));}
export function timerPause(s,now=Date.now()){return update(s,j=>{if(!j.timer)throw Error('Sem sessão ativa.');j.timer.elapsedMs=elapsed(j.timer,now);j.timer.startedAt=null;});}
export function timerResume(s,now=Date.now()){return update(s,j=>{if(!j.timer||j.timer.startedAt!==null)throw Error('Sessão não está pausada.');j.timer.startedAt=now;});}
export function timerFinish(s,now=Date.now()) {const next=update(s,j=>{if(!j.timer)return;const t=j.timer;if(!j.sessions.some(x=>x.id===t.id))j.sessions.push({id:t.id,courseId:t.courseId,milliseconds:elapsed(t,now),date:dayKey(new Date(now))});j.timer=null;});const date=dayKey(new Date(now));const total=journey(next).sessions.filter(x=>x.date===date).reduce((n,x)=>n+x.milliseconds,0);if(journey(next).track&&total>=3600000)next.checks[`${date}:cisco-study`]={id:'cisco-study',date,done:true,title:'Meta diária de estudo',group:'estudos',time:'10h–11h',detail:next.goal.title};return next;}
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
