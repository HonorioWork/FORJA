const bucketName = 'forja-certificates';
const fileTypes = {
  'application/pdf': ['pdf',[37,80,68,70,45]],
  'image/png': ['png',[137,80,78,71,13,10,26,10]],
  'image/jpeg': ['jpg',[255,216,255]]
};

function unwrap(result) {
  if (result.error) throw result.error;
  return result.data;
}

export async function checkCertificateFile(file) {
  const type = Object.hasOwn(fileTypes,file.type) && fileTypes[file.type];
  if (!type || !file.size || file.size>8*1024*1024) throw Error('Selecione um PDF, PNG ou JPEG de até 8 MB.');
  const [extension, signature] = type;
  const bytes = new Uint8Array(await file.slice(0,signature.length).arrayBuffer());
  if (!signature.every((byte,index)=>bytes[index]===byte)) throw Error('O arquivo não corresponde ao formato informado.');
  return extension;
}

function httpsUrl(value) {
  if (!value) return null;
  try { const url=new URL(value); return url.protocol==='https:'&&!url.username&&!url.password?url.href:null; }
  catch { return null; }
}

function objectPath(row) { return `${row.user_id}/${row.id}.${row.file_extension}`; }

export const listCertificates = async (client,userId) => unwrap(await client.from('forja_certificates').select('*').eq('user_id',userId).order('issued_on',{ascending:false}));

function certificateFields(form) {
  const text = name => String(form.get(name)??'').trim();
  const title=text('title'), institution=text('institution'), credentialUrl=httpsUrl(text('url'));
  if (!title || !institution || (text('url') && !credentialUrl)) throw Error('Informe título, instituição e, se houver, um link HTTPS de credencial.');
  return {title,institution,issued_on:text('date'),skills:text('skills'),credential_url:credentialUrl};
}

export async function updateCertificate(client,userId,id,form) {
  return unwrap(await client.from('forja_certificates').update(certificateFields(form)).eq('user_id',userId).eq('id',id).select('*').single());
}

export async function addCertificate(client,userId,form) {
  const fields=certificateFields(form);
  const file=form.get('attachment');
  const extension=file?.size?await checkCertificateFile(file):null;
  const row=unwrap(await client.from('forja_certificates').insert({user_id:userId,...fields,file_extension:extension}).select('*').single());
  if (extension) {
    const result=await client.storage.from(bucketName).upload(objectPath(row),file,{contentType:file.type,upsert:false});
    if (result.error) throw Error('Certificado cadastrado. Não foi possível confirmar o envio do anexo. Verifique o download ou exclua o registro e tente novamente.');
  }
  return row;
}

export async function downloadCertificate(client,row) {
  const blob=unwrap(await client.storage.from(bucketName).download(objectPath(row)));
  return new Blob([blob],{type:'application/octet-stream'});
}

export async function deleteCertificate(client,row) {
  if (row.file_extension) unwrap(await client.storage.from(bucketName).remove([objectPath(row)]));
  unwrap(await client.from('forja_certificates').delete().eq('id',row.id).eq('user_id',row.user_id));
}

export function certificateSummary(rows) {
  return rows.map(row=>[row.title, row.institution, row.issued_on, row.skills, httpsUrl(row.credential_url)].filter(Boolean).join(' · ')).join('\n');
}

const esc = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export function certificatePanel(rows, userId, editId=null) {
  if (!userId) return '<section class="panel"><h2>Certificados e competências</h2><p>Disponíveis em uma conta privada.</p></section>';
  const edit=rows.find(row=>row.id===editId);
  return `<section class="panel"><h2>Certificados e competências</h2><form id="certificate-form">
  <label>Certificado<input name="title" maxlength="160" value="${esc(edit?.title)}" required></label><label>Instituição<input name="institution" maxlength="160" value="${esc(edit?.institution)}" required></label>
  <label>Emissão<input name="date" type="date" value="${esc(edit?.issued_on)}" required></label><label>Competências<input name="skills" maxlength="500" value="${esc(edit?.skills)}"></label>
  <label>Link da credencial<input name="url" type="url" maxlength="1000" value="${esc(edit?.credential_url)}"></label>
  ${edit?'':'<label>Anexo privado (PDF, PNG ou JPEG, até 8 MB)<input name="attachment" type="file" accept="application/pdf,image/png,image/jpeg"></label>'}
  <button class="secondary">${edit?'Salvar dados do certificado':'Cadastrar certificado'}</button>${edit?'<button type="button" class="quiet" data-action="cert-cancel">Cancelar edição</button>':''}</form>
  <button type="button" class="quiet" data-action="cert-refresh">Atualizar certificados</button>
  ${rows.length?'<button type="button" class="quiet" data-action="cert-summary">Exportar resumo profissional</button>':''}
  ${rows.map(row=>{const url=httpsUrl(row.credential_url);return `<article><h3>${esc(row.title)}</h3><p>${esc(row.institution)} · ${esc(row.issued_on)}</p><p>${esc(row.skills)}</p>
  ${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Abrir credencial</a>`:''}
  ${row.file_extension?`<button class="quiet" data-cert-download="${esc(row.id)}">Baixar anexo</button>`:''}
  <button class="quiet" data-cert-edit="${esc(row.id)}">Editar dados</button><button class="quiet" data-cert-delete="${esc(row.id)}">Excluir certificado</button></article>`;}).join('')}</section>`;
}
