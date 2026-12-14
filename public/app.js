const $ = (id) => document.getElementById(id);
const EMOJI = { cat: '🐱', dog: '🐶', other: '🦎' };
let sort = 'top';

function esc(s) { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

async function loadNames(bumpId) {
  const names = await (await fetch(`/api/names?sort=${sort}`)).json();
  const max = Math.max(1, ...names.map((n) => n.votes));
  $('names').innerHTML = names.length
    ? names.map((n) => `<li data-id="${n.id}" style="--w:${(n.votes / max).toFixed(2)}"${n.id === bumpId ? ' class="bump"' : ''}>
        ${EMOJI[n.species]} ${esc(n.name)} <button aria-label="upvote ${esc(n.name)}">+1 · ${n.votes}</button></li>`).join('')
    : '<li class="empty">no names yet. drop the first one.</li>';
  if (window.renderPodium) window.renderPodium(names);
}

async function loadStatus() {
  const res = await fetch('/api/status').catch(() => null);
  const s = res ? await res.json().catch(() => null) : null;
  const ok = s && s.db === 'connected';
  $('db').textContent = s ? `db: ${s.storage} ${s.db}` : 'db: app not answering';
  $('db').className = ok ? 'up' : 'down';
  if (s) { $('host').textContent = `container: ${s.host}`; $('ver').textContent = `version: ${s.version}`; $('version').textContent = `v${s.version}`; }
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await fetch('/api/names', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: fd.get('name'), species: fd.get('species') }) });
  const body = await res.json();
  $('msg').textContent = res.ok ? `${body.name} is on the board.` : body.error;
  if (res.ok) { e.target.reset(); loadNames(body.id); }
});

$('names').addEventListener('click', async (e) => {
  const li = e.target.closest('li[data-id]');
  if (!li || e.target.tagName !== 'BUTTON') return;
  const res = await fetch(`/api/names/${li.dataset.id}/vote`, { method: 'POST' });
  const body = await res.json();
  $('msg').textContent = res.ok ? `+1 for ${body.name}.` : body.error;
  loadNames(li.dataset.id);
});

document.querySelectorAll('.sort button').forEach((b) => b.addEventListener('click', () => {
  sort = b.dataset.sort;
  document.querySelectorAll('.sort button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  loadNames();
}));

// podium: the three most-voted names
window.renderPodium = (names) => {
  const top = [...names].sort((a, b) => b.votes - a.votes).slice(0, 3);
  const el = $('podium');
  el.hidden = top.length < 3;
  const medal = ['🥇', '🥈', '🥉'];
  el.innerHTML = top.map((n, i) => `<div class="step step-${i + 1}"><span class="medal">${medal[i]}</span>
    <b>${esc(n.name)}</b><span>${EMOJI[n.species]} ${n.votes} votes</span></div>`).join('');
};

loadNames().catch(() => { $('msg').textContent = 'the name database is not answering. refresh in a few seconds.'; });
loadStatus();
setInterval(() => { loadStatus(); loadNames().catch(() => {}); }, 5000);
