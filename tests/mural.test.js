import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,tasksFor,toggleTask} from '../src/domain.js';
import {printMural,printOptions} from '../src/mural.js';

test('mural reads canonical checkmarks and hides selected private categories',()=>{
  const date='2026-12-07';
  const initial=initialState(date);
  initial.goal.title='Objetivo Particular';
  const state=toggleTask(initial,tasksFor(initial,date).find(task=>task.id==='sleep'),date);
  assert.match(printMural(state,printOptions({date,paper:'A4'})),/☑.*Uma noite de descanso/);
  const hidden=printMural(state,printOptions({date,paper:'A3',hideGoal:'on',hideHealth:'on',hideChecks:'on'}));
  assert.doesNotMatch(hidden,/☑|Objetivo Particular|Uma noite de descanso|Variáveis e tipos/);
  assert.throws(()=>printOptions({date,paper:'A2'}));
});
