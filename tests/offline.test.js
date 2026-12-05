import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,tasksFor,toggleTask} from '../src/domain.js';
import {replayChecks,replayOffline,routineSnapshot} from '../src/offline.js';
import {activateTrack,journey,timerStart,timerPause,timerFinish} from '../src/journey.js';

test('offline replay merges unrelated changes and does not repeat a committed check',()=>{
  const date='2026-12-07', root=initialState(date);
  const latest=toggleTask(root,tasksFor(root,date).find(task=>task.id==='sleep'),date);
  const operations=[{date,taskId:'food',before:null,after:true}];
  const merged=replayChecks(latest,operations);
  assert.equal(merged.checks[`${date}:sleep`].done,true);
  assert.equal(merged.checks[`${date}:food`].done,true);
  assert.equal(replayChecks(merged,operations),merged);
  const twice=[...operations,{date,taskId:'food',before:true,after:false}];
  const cleared=replayChecks(latest,twice);
  assert.equal(cleared.checks[`${date}:food`].done,false);
  assert.equal(replayChecks(cleared,twice),cleared);
});

test('offline replay refuses a remotely changed check or removed task',()=>{
  const date='2026-12-07', root=initialState(date), food=tasksFor(root,date).find(task=>task.id==='food');
  const changed=toggleTask(toggleTask(root,food,date),food,date);
  assert.throws(()=>replayChecks(changed,[{date,taskId:'food',before:null,after:true}]),/Outro dispositivo/);
  assert.throws(()=>replayChecks(root,[{date,taskId:'missing',before:null,after:true}]),/rotina mudou/);
});

test('routine cache excludes diary, attachments, career, notes and event details',()=>{
  const state=initialState('2026-12-07');
  state.name='private-name';state.diary=[{text:'private-diary'}];state.certificates=['private-file'];
  state.calendarEvents=[{title:'private-event'}];state.events=[{date:'2026-12-07',type:'Imprevisto aprovado',detail:'private-reason'}];
  state.journey={applications:[{company:'private-job'}],notes:{course:'private-notes'},timer:{id:'timer',targetMs:1500000,startedAt:1}};
  const copy=routineSnapshot(state);
  assert.doesNotMatch(JSON.stringify(copy),/private-/);
  assert.equal(copy.journey.timer.id,'timer');
  assert.equal(copy.events[0].type,'Imprevisto aprovado');
});

test('focus queue completes a session exactly once and rejects a competing timer',()=>{
 const root=activateTrack(initialState('2026-12-07'));
 const started=timerStart(root,25,10000), paused=timerPause(started,70000), finished=timerFinish(paused,150000);
 const first=journey(started).timer,last=journey(paused).timer,session=journey(finished).sessions[0];
 const operations=[
  {type:'focus',courseId:'it-support',before:null,after:first},
  {type:'focus',courseId:'it-support',before:first,after:last},
  {type:'focus',courseId:'it-support',before:last,after:null,session}
 ];
 assert.deepEqual(replayOffline(routineSnapshot(root),operations).journey.sessions,[session]);
 const remote={...root,diary:[{text:'retido'}]};
 const merged=replayOffline(remote,operations);
 assert.deepEqual(merged.diary,remote.diary);
 assert.equal(merged.journey.sessions[0].milliseconds,60000);
 assert.equal(replayOffline(merged,operations),merged);
 assert.throws(()=>replayOffline(timerStart(root,50,10000),operations),/cronômetro mudou/);
});
