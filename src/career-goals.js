import {validCalendarDate} from './calendar.js';

export function addCareerGoal(state,title,deadline) {
 const name=String(title??'').trim();
 if(!name||name.length>160||!validCalendarDate(deadline))throw Error('Informe um objetivo e um prazo válido.');
 const goals=state.careerGoals??[];
 if(goals.length>=100)throw Error('Limite de 100 metas profissionais.');
 return {...state,careerGoals:[...goals,{id:crypto.randomUUID(),title:name,deadline,done:false}]};
}

export function completeCareerGoal(state,id,done) {
 if(!(state.careerGoals??[]).some(goal=>goal.id===id))throw Error('Meta profissional não encontrada.');
 return {...state,careerGoals:state.careerGoals.map(goal=>goal.id===id?{...goal,done}:goal)};
}

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function careerGoalPanel(state) {
 return `<section class="panel"><h2>Metas profissionais</h2><form id="career-goal"><label>Objetivo<input name="title" maxlength="160" required></label><label>Prazo<input type="date" name="deadline" required></label><button class="secondary">Adicionar meta</button></form>${(state.careerGoals??[]).map(goal=>`<label class="task"><input type="checkbox" data-career-goal="${esc(goal.id)}" ${goal.done?'checked':''}><span><strong>${esc(goal.title)}</strong><small>Até ${esc(goal.deadline)}</small></span></label>`).join('')||'<p>Nenhuma meta profissional cadastrada.</p>'}</section>`;
}
