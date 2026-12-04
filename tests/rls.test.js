import test from 'node:test';import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';import {readFile,readdir} from 'node:fs/promises';import {initialState} from '../src/domain.js';
test('PostgreSQL: isolamento A/B, anônimo, transferência, escrita e conflito',async()=>{
 const db=new PGlite();const a='11111111-1111-4111-8111-111111111111',b='22222222-2222-4222-8222-222222222222';
 try{await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated; insert into auth.users values ('${a}'),('${b}');`);
 const files=(await readdir(new URL('../supabase/migrations/',import.meta.url))).sort();for(const file of files)await db.exec(await readFile(new URL('../supabase/migrations/'+file,import.meta.url),'utf8'));
 await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${a}',false);`);
 await db.query('insert into public.forja_state(user_id,payload) values ($1,$2)',[a,JSON.stringify(initialState())]);
 await assert.rejects(db.query('insert into public.forja_state(user_id,payload) values ($1,$2)',[b,JSON.stringify(initialState())]),/row-level security/);
 await db.exec(`select set_config('request.jwt.claim.sub','${b}',false);`);
 assert.equal((await db.query('select * from public.forja_state')).rows.length,0);
 assert.equal((await db.query('update public.forja_state set version=1 where user_id=$1 returning *',[a])).rows.length,0);
 assert.equal((await db.query('delete from public.forja_state where user_id=$1 returning *',[a])).rows.length,0);
 await db.query('insert into public.forja_state(user_id,payload) values ($1,$2)',[b,JSON.stringify(initialState())]);
 await db.exec(`select set_config('request.jwt.claim.sub','${a}',false);`);
 assert.equal((await db.query('select user_id from public.forja_state')).rows[0].user_id,a);
 await assert.rejects(db.query('update public.forja_state set user_id=$1,version=1 where user_id=$2',[b,a]),/row-level security/);
 assert.equal((await db.query('update public.forja_state set version=1 where user_id=$1 and version=0 returning version',[a])).rows.length,1);
 assert.equal((await db.query('update public.forja_state set version=1 where user_id=$1 and version=0 returning version',[a])).rows.length,0);
 await assert.rejects(db.query('update public.forja_state set version=9 where user_id=$1',[a]),/Invalid state version/);
 await db.exec('reset role; set role anon;');await assert.rejects(db.query('select * from public.forja_state'),/permission denied/);
 }finally{await db.close();}
});
