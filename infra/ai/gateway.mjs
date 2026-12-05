import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';

export function validateAnswer(value){if(!value||typeof value.text!=='string'||value.text.length>4000||Object.keys(value).some(k=>k!=='text'))throw Error('Resposta fora do esquema.');return {text:value.text,provider:'self-hosted-experimental',sources:[],actions:[]};}
export function createGateway({origin,authenticate,generate,now=Date.now}){
 if(!/^https:\/\//.test(origin))throw Error('Origem HTTPS obrigatória.');
 const limits=new Map();let active=false;
 return createServer(async(req,res)=>{
  const reply=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin',...(req.headers.origin===origin?{'Access-Control-Allow-Origin':origin}:{})});res.end(JSON.stringify(body));};
  if(req.headers.origin!==origin)return reply(403,{error:'Origem não permitida.'});
  if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Authorization, Content-Type','Vary':'Origin'});return res.end();}
  if(req.method!=='POST'||req.url!=='/answer')return reply(404,{error:'Recurso indisponível.'});
  if(!req.headers.authorization?.startsWith('Bearer '))return reply(401,{error:'Sessão necessária.'});
  if(!req.headers['content-type']?.startsWith('application/json'))return reply(415,{error:'JSON necessário.'});
  try{
   const user=await authenticate(req.headers.authorization.slice(7));if(!user?.id)return reply(401,{error:'Sessão inválida.'});
   const time=now();for(const [id,item] of limits)if(time-item.start>=60000)limits.delete(id);
   const count=limits.get(user.id)??{start:time,count:0};if(count.count>=5||limits.size>=10000)return reply(429,{error:'Aguarde antes de tentar novamente.'});count.count++;limits.set(user.id,count);
   let body='';for await(const chunk of req){body+=chunk.toString();if(Buffer.byteLength(body)>8192)return reply(413,{error:'Mensagem muito longa.'});}
   let input;try{input=JSON.parse(body);}catch{return reply(400,{error:'JSON inválido.'});}
   if(input?.consent!==true||typeof input.question!=='string'||input.question.length<1||input.question.length>2000||Object.keys(input).some(k=>!['consent','question'].includes(k)))return reply(400,{error:'Informe pergunta e consentimento explícito, sem anexar dados do perfil.'});
   if(active)return reply(503,{error:'Modelo ocupado. Use as regras locais.'});
   active=true;try{const result=validateAnswer(await generate(input.question));reply(200,result);}finally{active=false;}
  }catch{reply(503,{error:'IA indisponível. As regras locais continuam disponíveis.'});}
 });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {createClient}=await import('@supabase/supabase-js');
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_PUBLISHABLE_KEY;
 if(!url?.startsWith('https://')||!key?.startsWith('sb_publishable_'))throw Error('Configure URL e chave pública do projeto.');
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const endpoint=new URL(process.env.MODEL_URL??'http://127.0.0.1:11434/api/chat');
 if(!['127.0.0.1','localhost','[::1]'].includes(endpoint.hostname))throw Error('Modelo deve permanecer em loopback.');
 const server=createGateway({origin:process.env.FORJA_ORIGIN,authenticate:async token=>{const {data,error}=await client.auth.getUser(token);return error?null:data.user;},generate:async question=>{
  const r=await fetch(endpoint,{method:'POST',signal:AbortSignal.timeout(45000),headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'deepseek-r1:1.5b',stream:false,format:{type:'object',properties:{text:{type:'string'}},required:['text'],additionalProperties:false},messages:[{role:'system',content:'Responda em português. Não faça diagnósticos, não invente fontes. Não execute comandos. Produza somente JSON com text. Nenhuma resposta altera a rotina.'},{role:'user',content:question}],options:{num_ctx:1024,num_predict:256,num_thread:2},keep_alive:'30s'})});
  if(!r.ok)throw Error('Modelo indisponível');const data=await r.json();return JSON.parse(data.message.content);
 }});
 server.requestTimeout=10000;server.headersTimeout=10000;server.maxConnections=16;
 server.listen(8787,'127.0.0.1',()=>console.log('Gateway FORJA disponível somente em loopback:8787'));
}
