import {addDays, dateOf, dayKey, tasksFor} from './domain.js';
import {journey} from './journey.js';
import {monthDates} from './reports.js';

export const defaultZone = 'America/Sao_Paulo';
export const calendarViews = {day:'Dia', week:'Semana', month:'Mês', year:'Ano'};
const datePattern = /^(19\d\d|20\d\d|21\d\d|2200)-\d\d-\d\d$/;
export function validCalendarDate(date) {
  if (!datePattern.test(date)) return false;
  const utc = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(+utc) && utc.toISOString().slice(0,10) === date;
}

export function zonedDay(timestamp, timeZone = defaultZone) {
  return dayKey(timestamp,timeZone);
}

export function setCalendarZone(state, zone) {
  const timeZone = String(zone).trim();
  try { zonedDay(new Date(), timeZone); }
  catch { throw Error('Informe um fuso válido, como America/Sao_Paulo.'); }
  return {...state, timeZone};
}

function eventFields(fields) {
  const title = String(fields.title ?? '').trim();
  const {date, time, kind} = fields;
  if (!title || title.length > 160 || !validCalendarDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || !['Compromisso','Entrevista','Feriado'].includes(kind)) throw Error('Revise data, horário e título.');
  return {title,date,time,kind};
}

export function addCalendarEvent(state, fields) {
  return {...state,calendarEvents:[...(state.calendarEvents??[]),{id:crypto.randomUUID(),...eventFields(fields)}]};
}

export function editCalendarEvent(state,id,fields) {
  if(!(state.calendarEvents??[]).some(event=>event.id===id))throw Error('Evento não encontrado.');
  const values=eventFields(fields);
  return {...state,calendarEvents:state.calendarEvents.map(event=>event.id===id?{id,...values}:event)};
}

export function removeCalendarEvent(state,id) {
  return {...state,calendarEvents:(state.calendarEvents??[]).filter(event=>event.id!==id)};
}

// Feriados nacionais fixos do calendário federal de 2026, projetados para anos seguintes.
const fixedHolidays={'01-01':'Confraternização Universal','04-21':'Tiradentes','05-01':'Dia Mundial do Trabalho','09-07':'Independência do Brasil','10-12':'Nossa Senhora Aparecida','11-02':'Finados','11-15':'Proclamação da República','11-20':'Dia Nacional de Zumbi e da Consciência Negra','12-25':'Natal'};
export function nationalHoliday(date) {
  if(date>='2026-01-01'&&validCalendarDate(date))return fixedHolidays[date.slice(5)]??null;
  return null;
}

export function datesFor(view, date) {
  if (!validCalendarDate(date) || !Object.hasOwn(calendarViews, view)) throw Error('Período inválido.');
  const [year, month] = date.split('-').map(Number);
  if (view === 'day') return [date];
  if (view === 'week') {
    const monday = addDays(date,-((dateOf(date).getDay()+6)%7));
    return Array.from({length:7}, (_,index) => addDays(monday,index));
  }
  if (view === 'month') return monthDates(year,month);
  return Array.from({length:12},(_,index)=>monthDates(year,index+1)).flat();
}

export function calendarEntries(state, date, includeRoutine = true) {
  const entries = includeRoutine ? tasksFor(state,date).map(task=>`${state.checks[`${date}:${task.id}`]?.done?'✓ ':''}${task.time} · ${task.kind==='medication'?'Lembrete pessoal':task.title}`) : [];
  const holiday=nationalHoliday(date);
  if(holiday)entries.push(`Feriado nacional · ${holiday}`);
  if (state.goal.deadline === date) entries.push(`Prazo · ${state.goal.title}`);
  if (state.vacation?.start === date) entries.push('Início das férias');
  if (state.returnDate === date) entries.push('Retorno das férias');
  for (const event of state.events.filter(item=>item.date===date)) entries.push(`${event.type} · ${event.detail}`);
  for (const job of journey(state).applications.filter(item=>item.date===date)) entries.push(`Carreira · ${job.company} · ${job.role}`);
  for (const event of (state.calendarEvents??[]).filter(item=>item.date===date)) entries.push(`${event.time} · ${event.kind} · ${event.title}`);
  return entries;
}

const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function eventForm(date,event=null) {
  return `<form data-calendar-event="${escape(event?.id)}"><label>Tipo<select name="kind">${['Compromisso','Entrevista','Feriado'].map(kind=>`<option ${event?.kind===kind?'selected':''}>${kind}</option>`).join('')}</select></label><label>Título<input name="title" maxlength="160" required value="${escape(event?.title)}"></label><label>Data<input name="date" type="date" required value="${escape(event?.date??date)}"></label><label>Horário<input name="time" type="time" required value="${escape(event?.time)}"></label><button class="secondary">Salvar evento</button>${event?` <button type="button" class="quiet" data-calendar-delete="${escape(event.id)}">Excluir evento</button>`:''}</form>`;
}

export function calendarPanel(state, view, date, forecast=null) {
  const days = datesFor(view,date);
  const renderDay = day => {
    const entries = calendarEntries(state,day,view==='day'||view==='week');
    if(day===forecast)entries.push('Previsão de conclusão do curso ativo');
    return `<li><strong>${day.split('-').reverse().join('/')}</strong>${entries.length?`<ul>${entries.map(entry=>`<li>${escape(entry)}</li>`).join('')}</ul>`:'<span class="subtle"> · Sem eventos registrados</span>'}</li>`;
  };
  const content = view === 'year' ? Array.from({length:12},(_,index)=>{
    const prefix = `${date.slice(0,4)}-${String(index+1).padStart(2,'0')}`;
    const monthDays = days.filter(day=>day.startsWith(prefix) && (day===forecast||calendarEntries(state,day,false).length));
    const name = new Intl.DateTimeFormat('pt-BR',{month:'long'}).format(dateOf(`${prefix}-01`));
    return `<details><summary>${escape(name)} · ${monthDays.length} dias com eventos</summary>${monthDays.length?`<ul>${monthDays.map(renderDay).join('')}</ul>`:'<p>Sem eventos registrados.</p>'}</details>`;
  }).join('') : `<ol class="calendar-days">${days.map(renderDay).join('')}</ol>`;
  return `<section class="panel"><h2>Calendário</h2>
  <form id="calendar-form"><label>Visualização<select name="view">${Object.entries(calendarViews).map(([id,label])=>`<option value="${id}" ${view===id?'selected':''}>${label}</option>`).join('')}</select></label><label>Data de referência<input type="date" name="date" min="1900-01-01" max="2200-12-31" required value="${escape(date)}"></label><button class="secondary">Mostrar período</button></form>
  <p class="subtle">Dia e semana mostram a rotina prevista. Mês e ano destacam prazos e registros.</p>${content}
  <details><summary>Adicionar evento</summary>${eventForm(date)}</details>
  ${(state.calendarEvents??[]).filter(event=>event.date>=days[0]&&event.date<=days.at(-1)).map(event=>`<details><summary>Editar ${escape(event.title)}</summary>${eventForm(date,event)}</details>`).join('')}
  <p class="subtle">Feriados nacionais fixos desde 2026. Datas móveis e locais podem ser adicionadas como eventos.</p>
  <details><summary>Fuso do calendário</summary><form id="calendar-zone-form"><label>Fuso (ex.: America/Sao_Paulo)<input name="zone" maxlength="80" value="${escape(state.timeZone??defaultZone)}" required></label><button class="secondary">Salvar fuso</button></form></details></section>`;
}
