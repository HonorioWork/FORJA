import {addDays,dateOf} from './domain.js';
import {journey} from './journey.js';
export function weeklyReport(s,end){const start=addDays(end,-6),previous=addDays(start,-7);const summarize=(from,to)=>{
 const checks=Object.values(s.checks).filter(x=>x.date>=from&&x.date<=to);
 const sessions=journey(s).sessions.filter(x=>x.date>=from&&x.date<=to);
 return {recorded:checks.length,completed:checks.filter(x=>x.done).length,studyMinutes:Math.round(sessions.reduce((n,x)=>n+x.milliseconds,0)/60000),exercise:checks.filter(x=>x.done&&['pushups','abs'].includes(x.id)).length};
 };return {start,end,current:summarize(start,end),previous:summarize(previous,addDays(start,-1)),missing:['Horas reais de sono não registradas.','Consistência não calculada: faltam metas históricas e períodos de pausa completos.']};}
const escapeICS=v=>String(v).replaceAll('\\','\\\\').replaceAll('\n','\\n').replaceAll(';','\\;').replaceAll(',','\\,').replaceAll('\r','');
export function calendarICS(s){const deadline=s.goal.deadline.replaceAll('-','');if(!/^\d{8}$/.test(deadline))throw Error('Prazo inválido.');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//FORJA//Calendario//PT-BR','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:${escapeICS(s.goal.id)}@forja`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')}`,`DTSTART;VALUE=DATE:${deadline}`,`SUMMARY:${escapeICS(s.goal.title)}`,'END:VEVENT','END:VCALENDAR',''].join('\r\n');}
export function monthDates(year,month){if(!Number.isInteger(year)||year<1900||year>2200||!Number.isInteger(month)||month<1||month>12)throw Error('Mês inválido.');const start=`${year}-${String(month).padStart(2,'0')}-01`;const dates=[];for(let d=start;dateOf(d).getMonth()===month-1;d=addDays(d,1))dates.push(d);return dates;}
