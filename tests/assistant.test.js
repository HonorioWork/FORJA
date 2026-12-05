import test from 'node:test';
import assert from 'node:assert/strict';
import {answerQuestion,gatewayUrl,profileMetrics} from '../src/assistant.js';
import {appendExchange,priorContext,conversationPanel} from '../src/conversations.js';
import {initialState} from '../src/domain.js';

test('gateway requires consent, omits profile data and rejects unexpected actions',async()=>{
 const state=initialState();state.diary=[{text:'privado'}];
 let calls=0;
 const options={state,question:'Como estudar?',endpoint:'https://ai.example/answer',getAccessToken:async()=> 'test-token',request:async(url,request)=>{
  calls++;
  assert.deepEqual(JSON.parse(request.body),{question:'Como estudar?',consent:true});
  assert.equal(request.redirect,'error');
  return new Response(JSON.stringify({provider:'self-hosted-experimental',model:'deepseek-r1:1.5b',engine:'llama.cpp',text:'texto',actions:['sql'],sources:[]}));
 }};
 assert.equal((await answerQuestion(options)).provider,'local-rules-v1');
 assert.equal(calls,0);
 assert.match((await answerQuestion({...options,consent:true})).text,/indisponível/);
 assert.equal(calls,1);
 assert.equal(gatewayUrl('https://a:b@ai.example/answer'),null);
});

test('chat history escapes markup, sends at most two short turns and cancellation is explicit',async()=>{
 const state=initialState();state.diary=[{text:'segredo'}];state.name='Nome privado';
 assert.doesNotMatch(JSON.stringify(profileMetrics(state)),/segredo|Nome privado/);
 const rows=appendExchange([],'chat','<script>'+ 'a'.repeat(360),{text:'Resposta',provider:'local-rules-v1'});
 assert.deepEqual(priorContext(rows[0]).map(item=>[item.role,item.text.length]),[['user',320],['assistant',8]]);
 assert.match(conversationPanel({chats:rows,id:'chat',status:'Local'}),/&lt;script&gt;/);
 const controller=new AbortController();controller.abort();
 await assert.rejects(answerQuestion({state,question:'Teste',endpoint:'https://ai.example/answer',consent:true,getAccessToken:async()=> 'test',signal:controller.signal,request:()=>assert.fail()}),{name:'AbortError'});
});
