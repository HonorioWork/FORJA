import { defineConfig, loadEnv } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return { base: env.VITE_BASE_PATH || '/', build: { target: 'es2022' }, plugins:[{name:'forja-cache-version',closeBundle(){
    const hash=createHash('sha256').update(readFileSync('dist/index.html')).digest('hex').slice(0,12);
    writeFileSync('dist/sw.js',readFileSync('dist/sw.js','utf8').replace('forja-shell-v1',`forja-shell-${hash}`));
  }}] };
});
