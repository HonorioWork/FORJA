import {addDays,dateOf,vacationPause} from './domain.js';
import {journey} from './journey.js';
import {routineFor} from './routine-plan.js';
export function weeklyReport(s,end){const start=addDays(end,-6),previous=addDays(start,-7);const summarize=(from,to)=>{
 const checks=Object.values(s.checks).filter(x=>x.date>=from&&x.date<=to&&!x.optional);
 const sessions=journey(s).sessions.filter(x=>x.date>=from&&x.date<=to);
 const eligible=checks.filter(x=>{
  const pause=vacationPause(s,x.date);
  const workout=['pushups','abs'].includes(x.id);
  const study=x.id?.startsWith('study:')||x.id==='cisco-study';
  return !(workout&&pause.includes('workout'))&&!(study&&pause.includes('study'));
 });
 const completed=eligible.filter(x=>x.done).length;
 return {recorded:eligible.length,completed,paused:checks.length-eligible.length,rate:eligible.length?Math.round(100*completed/eligible.length):null,
  studyMinutes:Math.round(sessions.reduce((n,x)=>n+x.milliseconds,0)/60000),exercise:eligible.filter(x=>x.done&&['pushups','abs'].includes(x.id)).length};
 };return {start,end,current:summarize(start,end),previous:summarize(previous,addDays(start,-1)),missing:['Horas reais de sono não registradas.','Consistência não calculada: faltam metas históricas e períodos de pausa completos.']};}
export function latestFriday(date) {return addDays(date,-((dateOf(date).getDay()+2)%7));}
export function routineReportDay(state,date){
 const friday=latestFriday(date);
 return routineFor(state,friday)?friday:null;
}
const escapeICS=v=>String(v).replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(';','\\;').replaceAll(',','\\,').replaceAll('\r','');
export function calendarICS(s){const deadline=s.goal.deadline.replaceAll('-','');if(!/^\d{8}$/.test(deadline))throw Error('Prazo inválido.');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FORJA//Calendario//PT-BR','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${escapeICS(s.goal.id)}@forja`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`,`DTSTART;VALUE=DATE:${deadline}`,`SUMMARY:${escapeICS(s.goal.title)}`,'END:VEVENT','END:VCALENDAR',''].join('\r\n');}
export function monthDates(year,month){if(!Number.isInteger(year)||year<1900||year>2200||!Number.isInteger(month)||month<1||month>12)throw Error('Mês inválido.');const start=`${year}-${String(month).padStart(2,'0')}-01`;const dates=[];for(let d=start;dateOf(d).getMonth()===month-1;d=addDays(d,1))dates.push(d);return dates;}
