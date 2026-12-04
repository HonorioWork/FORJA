import {createClient} from '@supabase/supabase-js';
import {initialState} from './domain.js';
import {RecoveryFlow} from './recovery.js';
const url=import.meta.env.VITE_SUPABASE_URL, key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const enabled=import.meta.env.VITE_AUTH_ENABLED === 'true';
if(key && !key.startsWith('sb_publishable_')) throw new Error('Use somente uma chave sb_publishable_ no frontend.');
export const supabase=enabled && url && key ? createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}) : null;
export const recovery=enabled && url && key ? new RecoveryFlow(createClient(url,key,{auth:{storageKey:'forja-recovery',persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})) : null;
export const redirectTo=()=>new URL(import.meta.env.BASE_URL,location.origin).href;
export function assertResult(result){if(result.error) throw result.error; return result.data;}
export async function loadState(userId){
  let row=assertResult(await supabase.from('forja_state').select('payload,version').eq('user_id',userId).maybeSingle());
  if(!row){const result=await supabase.from('forja_state').insert({user_id:userId,payload:initialState()}).select('payload,version').single();
    if(result.error?.code==='23505') return loadState(userId); row=assertResult(result);}
  return row;
}
export async function saveState(userId,payload,version){
  const row=assertResult(await supabase.from('forja_state').update({payload,version:version+1}).eq('user_id',userId).eq('version',version).select('payload,version').maybeSingle());
  if(!row) throw new Error('Outro dispositivo alterou seus dados. Atualize antes de tentar novamente.'); return row;
}
