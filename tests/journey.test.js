import {test} from 'node:test';
import assert from 'node:assert/strict';
import {initialState} from '../src/domain.js';
import {courses,activeCourse,completeCourse,timerStart,timerPause,timerResume,timerFinish,elapsed,journey,addApplication,changeApplication,csv,editApplication,filterApplications} from '../src/journey.js';
test('course sequence requires explicit completion, never elapsed hours',()=>{let s=initialState();assert.equal(courses.reduce((n,c)=>n+c.hours,0),271);assert.throws(()=>completeCourse(s,'js1'));s=timerStart(s,60,0);s=timerFinish(s,3600000);assert.equal(activeCourse(s).id,'it-support');s=completeCourse(s,'it-support');assert.equal(activeCourse(s).id,'network');assert.throws(()=>completeCourse(s,'it-support'));});
test('focus timestamps survive inactivity; paused time excluded and finish idempotent',()=>{let s=timerStart(initialState(),25,1000);s=timerPause(s,61000);assert.equal(elapsed(journey(s).timer,900000),60000);s=timerResume(s,900000);s=timerFinish(s,960000);assert.equal(journey(s).sessions[0].milliseconds,120000);s=timerFinish(s,1000000);assert.equal(journey(s).sessions.length,1);});
test('timer validates duration and caps at planned time',()=>{assert.throws(()=>timerStart(initialState(),Infinity));let s=timerStart(initialState(),25,0);assert.throws(()=>timerStart(s,25));assert.equal(elapsed(journey(s).timer,9999999),1500000);});
test('career keeps transition history and validates links',()=>{assert.throws(()=>addApplication(initialState(),{company:'A',role:'B',link:'javascript:alert(1)'}));let s=addApplication(initialState(),{company:'A',role:'B'});const id=journey(s).applications[0].id;s=changeApplication(s,id,'entrevista');s=changeApplication(s,id,'entrevista');assert.equal(journey(s).applications[0].history.length,1);});
test('CSV neutralizes formula injection',()=>{const s=initialState();s.checks.x={date:'2026-12-04',title:'=1+1',done:true};assert.match(csv(s),/'=1\+1/);});
test('editing a job preserves its identity and status history, and filters compose',()=>{
 let state=addApplication(initialState(),{company:'Empresa A',role:'Analista'});
 const {id}=journey(state).applications[0];
 state=changeApplication(state,id,'entrevista');
 state=editApplication(state,id,{company:'Empresa A',role:'Analista de suporte',nextStep:'Em dezembro'});
 assert.equal(filterApplications(state,'entrevista','SUPORTE')[0].id,id);
 assert.equal(filterApplications(state,'proposta','suporte').length,0);
 assert.equal(journey(state).applications[0].history.length,1);
});
