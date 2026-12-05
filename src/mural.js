import {dateOf, tasksFor} from './domain.js';
import {datesFor, validCalendarDate} from './calendar.js';

const esc = text => String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function printOptions(fields) {
  if (!['A4','A3'].includes(fields.paper) || !validCalendarDate(fields.date)) throw Error('Escolha o papel e uma data válida.');
  return {paper:fields.paper,date:fields.date,hideGoal:fields.hideGoal==='on',hideHealth:fields.hideHealth==='on',hideChecks:fields.hideChecks==='on'};
}

export function muralPanel(date) {
  return `<section class="panel" id="mural-options"><h2>Mural semanal</h2><form id="mural-form"><label>Semana (escolha um dia)<input name="date" type="date" value="${esc(date)}" required></label><label>Papel<select name="paper"><option>A4</option><option>A3</option></select></label><label class="inline"><input type="checkbox" name="hideGoal"> Ocultar objetivo e atividades de estudo</label><label class="inline"><input type="checkbox" name="hideHealth"> Ocultar atividades de saúde</label><label class="inline"><input type="checkbox" name="hideChecks"> Ocultar marcações registradas</label><button class="secondary">Imprimir ou salvar como PDF</button></form><p class="subtle">Formato preto e branco. Confirme o tamanho do papel na janela de impressão.</p></section>`;
}

export function printMural(state, options) {
  const days = datesFor('week',options.date);
  const format = new Intl.DateTimeFormat('pt-BR',{weekday:'long',day:'numeric',month:'numeric'});
  const sections = days.map(day=>{
    const tasks = tasksFor(state,day).filter(task=>task.kind!=='medication'&&!(options.hideHealth&&['saude','sono','higiene'].includes(task.group))&&!(options.hideGoal&&task.group==='estudos'));
    return `<section class="mural-day"><h3>${esc(format.format(dateOf(day)))}</h3>${tasks.length?`<ul>${tasks.map(task=>{
      const done = !options.hideChecks && state.checks[`${day}:${task.id}`]?.done;
      return `<li>${done?'☑':'☐'} ${esc(task.time)} · ${esc(task.title)}</li>`;
    }).join('')}</ul>`:'<p>Sem atividades para exibir.</p>'}</section>`;
  }).join('');
  return `<section class="print-only"><h1>FORJA — Meu mural semanal</h1>${options.hideGoal?'':`<p>Objetivo: ${esc(state.goal.title)}</p>`}<div class="mural-grid">${sections}</div></section>`;
}
