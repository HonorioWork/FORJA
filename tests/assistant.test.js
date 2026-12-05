import test from 'node:test';
import assert from 'node:assert/strict';
import {answerQuestion,gatewayUrl} from '../src/assistant.js';
import {initialState} from '../src/domain.js';

test('gateway requires consent, omits profile data and rejects unexpected actions',async()=>{
 const state=initialState();state.diary=[{text:'privado'}];
 let calls=0;
 const options={state,question:'Como estudar?',endpoint:'https://ai.example/answer',getAccessToken:async()=> 'test-token',request:async(url,request)=>{
  calls++;
  assert.deepEqual(JSON.parse(request.body),{question:'Como estudar?',consent:true});
  assert.equal(request.redirect,'error');
  return new Response(JSON.stringify({provider:'self-hosted-experimental',text:'texto',actions:['sql'],sources:[]}));
 }};
 assert.equal((await answerQuestion(options)).provider,'local-rules-v1');
 assert.equal(calls,0);
 assert.match((await answerQuestion({...options,consent:true})).text,/indisponível/);
 assert.equal(calls,1);
 assert.equal(gatewayUrl('https://a:b@ai.example/answer'),null);
});
