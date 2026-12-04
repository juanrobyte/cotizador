const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
// Isolate persistence: these tests never connect to the real database.
let stored;
const queries = [];
require.cache[require.resolve('../config/db')] = { exports: { conn: { async query(sql, args) {
  queries.push(sql);
  if (sql.startsWith('SELECT')) return [stored ? [{value_json: stored}] : []];
  if (sql.startsWith('INSERT')) { stored = args[1]; return [{}]; }
  throw new Error('Unexpected SQL');
} } } };
const { DEFAULT_CONFIG, saveVisualConfig, getVisualConfig } = require('../services/siteConfigService');
const { validateConfig } = require('../services/siteConfigValidation');
const { imageType } = require('../middlewares/uploadSiteAsset');
const express = require('express');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET = randomBytes(32).toString('hex');
test('rejects unsafe values and malformed collections', () => {
  for (const config of [{assets:{steps:null}}, {colors:{surface:'red'}}, {brand:{logoUrl:'javascript:alert(1)'}}, {assets:{navLogo:'//evil.test/x'}}, JSON.parse('{"__proto__":{"polluted":true}}'), {sections:{faqs:[{q:42}]}}, {assets:{sponsors:Array(31).fill({})}}]) {
    assert.throws(() => validateConfig(config, DEFAULT_CONFIG), {status:400});
  }
  assert.equal({}.polluted, undefined);
});
test('updates preserve existing configuration and empty lists remove blocks', async () => {
  await saveVisualConfig({brand:{name:'Prueba'},assets:{steps:[]}});
  await saveVisualConfig({content:{stepsTitle:'Nuevo título'}});
  const config = await getVisualConfig();
  assert.equal(config.brand.name,'Prueba');
  assert.equal(config.content.stepsTitle,'Nuevo título');
  assert.deepEqual(config.assets.steps,[]);
  assert.ok(queries.every(sql => !sql.includes('CREATE')));
});
test('accepts raster signatures and rejects disguised HTML or SVG', () => {
  assert.equal(imageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>')),null);
  assert.equal(imageType(Buffer.from('<html>fake.png</html>')),null);
  assert.equal(imageType(Buffer.from([137,80,78,71,13,10,26,10]))[0],'png');
});
test('HTTP authorization, validation and public read after admin save', async () => {
  const app = express(); app.use(express.json()); app.use('/api',require('../routes/siteConfig'));
  const server = app.listen(0,'127.0.0.1');
  await new Promise(resolve => server.once('listening',resolve));
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const auth = role => ({Authorization:`Bearer ${jwt.sign({id:1,role_id:role},process.env.JWT_SECRET)}`,'Content-Type':'application/json'});
  try {
    assert.equal((await fetch(`${base}/site-config_admin`)).status,401);
    assert.equal((await fetch(`${base}/site-config_admin`,{headers:auth(2)})).status,403);
    assert.equal((await fetch(`${base}/site-config_admin`,{method:'PUT',headers:auth(2),body:'{}'})).status,403);
    assert.equal((await fetch(`${base}/site-config_admin/assets`,{method:'POST',headers:auth(2)})).status,403);
    assert.equal((await fetch(`${base}/site-config_admin`,{method:'PUT',headers:auth(1),body:JSON.stringify({config:{assets:{steps:'bad'}}})})).status,400);
    assert.equal((await fetch(`${base}/site-config_admin`,{method:'PUT',headers:auth(1),body:JSON.stringify({config:{content:{stepsTitle:'Publicado desde editor'}}})})).status,200);
    const fake = new FormData(); fake.append('file', new Blob(['<svg/>'], {type:'image/png'}), 'fake.png');
    assert.equal((await fetch(`${base}/site-config_admin/assets`,{method:'POST',headers:{Authorization:auth(1).Authorization},body:fake})).status,400);
    const fs = require('node:fs/promises'); const originalMkdir = fs.mkdir; const originalWrite = fs.writeFile;
    let written;
    try {
      fs.mkdir = async () => {}; fs.writeFile = async (path, bytes) => { written = {path,bytes}; };
      const form = new FormData(); form.append('file', new Blob([Buffer.from([137,80,78,71,13,10,26,10])],{type:'image/png'}), '../../unsafe.html');
      const upload = await fetch(`${base}/site-config_admin/assets`,{method:'POST',headers:{Authorization:auth(1).Authorization},body:form});
      assert.equal(upload.status,200); const media = await upload.json();
      assert.match(media.url, /^\/uploads\/site\/[a-f0-9-]+\.png$/);
      assert.equal(media.file.mime,'image/png'); assert.ok(written.path.endsWith('.png'));
    } finally { fs.mkdir = originalMkdir; fs.writeFile = originalWrite; }
    const res = await fetch(`${base}/site-config`);
    assert.equal(res.headers.get('cache-control'),'no-store');
    assert.equal((await res.json()).config.content.stepsTitle,'Publicado desde editor');
  } finally { await new Promise(resolve => server.close(resolve)); }
});
