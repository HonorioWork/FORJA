import {studyPlan,motivation} from './domain.js';
// Contrato substituível por um provider RAG; nenhuma chamada de modelo neste piloto.
export const localAssistant={
  id:'local-rules-v1',
  async answer(question,state){
    const q=question.toLocaleLowerCase('pt-BR'); const plan=studyPlan(state);
    let text=motivation(); let rule='motivacao-diaria';
    if(/estud|javascript|prazo|objetivo/.test(q)){rule='plano-estudo';text=`Seu objetivo ativo é ${state.goal.title}. Restam ${plan.remaining} conteúdos em ${plan.days} dias úteis até ${state.goal.deadline}. ${plan.overdue?'O prazo passou; revise-o em Perfil.':`Distribuição sugerida: até ${plan.perDay} conteúdo(s) por dia útil, respeitando sua disponibilidade.`}`;}
    else if(/férias|ferias|pausa|cans/.test(q)){rule='pausa';text='Ative as férias em Perfil. Ao retornar, você escolhe estender o prazo ou redistribuir os conteúdos. Os três primeiros dias úteis têm carga reduzida. Nenhum treino ou sono vira dívida.';}
    else if(/saúde|saude|dor|dieta|sono|treino/.test(q)){rule='limite-saude';text='Posso organizar as metas que você definiu: sono 00h–08h e treino seg/qua/sex. Não avalio sintomas nem prescrevo treino ou dieta. Ajuste suas metas às suas necessidades com orientação profissional.';}
    return {text,rule,sources:[],provider:this.id};
  }
};

export function gatewayUrl(value) {
  try {
    const url=new URL(value);
    return url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname==='/answer'?url.href:null;
  } catch {return null;}
}

export async function answerQuestion({question,state,consent,endpoint,getAccessToken,request=fetch}) {
  const url=gatewayUrl(endpoint);
  if(!url||consent!==true)return localAssistant.answer(question,state);
  try {
    const accessToken=await getAccessToken();
    if(!accessToken)throw Error('Sessão indisponível');
    const response=await request(url,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(48000),headers:{'Content-Type':'application/json',Authorization:`Bearer ${accessToken}`},body:JSON.stringify({question,consent:true})});
    if(!response.ok)throw Error('Gateway indisponível');
    const result=await response.json();
    if(typeof result?.text!=='string'||!result.text.trim()||result.text.length>4000||result.provider!=='self-hosted-experimental'||!Array.isArray(result.actions)||result.actions.length||!Array.isArray(result.sources)||result.sources.length)throw Error('Resposta inválida');
    return {text:result.text,provider:result.provider,rule:'Modelo experimental',sources:[]};
  } catch {
    const fallback=await localAssistant.answer(question,state);
    return {...fallback,text:`Servidor experimental indisponível. ${fallback.text}`};
  }
}
