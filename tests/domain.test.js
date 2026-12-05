import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,tasksFor,toggleTask,completedLessons,startVacation,returnProposal,finishVacation,approveUnexpected,weekdays,studyPlan} from '../src/domain.js';
const monday='2026-12-07';
test('treino apenas seg/qua/sex, sono e alimentação também nos fins de semana',()=>{
 const s=initialState(monday);assert.equal(tasksFor(s,monday).length,5);assert.equal(tasksFor(s,'2026-12-08').length,3);assert.equal(tasksFor(s,'2026-12-09').length,5);assert.equal(tasksFor(s,'2026-12-12').length,2);
});
test('checklist diário e estudos usam a mesma conclusão sem duplicar',()=>{
 let s=initialState(monday);const t=tasksFor(s,monday).find(x=>x.group==='estudos');s=toggleTask(s,t,monday);assert.equal(completedLessons(s).size,1);assert.equal(Object.keys(s.checks).length,1);assert.equal(tasksFor(s,monday).find(x=>x.id===t.id).done,true);s=toggleTask(s,t,monday);assert.equal(completedLessons(s).size,0);
});
test('férias pausam estudo/treino; retorno reduz carga e não cria dívida',()=>{
 let s=initialState(monday);s.vacation={start:monday};assert.equal(tasksFor(s,monday).length,2);const p=returnProposal(s,'2026-12-14');assert.equal(p.missed,5);s=finishVacation(s,p,'extend');assert.equal(s.goal.deadline,p.deadline);assert.equal(tasksFor(s,'2026-12-14').find(x=>x.id==='pushups').title,'Flexões · 1 × 5');assert.equal(tasksFor(s,'2026-12-18').find(x=>x.id==='pushups').title,'Flexões · 2 × 5');assert.equal(Object.keys(s.checks).length,0);
});
test('retorno pode redistribuir preservando prazo',()=>{let s=initialState(monday);s.vacation={start:monday};assert.equal(finishVacation(s,returnProposal(s,'2026-12-14'),'redistribute').goal.deadline,s.goal.deadline);});
test('pausa seletiva preserva o histórico e não estende prazo ao pausar somente treino',()=>{
 const active=startVacation(initialState(monday),['workout'],monday);
 assert.equal(tasksFor(active,monday).some(task=>task.group==='estudos'),true);
 assert.equal(tasksFor(active,monday).some(task=>task.id==='abs'),false);
 const plan=returnProposal(active,'2026-12-14');
 const returned=finishVacation(active,plan,'extend');
 assert.equal(returned.goal.deadline,active.goal.deadline);
 assert.equal(tasksFor(returned,monday).some(task=>task.id==='abs'),false);
 assert.equal(tasksFor(returned,'2026-12-14').find(task=>task.group==='estudos').time,'30 min');
});
test('imprevisto exige transformação explícita e pausa o estudo do dia',()=>{const s=initialState(monday),next=approveUnexpected(s,monday,'Compromisso','extend');assert.equal(s.events.length,0);assert.equal(next.events.length,1);assert.equal(tasksFor(next,monday).filter(x=>x.group==='estudos').length,0);assert.equal(tasksFor(next,'2026-12-08').filter(x=>x.id==='pushups').length,0);});
test('conteúdos redistribuídos podem avançar mais de uma unidade por dia',()=>{let s=initialState(monday);s.goal.deadline=monday;const t=tasksFor(s,monday).find(x=>x.group==='estudos');s=toggleTask(s,t,monday);assert.equal(tasksFor(s,monday).filter(x=>x.group==='estudos').length,2);assert.equal(studyPlan(s,monday).remaining,11);});
test('dias úteis e fim de prazo',()=>{assert.equal(weekdays('2026-12-07','2026-12-13'),5);const s=initialState(monday);s.goal.deadline='2026-12-01';assert.equal(studyPlan(s,monday).overdue,true);});
