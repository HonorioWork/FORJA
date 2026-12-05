import {filterApplications, statuses} from './journey.js';

const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusOptions=selected=>statuses.map(status=>`<option ${status===selected?'selected':''}>${esc(status)}</option>`).join('');

export function careerPanel(state,{status='',query='',editId=null}={}) {
 const rows=filterApplications(state,status,query);
 const selected=filterApplications(state).find(row=>row.id===editId);
 const field=(name,label,max,required=false)=>`<label>${label}<input name="${name}" maxlength="${max}" value="${esc(selected?.[name])}" ${required?'required':''}></label>`;
 return `<section class="panel"><h2>Carreira</h2>
 <form id="career-filter"><label>Buscar por empresa ou cargo<input name="query" value="${esc(query)}" maxlength="160"></label><label>Filtrar por situação<select name="status"><option value="">Todas</option>${statusOptions(status)}</select></label><button class="quiet">Filtrar</button></form>
 <form id="career-add"><h3>${selected?'Editar oportunidade':'Nova oportunidade'}</h3>
 ${field('company','Empresa',160,true)}${field('role','Cargo',160,true)}<label>Link da oportunidade<input name="link" type="url" value="${esc(selected?.link)}"></label>
 ${field('salary','Salário ou faixa',200)}<label>Modalidade<select name="modality">${['Remoto','Híbrido','Presencial'].map(value=>`<option ${value===selected?.modality?'selected':''}>${value}</option>`).join('')}</select></label>
 ${field('location','Localização',200)}<label>Data<input name="date" type="date" value="${esc(selected?.date)}"></label>${field('nextStep','Próxima etapa',200)}
 <label>Observações<textarea name="notes" maxlength="4000">${esc(selected?.notes)}</textarea></label><button class="secondary">${selected?'Salvar alterações':'Adicionar oportunidade'}</button>
 ${selected?'<button type="button" class="quiet" data-action="career-cancel">Cancelar edição</button>':''}</form>
 ${rows.map(row=>`<article><h3>${esc(row.company)} · ${esc(row.role)}</h3><small>${esc(row.date)} · ${row.history.length} alterações de situação</small>
 <p>${esc(row.salary)} · ${esc(row.modality)} · ${esc(row.location)}</p><p>Próxima etapa: ${esc(row.nextStep)}</p><p>${esc(row.notes)}</p>
 <details><summary>Histórico</summary>${row.history.map(item=>`<p>${esc(item.date)}: ${esc(item.from)} → ${esc(item.to)}</p>`).join('')}</details>
 <label>Situação<select data-application="${esc(row.id)}">${statusOptions(row.status)}</select></label>
 ${/^https:\/\//i.test(row.link)?`<a href="${esc(row.link)}" target="_blank" rel="noopener noreferrer">Abrir oportunidade</a>`:''}
 <button class="quiet" data-career-edit="${esc(row.id)}">Editar oportunidade</button></article>`).join('')||'<p>Nenhuma oportunidade corresponde ao filtro.</p>'}</section>`;
}
