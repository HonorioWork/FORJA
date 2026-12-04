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
