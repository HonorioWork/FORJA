import {test} from 'node:test';import assert from 'node:assert/strict';
import {initialState} from '../src/domain.js';import {weeklyReport,latestFriday,routineReportDay,calendarICS,monthDates} from '../src/reports.js';
test('reports distinguish missing data and compare actual weeks',()=>{const s=initialState();s.checks.a={date:'2026-12-04',done:true,id:'abs'};s.checks.b={date:'2026-11-27',done:false,id:'food'};const r=weeklyReport(s,'2026-12-04');assert.equal(r.current.completed,1);assert.equal(r.previous.completed,0);assert.equal(r.current.studyMinutes,0);assert.equal(r.missing.length,2);});
test('Friday report excludes paused areas and distinguishes missing records',()=>{
 const s=initialState('2026-12-07'), friday=latestFriday('2026-12-13');
 assert.equal(friday,'2026-12-11');
 s.vacationHistory=[{start:'2026-12-07',end:'2026-12-10',paused:['workout']}];
 s.checks.a={date:'2026-12-07',id:'abs',done:false};s.checks.b={date:'2026-12-07',id:'food',done:true};
 const r=weeklyReport(s,friday);assert.equal(r.current.rate,100);assert.equal(r.current.paused,1);assert.equal(r.previous.rate,null);
});
test('calendar handles leap years and escapes event text',()=>{assert.equal(monthDates(2028,2).length,29);assert.equal(monthDates(2027,2).length,28);assert.throws(()=>monthDates(2027,13));const s=initialState();s.goal.title='Estudar\nBEGIN:VEVENT';assert.match(calendarICS(s),/SUMMARY:Estudar\\nBEGIN:VEVENT/);});
test('the dashboard picks the first Friday with an active routine and retains the last report',()=>{
 const state=initialState('2026-12-05');
 state.routine={effectiveFrom:'2026-12-05'};
 assert.equal(routineReportDay(state,'2026-12-10'),null);
 assert.equal(routineReportDay(state,'2026-12-11'),'2026-12-11');
 assert.equal(routineReportDay(state,'2026-12-13'),'2026-12-11');
 assert.equal(routineReportDay(state,'2026-12-18'),'2026-12-18');
});
