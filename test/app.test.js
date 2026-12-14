const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');
const { memoryStore } = require('../src/store');

const start = () => { const s = createApp(memoryStore(), { APP_VERSION: '0.0.1' }).listen(0); return { s, base: `http://127.0.0.1:${s.address().port}` }; };
const post = (u, b) => fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) });

test('status reports version and storage', async () => {
  const { s, base } = start();
  const st = await (await fetch(`${base}/api/status`)).json();
  assert.strictEqual(st.version, '0.0.1'); assert.strictEqual(st.db, 'connected'); s.close();
});

test('a name can be added and upvoted', async () => {
  const { s, base } = start();
  const n = await (await post(`${base}/api/names`, { name: 'Biscuit', species: 'dog' })).json();
  const v = await (await post(`${base}/api/names/${n.id}/vote`)).json();
  assert.strictEqual(v.votes, 2); s.close();
});

test('duplicates and bad names are rejected', async () => {
  const { s, base } = start();
  await post(`${base}/api/names`, { name: 'Mochi' });
  assert.strictEqual((await post(`${base}/api/names`, { name: 'mochi' })).status, 409);
  assert.strictEqual((await post(`${base}/api/names`, { name: '123' })).status, 400); s.close();
});

test('top sort puts the most voted name first', async () => {
  const { s, base } = start();
  await post(`${base}/api/names`, { name: 'Pickle' });
  const b = await (await post(`${base}/api/names`, { name: 'Bean' })).json();
  await post(`${base}/api/names/${b.id}/vote`);
  const list = await (await fetch(`${base}/api/names?sort=top`)).json();
  assert.strictEqual(list[0].name, 'Bean'); s.close();
});
