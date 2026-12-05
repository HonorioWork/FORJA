import test from 'node:test';
import assert from 'node:assert/strict';
import {certificatePanel,certificateSummary,checkCertificateFile} from '../src/certificates.js';

test('certificate upload checks file signature, MIME and size',async()=>{
  const pdf=new File(['%PDF-1.7'], 'certificate.pdf',{type:'application/pdf'});
  assert.equal(await checkCertificateFile(pdf),'pdf');
  await assert.rejects(checkCertificateFile(new File(['fake'],'fake.pdf',{type:'application/pdf'})),/formato/);
  await assert.rejects(checkCertificateFile({type:'image/png',size:8388609}),/8 MB/);
});

test('professional summary omits attachment and owner data and rejects unsafe credential links',()=>{
  const row={id:'id',user_id:'private-owner',title:'<Curso>',institution:'Escola',issued_on:'2026-12-01',skills:'JS',credential_url:'javascript:bad()',file_extension:'pdf'};
  assert.equal(certificateSummary([row]),'<Curso> · Escola · 2026-12-01 · JS');
  assert.match(certificatePanel([row],'private-owner'),/&lt;Curso&gt;/);
  assert.doesNotMatch(certificatePanel([row],'private-owner'),/javascript:bad/);
});
