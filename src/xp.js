const levels=[[0,'Aprendiz'],[500,'Discípulo'],[1500,'Estrategista'],[3000,'Especialista'],[5000,'Mestre'],[10000,'Forjador'],[20000,'Lendário'],[50000,'Ascendente']];
const labels={task:'Tarefa',study:'Estudo diário',workout:'Treino programado',module:'Módulo',course:'Curso',track:'Formação',week:'Meta semanal'};

export function xpLevel(total) { return levels.findLast(([minimum])=>total>=minimum)?.[1]??'Aprendiz'; }

export async function loadXp(client,userId) {
  const [total,history]=await Promise.all([client.rpc('forja_xp_total'),client.from('forja_xp').select('kind,points,recorded_at').eq('user_id',userId).order('recorded_at',{ascending:false}).limit(15)]);
  if (total.error||history.error) throw total.error??history.error;
  return {total:Number(total.data),history:history.data};
}

export function xpPanel(result) {
  if (!result) return '<section class="panel"><h2>Evolução e XP</h2><p>Consulte o XP em uma conta conectada.</p></section>';
  return `<section class="panel"><h2>Evolução e XP</h2><p>${xpLevel(result.total)} · ${result.total} XP</p><p class="subtle">Meta semanal: cinco dias úteis com estudo marcado. Férias e desmarcações não descontam XP.</p>${result.history.length?`<ul>${result.history.map(row=>`<li>${labels[row.kind]??'Conquista'} · +${Number(row.points)} XP · ${new Date(row.recorded_at).toLocaleDateString('pt-BR')}</li>`).join('')}</ul>`:'<p>Você ainda não recebeu XP.</p>'}</section>`;
}
