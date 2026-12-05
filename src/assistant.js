import {dayKey,studyPlan,motivation,tasksFor} from './domain.js';
import {deepSeekModel,validContext,validMetrics} from './ai-contract.js';
import {latestFriday,weeklyReport} from './reports.js';
import {activeCourse,journey} from './journey.js';
import {nextRoutineTasks,routineMetrics} from './routine-views.js';
import {routineFor} from './routine-plan.js';
// Contrato substituível por um provider RAG; nenhuma chamada de modelo neste piloto.
export const localAssistant={
  id:'local-rules-v1',
  async answer(question,state){
    const q=question.toLocaleLowerCase('pt-BR'); const plan=studyPlan(state);
    let text=motivation(); let rule='motivacao-diaria';
    if(/progresso|relat[oó]rio|semana passada/.test(q)){
      const metrics=profileMetrics(state);rule='progresso-registrado';
      const today=dayKey(new Date(),state.timeZone??'America/Sao_Paulo');
      const routine=routineMetrics(state,latestFriday(today),true);
      const extra=routine?` Trabalho e projetos: ${routine.work} minutos registrados. Treinos: ${routine.workouts} dias. Sono: ${routine.sleep===null?'sem registro':routine.sleep+' minutos por noite em média'}.`:'';
      text=`Na última semana fechada na sexta-feira, você registrou ${metrics.tasksDone} conclusões em ${metrics.tasksRecorded} marcações e ${metrics.studyMinutes} minutos de estudo.${extra}`;
    }
    else if(/estud|javascript|prazo|objetivo/.test(q)){
      const course=journey(state).track&&activeCourse(state);rule='plano-estudo';
      text=course?`Seu curso ativo é ${course.title}, com prazo em ${state.goal.deadline}. Comece por um módulo ou uma sessão de 25 minutos.`:`Seu objetivo ativo é ${state.goal.title}. Restam ${plan.remaining} conteúdos em ${plan.days} dias úteis até ${state.goal.deadline}. ${plan.overdue?'O prazo passou; revise-o em Perfil.':`Distribuição sugerida: até ${plan.perDay} conteúdo(s) por dia útil.`}`;
    }
    else if(/férias|ferias|pausa|cans/.test(q)){rule='pausa';text='Ative as férias em Perfil. Ao retornar, você escolhe estender o prazo ou redistribuir os conteúdos. Os três primeiros dias úteis têm carga reduzida. Nenhum treino ou sono vira dívida.';}
    else if(/saúde|saude|dor|dieta|sono|treino/.test(q)){rule='limite-saude';text='Posso organizar as metas que você definiu: sono 00h–08h e treino seg/qua/sex. Não avalio sintomas nem prescrevo treino ou dieta. Ajuste suas metas às suas necessidades com orientação profissional.';}
    else if(/reorganiz|rotina|tarefa|agenda|próxima|pendente|planejamento/.test(q)){
      rule='reorganizar-rotina';
      const now=new Date(),timeZone=state.timeZone??'America/Sao_Paulo',date=dayKey(now,timeZone);
      const time=new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
      if(routineFor(state,date)){
       const next=nextRoutineTasks(state,date,/planejamento|agenda/.test(q)?'00:00':time);
       const pending=tasksFor(state,date).filter(task=>task.kind!=='medication'&&!state.checks[`${date}:${task.id}`]?.done).length;
       text=`Há ${pending} atividades pendentes hoje. ${next.length?next.map(task=>`${task.time}: ${task.title}`).join('; ')+'.':'Você não tem atividades pendentes com início a partir deste horário.'} Para reorganizar, preserve o descanso e revise a proposta em Rotina.`;
      }else text='Escolha uma tarefa essencial para hoje, preserve refeições e descanso e use Rotina → A vida aconteceu? para revisar mudanças antes de aprová-las.';
    }
    return {text,rule,sources:[],provider:this.id};
  }
};

export function gatewayUrl(value) {
  try {
    const url=new URL(value);
    return url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname==='/answer'?url.href:null;
  } catch {return null;}
}

export function profileMetrics(state) {
 const date=new Intl.DateTimeFormat('sv-SE',{timeZone:state.timeZone??'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const summary=weeklyReport(state,latestFriday(date)).current;
 const active=activeCourse(state);
 return {tasksDone:Math.min(1000,summary.completed),tasksRecorded:Math.min(1000,summary.recorded),studyMinutes:Math.min(10080,summary.studyMinutes),modulesDone:Math.min(100,journey(state).plans?.[active?.id]?.done?.length??0),vacation:!!state.vacation};
}

export async function gatewayStatus(endpoint,request=fetch) {
 const url=gatewayUrl(endpoint);
 if(!url)return {available:false};
 try {
  const response=await request(new URL('/status',url),{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(4500)});
  const body=await response.json();
  if(response.ok&&body.available===true&&body.model===deepSeekModel&&['ollama','llama.cpp'].includes(body.engine))return body;
 } catch { /* The model is not reachable. */ }
 return {available:false};
}

export async function answerQuestion({question,state,consent,metrics,context,endpoint,getAccessToken,request=fetch,signal}) {
  const url=gatewayUrl(endpoint);
  if(!url||consent!==true)return localAssistant.answer(question,state);
  try {
    const accessToken=await getAccessToken();
    if(!accessToken)throw Error('Sessão indisponível');
    signal?.throwIfAborted();
    const timeout=AbortSignal.timeout(95000);
    const response=await request(url,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',signal:signal?AbortSignal.any([signal,timeout]):timeout,headers:{'Content-Type':'application/json',Authorization:`Bearer ${accessToken}`},body:JSON.stringify({question,consent:true,metrics:validMetrics(metrics)?metrics:undefined,context:validContext(context)?context:undefined})});
    if(!response.ok)throw Error('Gateway indisponível');
    const result=await response.json();
    if(typeof result?.text!=='string'||!result.text.trim()||result.text.length>4000||result.provider!=='self-hosted-experimental'||result.model!==deepSeekModel||!['ollama','llama.cpp'].includes(result.engine)||!Array.isArray(result.actions)||result.actions.length||!Array.isArray(result.sources)||result.sources.length)throw Error('Resposta inválida');
    return {text:result.text,provider:result.provider,model:result.model,engine:result.engine,rule:'Modelo experimental',sources:[]};
  } catch {
    signal?.throwIfAborted();
    const fallback=await localAssistant.answer(question,state);
    return {...fallback,unavailable:true,text:`Servidor experimental indisponível. ${fallback.text}`};
  }
}
