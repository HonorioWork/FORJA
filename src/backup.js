import {validCalendarDate} from './calendar.js';
import {courses,journey} from './journey.js';
import {routineFor} from './routine-plan.js';

const fields=['schema','name','goal','checks','vacation','returnDate','returnGoals','vacationHistory','events','reducedMotion','timeZone','calendarEvents','journey','diary','careerGoals','reminders','routine','routineHistory'];
const credentials=/^(password|senha|access_?token|refresh_?token|token|service_?role|secret|private_?key|authorization|credentials|api_?key)$/i;
const uuid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
const encoder=new TextEncoder();

export function backupJSON(state,certificates=[]) {
  const payload=Object.fromEntries(fields.filter(field=>Object.hasOwn(state,field)).map(field=>[field,state[field]]));
  const catalog=certificates.map(({title,institution,issued_on,skills,credential_url,file_extension},index)=>({title,institution,issued_on,skills,credential_url,file: file_extension?`certificados/anexo-${index+1}.${file_extension}`:null}));
  return JSON.stringify({format:'forja-backup-v1',payload,certificates:catalog},(key,value)=>credentials.test(key)?undefined:value,2);
}

export function mergeHistory(state, fileText) {
  if(encoder.encode(fileText).length>4*1024*1024)throw Error('O arquivo JSON deve ter até 4 MB.');
  let input;
  try {input=JSON.parse(fileText);} catch {throw Error('Arquivo JSON inválido.');}
  const data=input?.format==='forja-backup-v1'?input.payload:input;
  if(data?.schema!==1||!data.checks||typeof data.checks!=='object'||Array.isArray(data.checks))throw Error('Backup do FORJA incompatível.');
  const checks={...state.checks};
  let added=0;
  for(const [key,item] of Object.entries(data.checks)){
    const {id,date,done}=item??{};
    if(!validCalendarDate(date)||key!==`${date}:${id}`||typeof done!=='boolean')throw Error('Marcação inválida no backup.');
    if(Object.hasOwn(checks,key))continue;
    const configured=routineFor(state,date)?.activities.find(activity=>activity.id===id);
    const simple=['sleep','food','pushups','abs','cisco-study'].includes(id)||!!configured;
    const goalId=item.goalId, lesson=item.lesson;
    if(!simple&&!(typeof goalId==='string'&&uuid.test(goalId)&&Number.isInteger(lesson)&&lesson>=0&&lesson<100&&id===`study:${goalId}:${lesson}`))throw Error('Identificador de atividade inválido no backup.');
    const {title,time,detail}=item;
    if(typeof title!=='string'||title.length>500||typeof time!=='string'||time.length>80||typeof detail!=='string'||detail.length>500)throw Error('Descrição de atividade inválida no backup.');
    const actualMinutes=item.actualMinutes;
    if(actualMinutes!==undefined&&(!Number.isInteger(actualMinutes)||actualMinutes<1||actualMinutes>1440))throw Error('Duração inválida no backup.');
    checks[key]={id,date,done,title,time,detail,group:configured?.group??(id.startsWith('study:')||id==='cisco-study'?'estudos':'saude'),...(configured?{kind:configured.kind}:{}),...(actualMinutes!==undefined?{actualMinutes}:{}),...(simple?{}:{goalId,lesson})};
    added++;
  }
  const series=new Map(journey(state).sessions.map(item=>[item.id,item]));
  const imported=data.journey?.sessions??[];
  if(!Array.isArray(imported))throw Error('Sessões inválidas no backup.');
  const allowed=new Set(courses.map(course=>course.id));
  for(const item of imported){
    const {id,courseId,date,milliseconds}=item??{};
    if(!uuid.test(id)||!allowed.has(courseId)||!validCalendarDate(date)||!Number.isInteger(milliseconds)||milliseconds<0||milliseconds>10800000)throw Error('Sessão inválida no backup.');
    if(!series.has(id)){series.set(id,{id,courseId,date,milliseconds});added++;}
  }
  const next={...state, checks, journey:{...journey(state),sessions:[...series.values()]}};
  if(encoder.encode(JSON.stringify(next)).length>1750000)throw Error('A importação excede o espaço disponível para esta conta.');
  return {state:next,added};
}

const crcTable=Uint32Array.from({length:256},(_,index)=>{
  let value=index;
  for(let bit=0;bit<8;bit++)value=(value>>>1)^((value&1)?0xedb88320:0);
  return value>>>0;
});

function crc32(bytes) {
  let crc=0xffffffff;
  for(const byte of bytes)crc=(crc>>>8)^crcTable[(crc^byte)&255];
  return (crc^0xffffffff)>>>0;
}

export async function makeBackupZip(files) {
  const local=[],central=[];
  let offset=0, directorySize=0;
  if(files.length>1001)throw Error('O backup excede 1.000 anexos.');
  for(const {name,data} of files){
    if(!/^(forja\.json|certificados\/anexo-\d+\.(pdf|png|jpg))$/.test(name))throw Error('Nome de arquivo inválido.');
    const title=encoder.encode(name);
    const bytes=typeof data==='string'?encoder.encode(data):new Uint8Array(await data.arrayBuffer());
    if(offset+bytes.length>32*1024*1024)throw Error('O backup excede 32 MB.');
    const crc=crc32(bytes);
    const file=new DataView(new ArrayBuffer(30));
    file.setUint32(0,0x04034b50,true);file.setUint16(4,20,true);file.setUint16(12,33,true);
    file.setUint32(14,crc,true);file.setUint32(18,bytes.length,true);file.setUint32(22,bytes.length,true);file.setUint16(26,title.length,true);
    const entry=new DataView(new ArrayBuffer(46));
    entry.setUint32(0,0x02014b50,true);entry.setUint16(4,20,true);entry.setUint16(6,20,true);entry.setUint16(14,33,true);
    entry.setUint32(16,crc,true);entry.setUint32(20,bytes.length,true);entry.setUint32(24,bytes.length,true);entry.setUint16(28,title.length,true);entry.setUint32(42,offset,true);
    local.push(file.buffer,title,bytes);central.push(entry.buffer,title);
    offset+=30+title.length+bytes.length;
    directorySize+=46+title.length;
  }
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,directorySize,true);end.setUint32(16,offset,true);
  return new Blob([...local,...central,end.buffer],{type:'application/zip'});
}
