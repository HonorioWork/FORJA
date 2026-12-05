import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {deepSeekModel, validContext, validMetrics} from '../../src/ai-contract.js';
import {createModelProvider} from './providers.mjs';

export function validateAnswer(value){if(!value||typeof value.text!=='string'||!value.text.trim()||value.text.length>4000||Object.keys(value).some(k=>k!=='text'))throw Error('Resposta fora do esquema.');return {text:value.text.trim(),provider:'self-hosted-experimental',sources:[],actions:[]};}
export function createGateway({origin,authenticate,generate,status,engine,now=Date.now}){
 if(!/^https:\/\//.test(origin))throw Error('Origem HTTPS obrigatória.');
 const limits=new Map();let active=false;
 return createServer(async(req,res)=>{
  const reply=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin',...(req.headers.origin===origin?{'Access-Control-Allow-Origin':origin}:{})});res.end(JSON.stringify(body));};
  if(req.headers.origin!==origin)return reply(403,{error:'Origem não permitida.'});
  if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Authorization, Content-Type','Vary':'Origin'});return res.end();}
  if(req.method==='GET'&&req.url==='/status'){
   let available=false;
   try {available=await status?.()===true;} catch { /* The engine is not reachable. */ }
   return reply(available?200:503,{available,model:deepSeekModel,engine});
  }
  if(req.method!=='POST'||req.url!=='/answer')return reply(404,{error:'Recurso indisponível.'});
  if(!req.headers.authorization?.startsWith('Bearer '))return reply(401,{error:'Sessão necessária.'});
  if(!req.headers['content-type']?.startsWith('application/json'))return reply(415,{error:'JSON necessário.'});
  try{
   const user=await authenticate(req.headers.authorization.slice(7));if(!user?.id)return reply(401,{error:'Sessão inválida.'});
   const time=now();for(const [id,item] of limits)if(time-item.start>=60000)limits.delete(id);
   const count=limits.get(user.id)??{start:time,count:0};if(count.count>=5||limits.size>=10000)return reply(429,{error:'Aguarde antes de tentar novamente.'});count.count++;limits.set(user.id,count);
   let size=0;
   const chunks=[];
   for await(const chunk of req){size+=chunk.length;if(size>8192)return reply(413,{error:'Mensagem muito longa.'});chunks.push(chunk);}
   let input;try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return reply(400,{error:'JSON inválido.'});}
   if(input?.consent!==true||typeof input.question!=='string'||!input.question.trim()||input.question.length>1000||!validMetrics(input.metrics)||!validContext(input.context)||Object.keys(input).some(k=>!['consent','question','metrics','context'].includes(k)))return reply(400,{error:'Pergunta, consentimento ou contexto inválidos.'});
   if(active)return reply(503,{error:'Modelo ocupado. Use as regras locais.'});
   active=true;
   const controller=new AbortController();
   const cancel=()=>controller.abort();
   res.once('close',cancel);
   try{
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(90000)]);
    const result=validateAnswer(await generate(input.question,{signal,context:input.context,metrics:input.metrics}));
    if(!res.destroyed)reply(200,{...result,model:deepSeekModel,engine});
   }finally{res.off('close',cancel);active=false;}
  }catch{if(!res.destroyed)reply(503,{error:'IA indisponível. As regras locais continuam disponíveis.'});}
 });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {createClient}=await import('@supabase/supabase-js');
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
 if(!url?.startsWith('https://')||!key?.startsWith('sb_publishable_'))throw Error('Configure URL e chave pública do projeto.');
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const engine=process.env.MODEL_ENGINE??'ollama';
 const secretPath=process.env.MODEL_API_KEY_FILE??(process.env.CREDENTIALS_DIRECTORY&&join(process.env.CREDENTIALS_DIRECTORY,'forja-model.token'));
 const apiKey=engine==='llama.cpp'&&secretPath?(await readFile(secretPath,'utf8')).trim():undefined;
 if(engine==='llama.cpp'&&(!apiKey||!/^[a-f0-9]{64}$/.test(apiKey)))throw Error('Configure a chave privada do serviço de modelo.');
 const provider=createModelProvider({engine,url:process.env.MODEL_URL,apiKey});
 const server=createGateway({origin:process.env.FORJA_ORIGIN,authenticate:async token=>{const {data,error}=await client.auth.getUser(token);return error?null:data.user;},...provider});
 server.requestTimeout=10000;server.headersTimeout=10000;server.maxConnections=16;
 server.listen(8787,'127.0.0.1',()=>console.log('Gateway FORJA disponível somente em loopback:8787'));
}
