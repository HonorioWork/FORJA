import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,startVacation,tasksFor,toggleTask} from '../src/domain.js';
import {activateTrack,journey,timerFinish,timerStart} from '../src/journey.js';
import {calendarEntries} from '../src/calendar.js';
import {printMural} from '../src/mural.js';
import {recordActualMinutes,saveRoutine} from '../src/routine-plan.js';
import {prepareRoutineImport,projectedCourseEnd,routineMetrics} from '../src/routine-views.js';
import {dueReminders} from '../src/reminders.js';
import {replayChecks,routineSnapshot} from '../src/offline.js';

const monday='2026-12-07';
const activity=(id,group,kind,start,days,end=null)=>({id,title:id,group,kind,start,end,days});
const plan={schema:1,effectiveFrom:monday,goals:{study:120,work:300,exercise:2,sleep:480},sleep:{preferred:'00:00',latest:'00:30',bedtime:'00:30'},activities:[
 activity('wake','saude','wake','07:45',[1]),
 activity('cisco-study','estudos','study','10:00',[1,3],'11:00'),
 activity('work','produtividade','task','11:00',[1],'12:00'),
 {...activity('pushups','saude','exercise','09:00',[1,3]),series:2,reps:6,restMin:60,restMax:90},
 {...activity('abs','saude','exercise','09:00',[1,3]),series:2,reps:8,restMin:60,restMax:90},
 activity('sleep','sono','sleep','00:00',[0,1,2,3,4,5,6]),
 {...activity('reminder','medicacao','medication','08:00',[6]),title:'private-fixture'}
]};

test('private plan import is explicit, idempotent and does not seed another account',()=>{
 const root=initialState(monday), raw=JSON.stringify({format:'forja-routine-v1',routine:plan,useCisco:true,timeZone:'America/Sao_Paulo'});
 const {state,useCisco}=prepareRoutineImport(root,raw,monday);
 assert.equal(useCisco,true);
 assert.equal(prepareRoutineImport(state,raw,'2026-12-08').state,state);
 assert.equal(initialState(monday).routine,undefined);
 assert.equal(root.routine,undefined);
 assert.throws(()=>saveRoutine(root,{...plan,activities:[plan.activities[0],plan.activities[0]]}),/repetidas/);
});

test('routine recurs with adjusted sleep, shared checkmarks, weekend privacy and real minutes',()=>{
 let state=activateTrack(saveRoutine(initialState(monday),plan),monday);
 const tasks=tasksFor(state,monday);
 assert.equal(tasks.find(task=>task.id==='wake').time,'08:30');
 assert.equal(tasks.find(task=>task.id==='pushups').time,'09:30');
 assert.deepEqual(tasksFor(state,'2026-12-12').map(task=>task.kind),['medication','sleep']);
 assert.doesNotMatch(JSON.stringify(routineSnapshot(state)),/private-fixture/);
 const work=tasks.find(task=>task.id==='work');
 state=recordActualMinutes(recordActualMinutes(state,work,monday,20),work,monday,35);
 for(const task of tasks.filter(item=>item.kind==='exercise'))state=toggleTask(state,task,monday);
 assert.equal(routineMetrics(state,monday).work,35);
 assert.equal(routineMetrics(state,monday).workouts,1);
 assert.ok(calendarEntries(state,monday).some(entry=>entry.startsWith('✓')&&entry.endsWith('work')));
 const mural=printMural(state,{date:monday,paper:'A4'});
 assert.match(mural,/☑ 11:00–12:00 · work/);
 assert.doesNotMatch(mural,/private-fixture/);
});

test('paused study has no target debt; focus and offline replay share the same daily key',()=>{
 const root=activateTrack(saveRoutine(initialState(monday),plan),monday);
 const paused=startVacation(root,['study'],monday);
 assert.equal(routineMetrics(paused,monday).studyGoal,0);
 const started=Date.parse('2026-12-07T13:00:00Z');
 const done=timerFinish(timerStart(root,60,started),started+3600000);
 assert.equal(journey(done).sessions.length,1);
 const key=`${monday}:cisco-study`;
 assert.equal(done.checks[key].done,true);
 const operations=[{date:monday,taskId:'cisco-study',before:null,after:true}];
 assert.equal(replayChecks(done,operations),done);
 assert.ok(projectedCourseEnd(done,monday)<projectedCourseEnd(root,monday));
});

test('recurring reminders use plan times and combine the two exercises into one notice',()=>{
 const state=saveRoutine({...initialState(monday),reminders:{start:'23:00',end:'07:00',categories:['workout','medication']}},plan);
 assert.equal(dueReminders(state,new Date('2026-12-07T12:00:00Z')).length,0);
 assert.equal(dueReminders(state,new Date('2026-12-07T12:30:00Z')).length,1);
 assert.deepEqual(dueReminders(state,new Date('2026-12-12T11:00:00Z')).map(item=>item.title),['FORJA · Lembrete pessoal']);
});
