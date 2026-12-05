import test from 'node:test';
import assert from 'node:assert/strict';
import {backupJSON,mergeHistory,makeBackupZip} from '../src/backup.js';
import {initialState,tasksFor,toggleTask} from '../src/domain.js';

test('backup strips credential metadata and imports history without replacing existing records',()=>{
 const date='2026-12-07';
 const root=initialState(date), food=tasksFor(root,date).find(task=>task.id==='food');
 const marked=toggleTask(root,food,date);
 marked.diary=[{text:'private',access_token:'secret'}];marked.password='no-export';
 const json=backupJSON(marked);
 assert.doesNotMatch(json,/access_token|no-export/);
 const restored=mergeHistory(root,json);
 assert.equal(restored.added,1);
 assert.equal(restored.state.diary,undefined);
 assert.equal(mergeHistory(restored.state,json).added,0);
 assert.throws(()=>mergeHistory(root,'{"schema":1,"checks":{"__proto__":{"id":"food"}}}'),/Marcação inválida/);
});

test('ZIP stores UTF-8 content and only canonical export paths',async()=>{
 const zip=await makeBackupZip([{name:'forja.json',data:'ação'},{name:'certificados/anexo-1.pdf',data:new Blob(['%PDF-1.7'])}]);
 const bytes=await zip.arrayBuffer(), view=new DataView(bytes);
 assert.equal(view.getUint32(0,true),0x04034b50);
 assert.equal(view.getUint32(bytes.byteLength-22,true),0x06054b50);
 assert.equal(view.getUint16(bytes.byteLength-12,true),2);
 assert.match(new TextDecoder().decode(bytes),/ação/);
 await assert.rejects(makeBackupZip([{name:'../arquivo',data:'x'}]),/Nome de arquivo inválido/);
});
