import {test} from 'node:test';import assert from 'node:assert/strict';
import {createGateway,validateAnswer} from '../infra/ai/gateway.mjs';
import {createModelProvider,observedLanguageMix} from '../infra/ai/providers.mjs';
test('AI rejects invalid response schema and executable fields',()=>{assert.throws(()=>validateAnswer({text:'ok',sql:'delete'}));assert.throws(()=>validateAnswer({text:'x'.repeat(4001)}));assert.deepEqual(validateAnswer({text:'Olá'}).actions,[]);});
test('gateway checks origin, session and explicit consent before generating',async()=>{
 let calls=0;const server=createGateway({origin:'https://forja.test',authenticate:async token=>token==='valid'?{id:'a'}:null,generate:async()=>{calls++;return {text:'Teste'};}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url=`http://127.0.0.1:${server.address().port}/answer`;
 const send=(body,origin='https://forja.test',token='valid')=>fetch(url,{method:'POST',headers:{origin,authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)});
 try{assert.equal((await send({question:'oi',consent:true},'https://evil.test')).status,403);assert.equal((await send({question:'oi',consent:true},undefined,'invalid')).status,401);assert.equal((await send({question:'oi',consent:false})).status,400);assert.equal((await send({question:'oi',consent:true,metrics:{diary:'x'}})).status,400);assert.equal((await send({question:'oi',consent:true,context:[{role:'system',text:'x'}]})).status,400);assert.equal(calls,0);assert.equal((await send({question:'oi',consent:true,metrics:{studyMinutes:25},context:[{role:'user',text:'a'}]})).status,200);assert.equal(calls,1);}finally{await new Promise(resolve=>server.close(resolve));}
});

test('llama.cpp requests stay on loopback and use private model auth',async()=>{
 assert.throws(()=>createModelProvider({engine:'llama.cpp',url:'http://other.example/v1/chat/completions'}),/loopback/);
 const provider=createModelProvider({engine:'llama.cpp',apiKey:'synthetic',request:async(url,options)=>{
  assert.equal(url.hostname,'127.0.0.1');assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer synthetic');
  assert.match(JSON.parse(options.body).messages[0].content,/minutos de estudo: 25/);
  return new Response(JSON.stringify({choices:[{message:{content:'<think>privado</think>Pratique uma função simples.'}}]}));
 }});
 assert.deepEqual(await provider.generate('Como estudar?',{metrics:{studyMinutes:25}}),{text:'Pratique uma função simples.'});
});

test('language guard rejects observed code switching but allows technical names and code',()=>{
 assert.equal(observedLanguageMix('Escreva um exemplo para someone new.'),true);
 assert.equal(observedLanguageMix('A resposta é: 中文.'),true);
 assert.equal(observedLanguageMix("A study is not just about knowledge, it's about the journey of learning."),true);
 assert.equal(observedLanguageMix('Para organizar tus tarefas, lists your tasks.'),true);
 assert.equal(observedLanguageMix('Pratique com uma função small.'),true);
 assert.equal(observedLanguageMix('Pratique JavaScript e teste um `button` com Playwright.'),false);
});
