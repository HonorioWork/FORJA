import test from 'node:test';
import assert from 'node:assert/strict';
import {dueReminders} from '../src/reminders.js';
import {initialState,startVacation} from '../src/domain.js';

test('reminders use the configured zone and respect silence and selective vacation',()=>{
 const root={...initialState('2026-12-07'),reminders:{start:'23:45',end:'07:30',categories:['study','workout','report','sleep']}};
 const due=(state,instant)=>dueReminders(state,new Date(instant)).map(x=>x.title);
 assert.deepEqual(due(root,'2026-12-07T13:00:00Z'),['FORJA · Estudos']);
 const vacation=startVacation(root,['study'],'2026-12-07');
 assert.deepEqual(due(vacation,'2026-12-07T13:00:00Z'),[]);
 assert.deepEqual(due(vacation,'2026-12-07T12:00:00Z'),['FORJA · Treinos']);
 assert.deepEqual(due(root,'2026-12-11T20:00:00Z'),['FORJA · Relatórios']);
 assert.deepEqual(due({...root,reminders:{...root.reminders,start:'22:00'}},'2026-12-08T02:30:00Z'),[]);
});
