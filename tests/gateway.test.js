import {test} from 'node:test';import assert from 'node:assert/strict';
import {createGateway,validateAnswer} from '../infra/ai/gateway.mjs';
test('AI rejects invalid response schema and executable fields',()=>{assert.throws(()=>validateAnswer({text:'ok',sql:'delete'}));assert.throws(()=>validateAnswer({text:'x'.repeat(4001)}));assert.deepEqual(validateAnswer({text:'Olá'}).actions,[]);});
test('gateway checks origin, session and explicit consent before generating',async()=>{
 let calls=0;const server=createGateway({origin:'https://forja.test',authenticate:async token=>token==='valid'?{id:'a'}:null,generate:async()=>{calls++;return {text:'Teste'};}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const url=`http://127.0.0.1:${server.address().port}/answer`;
 const send=(body,origin='https://forja.test',token='valid')=>fetch(url,{method:'POST',headers:{origin,authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)});
 try{assert.equal((await send({question:'oi',consent:true},'https://evil.test')).status,403);assert.equal((await send({question:'oi',consent:true},undefined,'invalid')).status,401);assert.equal((await send({question:'oi',consent:false})).status,400);assert.equal(calls,0);assert.equal((await send({question:'oi',consent:true})).status,200);assert.equal(calls,1);}finally{await new Promise(resolve=>server.close(resolve));}
});
