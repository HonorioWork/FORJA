import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,tasksFor,toggleTask} from '../src/domain.js';
import {replayChecks,routineSnapshot} from '../src/offline.js';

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
