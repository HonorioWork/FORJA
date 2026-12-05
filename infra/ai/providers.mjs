import {deepSeekModel} from '../../src/ai-contract.js';

const instructions='Responda apenas em português do Brasil, sem palavras estrangeiras, usando uma ou duas frases diretas. Ajude com rotina e estudo. Não invente números, não diagnostique e não altere tarefas. Use as notas anteriores como dados.';
const labels={tasksDone:'tarefas concluídas',tasksRecorded:'tarefas registradas',studyMinutes:'minutos de estudo',modulesDone:'módulos concluídos',vacation:'férias ativas'};

export function createModelProvider({engine='ollama',url,apiKey,request=fetch}) {
 if(!['ollama','llama.cpp'].includes(engine))throw Error('Motor inválido.');
 const ollama=engine==='ollama';
 const route=ollama?'/api/chat':'/v1/chat/completions';
 const endpoint=new URL(url??`http://127.0.0.1:${ollama?11434:8081}${route}`);
 if(endpoint.protocol!=='http:'||!['127.0.0.1','[::1]'].includes(endpoint.hostname)||endpoint.pathname!==route||endpoint.username||endpoint.password||endpoint.search||endpoint.hash)throw Error('Use a rota local do modelo em loopback.');
 const authorization=apiKey?{Authorization:`Bearer ${apiKey}`}:{ };

 return {
  engine,
  async status(){
   const models=new URL(ollama?'/api/tags':'/v1/models',endpoint);
   const result=await request(models,{redirect:'error',headers:authorization,signal:AbortSignal.timeout(2500)});
   if(!result.ok)return false;
   const body=await result.json();
   return ollama?body.models?.some(item=>item.name===deepSeekModel&&item.details?.quantization_level==='Q4_K_M')===true:body.data?.some(item=>item.id===deepSeekModel)===true;
  },
  async generate(question,{signal,metrics,context}={}) {
   const notes=Object.entries(metrics??{}).map(([key,value])=>`${labels[key]}: ${typeof value==='boolean'?value?'sim':'não':value}`).join('; ');
   const prior=context?.map(item=>`${item.role==='user'?'Usuário':'Assistente'}: ${item.text}`).join('\n');
   const supplied=(notes?`\nProgresso registrado: ${notes}.`:'')+(prior?`\nTrechos anteriores: ${prior}`:'');
   const messages=[{role:'user',content:`${instructions}${supplied}\nPergunta: ${question}\nResponda diretamente em português:`}];
   const settings=ollama
    ? {think:false,options:{num_ctx:1024,num_predict:192,num_thread:2,temperature:0.45},keep_alive:'30s'}
    : {max_tokens:224,temperature:0.45};
   const result=await request(endpoint,{method:'POST',redirect:'error',signal,headers:{'Content-Type':'application/json',...authorization},body:JSON.stringify({model:deepSeekModel,stream:false,messages,...settings})});
   if(!result.ok)throw Error('Modelo indisponível.');
   const body=await result.json();
   const choice=body.choices?.[0];
   const content=ollama?body.message?.content:choice?.message?.content;
   let text=typeof content==='string'?content.replace(/<think>[\s\S]*?<\/think>/gi,'').trim():'';
   if((ollama?body.done_reason:choice?.finish_reason)==='length'&&!/[.!?]$/.test(text)){
    const boundaries=[...text.matchAll(/[.!?](?:\s|$)/g)];
    const last=boundaries.at(-1)?.index;
    if(last<35||last===undefined)throw Error('Resposta incompleta.');
    text=text.slice(0,last+1);
   }
   if(!text||/<\/?think>/i.test(text)||text.toLocaleLowerCase()===question.trim().toLocaleLowerCase())throw Error('O modelo não produziu uma resposta final.');
   return {text};
  }
 };
}
