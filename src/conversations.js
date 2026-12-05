import {deepSeekLabel,deepSeekModel} from './ai-contract.js';

const maxChats=8;
const maxMessages=16;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function readChats(rows) {
 if(!Array.isArray(rows))return [];
 return rows.slice(0,maxChats).filter(row=>row&&typeof row.id==='string'&&Array.isArray(row.messages)).map(row=>({
  id:row.id,title:String(row.title??'Nova conversa').slice(0,60),
  messages:row.messages.slice(-maxMessages).filter(item=>item&&['user','assistant'].includes(item.role)&&typeof item.text==='string').map(item=>({role:item.role,text:item.text.slice(0,1200),model:item.model===deepSeekModel?deepSeekModel:null,engine:['ollama','llama.cpp'].includes(item.engine)?item.engine:null}))
 }));
}

export function appendExchange(chats,id,question,reply) {
 const chat=chats.find(item=>item.id===id);
 const current={id,title:chat?.title??question.slice(0,60),messages:[...(chat?.messages??[]),{role:'user',text:question},{role:'assistant',text:reply.text,model:reply.model,engine:reply.engine}].slice(-maxMessages)};
 const all=[current,...chats.filter(item=>item.id!==id)];
 return readChats(all);
}

export function priorContext(chat) {
 return chat?.messages.slice(-2).map(({role,text})=>({role,text:text.slice(0,320)}))??[];
}

export function conversationPanel({chats,id,running,status,endpoint,persisted}) {
 const messages=chats.find(chat=>chat.id===id)?.messages??[];
 const server=endpoint?new URL(endpoint).hostname:null;
 const selected=messages.length>0;
 return `<div class="page-heading"><h1>Forja <em>IA</em></h1></div>
 <section class="panel assistant-panel"><div class="section-head"><span role="status" class="badge">${esc(status)}</span><button class="secondary" data-ai="new" ${running?'disabled':''}>Nova conversa</button></div>
 <div class="conversation-layout"><div class="conversation-list"><h2>Conversas</h2>${chats.length?chats.map(chat=>`<button class="quiet" data-chat="${esc(chat.id)}" aria-pressed="${chat.id===id}" ${running?'disabled':''}>${esc(chat.title)}</button>`).join(''):'<p class="subtle">Nenhuma conversa salva.</p>'}</div>
 <div class="conversation-main">${selected?`<button class="quiet" data-ai="delete" ${running?'disabled':''}>Excluir conversa</button>`:''}
 <div role="log" aria-label="Mensagens" class="conversation-log">${messages.map(item=>`<article class="conversation-message"><small>${item.role==='user'?'Você':item.model?`${deepSeekLabel} (${esc(item.engine)})`:'Regras locais FORJA'}</small><p>${esc(item.text)}</p></article>`).join('')||'<p>Pergunte sobre sua rotina, seus estudos ou o progresso da semana.</p>'}</div>
 ${running?`<div role="status"><p>Preparando resposta…</p><button class="secondary" data-ai="stop">Interromper geração</button></div>`:`<form id="assistant-form"><label>Sua mensagem<textarea name="question" rows="3" maxlength="1000" required></textarea></label>${server?`<label class="inline"><input type="checkbox" name="aiConsent"> Usar DeepSeek para esta mensagem e os dois trechos anteriores. Evite dados pessoais.</label><label class="inline"><input type="checkbox" name="aiMetrics"> Incluir contagens de tarefas, estudo, módulos e férias. O diário e os anexos ficam privados.</label>`:''}<button class="primary">Enviar mensagem</button></form>`}</div></div>
 <details><summary>Conexão e privacidade</summary><p>${server?`Servidor configurado para este aplicativo: ${esc(server)}. Sem autorização por mensagem, as respostas usam regras locais.`:'Modo local. O DeepSeek exige servidor HTTPS configurado e conta conectada.'}</p>${server?'<button class="quiet" data-ai="status">Verificar servidor</button>':''}<p>${persisted?'O histórico pode ser salvo na sua conta.':'O histórico desta sessão fica temporariamente nesta tela.'}</p><p>As respostas não alteram tarefas nem fazem diagnósticos.</p></details></section>`;
}
