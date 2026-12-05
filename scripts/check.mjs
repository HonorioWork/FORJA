import {readdirSync} from 'node:fs';import {spawnSync} from 'node:child_process';
for(const dir of ['src','scripts','tests','infra/ai'])for(const f of readdirSync(dir).filter(x=>/\.(m?js)$/.test(x))){const r=spawnSync(process.execPath,['--check',`${dir}/${f}`],{stdio:'inherit'});if(r.status!==0)process.exit(r.status??1);}
console.log('JavaScript: sintaxe válida. Não substitui análise semântica ou testes.');
