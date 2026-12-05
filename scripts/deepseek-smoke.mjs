import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import {freemem} from 'node:os';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rmdir,unlink,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {createGateway} from '../infra/ai/gateway.mjs';
import {createModelProvider} from '../infra/ai/providers.mjs';

const [binary,model,...questions]=process.argv.slice(2);
if(!questions.length)questions.push('Em português, sugira uma atividade curta para começar a estudar hoje.');
if(!binary||!model)throw Error('Informe o executável llama-server e o GGUF verificado.');
if(freemem()<2.5*1024**3)throw Error('São necessários ao menos 2,5 GiB livres para iniciar o teste.');
const listener=createServer();
await new Promise((resolve,reject)=>listener.once('error',reject).listen(0,'127.0.0.1',resolve));
const port=listener.address().port;
await new Promise(resolve=>listener.close(resolve));
const before=freemem();
const started=performance.now();
let stderr='';
let childError;
const apiKey=randomBytes(32).toString('hex');
const temp=await mkdtemp(join(tmpdir(),'forja-model-'));
const keyFile=join(temp,'key');
await writeFile(keyFile,apiKey,{mode:0o600,flag:'wx'});
const child=spawn(binary,['-m',model,'--alias','deepseek-r1:1.5b','--api-key-file',keyFile,'--cors-origins','https://forja.invalid','--no-cors-credentials','--host','127.0.0.1','--port',String(port),'-t','2','-tb','2','-c','1024','-np','1','-ngl','0','--cache-ram','0','--no-ui','--no-warmup','--reasoning-budget','96'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
child.on('error',error=>{childError=error;});
child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-3000);});
const provider=createModelProvider({engine:'llama.cpp',apiKey,url:`http://127.0.0.1:${port}/v1/chat/completions`,request:async(url,options)=>{
 const response=await fetch(url,options);
 if(process.env.FORJA_SMOKE_DIAG==='1'&&options?.method==='POST'){
  const body=await response.clone().json();
  const choice=body.choices?.[0];
  console.error(JSON.stringify({code:response.status,reason:choice?.finish_reason,content:choice?.message?.content,reasoningLength:choice?.message?.reasoning_content?.length}));
 }
 return response;
}});
const origin='https://forja.test';
const gateway=createGateway({origin,authenticate:async token=>token==='smoke'?{id:'test'}:null,...provider});
try {
 let available=false;
 for(let i=0;i<60;i++){
  if(childError)throw childError;
  if(child.exitCode!==null)throw Error(`llama-server saiu (${child.exitCode}): ${stderr}`);
  available=await provider.status().catch(()=>false);
  if(available)break;
  await wait(750);
 }
 assert.ok(available,'O modelo não ficou disponível.');
 const noKey=await fetch(`http://127.0.0.1:${port}/v1/chat/completions`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});
 assert.equal(noKey.status,401,'A geração deve exigir a chave local do motor.');
 const loadSeconds=(performance.now()-started)/1000;
 await new Promise((resolve,reject)=>gateway.once('error',reject).listen(0,'127.0.0.1',resolve));
 const address=`http://127.0.0.1:${gateway.address().port}`;
 const results=[];
 for(const question of questions){
  const call=performance.now();
  const metrics=/progresso/i.test(question)?{studyMinutes:25,vacation:false}:undefined;
  const response=await fetch(`${address}/answer`,{method:'POST',signal:AbortSignal.timeout(95000),headers:{Origin:origin,Authorization:'Bearer smoke','Content-Type':'application/json'},body:JSON.stringify({consent:true,question,metrics})});
  const answer=await response.json();
  if(response.ok){
   assert.equal(answer.model,'deepseek-r1:1.5b');
   assert.notEqual(answer.text.trim().toLowerCase(),question.trim().toLowerCase(),'O modelo repetiu a pergunta sem responder.');
  }
  results.push({question,status:response.status,answerSeconds:(performance.now()-call)/1000,answer:answer.text??answer.error});
 }
 console.log(JSON.stringify({engine:'llama.cpp',model:'deepseek-r1:1.5b',loadSeconds,systemMemoryDeltaMiB:Math.round((before-freemem())/1024**2),results,session:'synthetic'},null,2));
 assert.ok(results.some(result=>result.status===200),'Nenhuma resposta do modelo foi aceita.');
}finally{
 if(gateway.listening)await new Promise(resolve=>gateway.close(resolve));
 if(child.exitCode===null)child.kill();
 await unlink(keyFile);
 await rmdir(temp);
}
