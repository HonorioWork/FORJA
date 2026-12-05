import test from 'node:test';
import assert from 'node:assert/strict';
import {addCalendarEvent,editCalendarEvent,removeCalendarEvent,nationalHoliday,calendarEntries,calendarPanel,datesFor,setCalendarZone,validCalendarDate,zonedDay} from '../src/calendar.js';
import {initialState} from '../src/domain.js';

test('event editing preserves its ID and deletion does not remove federal holidays',()=>{
  const state=addCalendarEvent(initialState(),{title:'Preparar',kind:'Compromisso',date:'2026-11-20',time:'08:00'});
  const [{id}]=state.calendarEvents;
  const edited=editCalendarEvent(state,id,{title:'Entrevista',kind:'Entrevista',date:'2026-11-21',time:'10:00'});
  assert.equal(edited.calendarEvents[0].id,id);
  assert.equal(edited.calendarEvents[0].date,'2026-11-21');
  assert.equal(removeCalendarEvent(edited,id).calendarEvents.length,0);
  assert.match(nationalHoliday('2026-11-20'),/Consciência Negra/);
  assert.equal(nationalHoliday('2026-11-21'),null);
});

test('calendar handles Sunday, year boundaries and leap days',()=>{
  assert.deepEqual(datesFor('week','2027-01-03'),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
  assert.equal(datesFor('year','2028-02-29').length,366);
  assert.equal(validCalendarDate('2027-02-29'),false);
  assert.equal(zonedDay(new Date('2027-01-01T02:59:00Z')),'2026-12-31');
  assert.equal(zonedDay(new Date('2027-01-01T03:00:00Z')),'2027-01-01');
});

test('manual events persist on their civil day and reject invalid times and time zones',()=>{
  const original = initialState('2026-12-04');
  const state = setCalendarZone(original,'America/Manaus');
  assert.equal(state.timeZone,'America/Manaus');
  assert.throws(()=>setCalendarZone(state,'Not/AZone'));
  const fields = {title:'Entrevista técnica', kind:'Entrevista',date:'2026-12-05',time:'00:00'};
  const saved = addCalendarEvent(state,fields);
  assert.equal(state.calendarEvents,undefined);
  assert.deepEqual(calendarEntries(saved,'2026-12-04',false),[]);
  assert.deepEqual(calendarEntries(saved,'2026-12-05',false),['00:00 · Entrevista · Entrevista técnica']);
  assert.throws(()=>addCalendarEvent(state,{...fields,time:'24:00'}));
});

test('calendar lists the stored deadline and escapes personal event summaries',()=>{
  const state = initialState('2026-12-04');
  state.goal.deadline='2026-12-04';
  state.goal.title='<img src=x>';
  assert.deepEqual(calendarEntries(state,'2026-12-04',false),['Prazo · <img src=x>']);
  assert.match(calendarPanel(state,'year','2026-12-04'),/&lt;img src=x&gt;/);
});
