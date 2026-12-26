// Everything is kept on this phone, in Safari's storage for this site.
const $ = (id) => document.getElementById(id);
const load = (name, fallback) => { try { return JSON.parse(localStorage.getItem(`caliber.${name}`)) ?? fallback; } catch { return fallback; } };
const keep = (name, value) => { try { localStorage.setItem(`caliber.${name}`, JSON.stringify(value)); } catch { /* private browsing */ } };
const make = (tag, props, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };

let engine = load('engine', 'google'), favorites = load('favorites', []), folders = load('folders', []);
let provider = load('provider', 'openai');
const keys = load('keys', {}), models = load('models', {}), fetched = load('fetched', {}), chatLog = [];

document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => {
  for (const s of document.querySelectorAll('section')) s.hidden = s.id !== b.dataset.tab;
  for (const other of document.querySelectorAll('nav button')) other.classList.toggle('on', other === b);
}));

const webAddress = (text) => {
  const url = toURL(text, engine);
  return /^https?:\/\//i.test(url) ? url : searchURL(text.trim(), engine);
};
$('search-form').onsubmit = (e) => {
  e.preventDefault();
  if ($('q').value.trim()) location.href = webAddress($('q').value);
};

function item(f) {
  const remove = make('button', { textContent: 'Remove', onclick: () => {
    if (remove.textContent === 'Remove') { remove.textContent = 'Sure?'; return; }
    favorites = favorites.filter((x) => x !== f);
    draw();
  } });
  return make('div', { className: 'item' }, make('a', { href: f.url, textContent: f.title }), remove);
}

function draw() {
  keep('favorites', favorites);
  keep('folders', folders);
  const inside = (folder) => favorites.filter((f) => f.folder === folder);
  $('top').replaceChildren(...inside('').slice(0, 8).map((f) => make('div', { className: 'item' }, make('a', { href: f.url, textContent: f.title }))));
  $('add-folder').replaceChildren(make('option', { value: '', textContent: 'No folder' }), ...folders.map((f) => make('option', { value: f, textContent: f })));
  $('groups').replaceChildren(...['', ...folders].map((folder) => {
    const del = folder && make('button', { textContent: 'Delete folder', onclick: () => {
      if (del.textContent === 'Delete folder') { del.textContent = 'Sure? Its favorites are kept'; return; }
      folders = folders.filter((f) => f !== folder);
      for (const f of inside(folder)) f.folder = '';
      draw();
    } });
    return make('div', { className: 'card' }, make('h3', { textContent: folder || 'Favorites' }), ...inside(folder).map(item),
      inside(folder).length ? '' : make('p', { className: 'muted', textContent: 'Nothing here yet.' }), del || '');
  }));
}

$('add-form').onsubmit = (e) => {
  e.preventDefault();
  const text = $('add-url').value.trim();
  const url = text && toURL(text, engine);
  if (!/^https?:\/\//i.test(url)) return;
  favorites = [{ url, title: $('add-title').value.trim() || new URL(url).host, folder: $('add-folder').value }, ...favorites.filter((f) => f.url !== url)];
  e.target.reset();
  draw();
};
$('folder-form').onsubmit = (e) => {
  e.preventDefault();
  const name = $('folder-name').value.trim().slice(0, 40);
  if (name && !folders.includes(name)) folders.push(name);
  e.target.reset();
  draw();
};

$('engine').append(...Object.entries(ENGINES).map(([id, e]) => make('option', { value: id, textContent: e.name })));
$('engine').value = engine;
$('engine').onchange = (e) => { engine = e.target.value; keep('engine', engine); };

$('radix').oninput = () => {
  const r = calc.radix($('radix').value);
  $('radix-out').textContent = r ? `${r.dec}\n${r.hex}\n${r.bin}` : '—';
};
$('r').oninput = $('c').oninput = () => {
  const f = calc.rcCutoff(Number($('r').value), Number($('c').value));
  $('rc-out').textContent = f === null ? '—' : f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(1)} Hz`;
};
$('amps').oninput = $('rise').oninput = $('oz').oninput = $('layer').onchange = () => {
  const w = calc.traceWidth({ amps: Number($('amps').value), rise: Number($('rise').value), ounces: Number($('oz').value), internal: $('layer').value === 'internal' });
  $('trace-out').textContent = w ? `${w.mm.toFixed(2)} mm (${w.mil.toFixed(1)} mil)` : '—';
};

const modelFor = () => models[provider] || PROVIDERS[provider].models[0];
function drawAI() {
  const option = (value, textContent) => make('option', { value, textContent });
  $('provider').replaceChildren(...Object.entries(PROVIDERS).map(([id, p]) => option(id, p.name)));
  $('provider').value = provider;
  const list = fetched[provider] || PROVIDERS[provider].models;
  $('model').replaceChildren(...(list.includes(modelFor()) ? list : [modelFor(), ...list]).map((m) => option(m, m)), option('', 'Other model…'));
  $('model').value = modelFor();
  $('forget').hidden = !keys[provider];
  $('key-note').textContent = keys[provider] ? 'Key saved on this phone.' : 'Your key stays on this phone and its use is billed to you.';
}
$('provider').onchange = (e) => { provider = e.target.value; keep('provider', provider); $('note').textContent = ''; drawAI(); };
$('model').onchange = (e) => {
  const chosen = e.target.value || (window.prompt('Model ID') || '').trim();
  if (chosen) models[provider] = chosen;
  keep('models', models);
  drawAI();
};
$('key-form').onsubmit = (e) => {
  e.preventDefault();
  if ($('key').value.trim()) keys[provider] = $('key').value.trim();
  keep('keys', keys);
  e.target.reset();
  drawAI();
};
$('forget').onclick = () => { delete keys[provider]; keep('keys', keys); drawAI(); };
$('update').onclick = async () => {
  if (!keys[provider]) { $('note').textContent = 'Save a key first.'; return; }
  const asked = provider;
  $('note').textContent = 'Checking…';
  try {
    const found = await listModels(window.fetch.bind(window), asked, keys[asked]);
    if (found.length) { fetched[asked] = found; keep('fetched', fetched); }
    $('note').textContent = `${found.length} found`;
    drawAI();
  } catch (err) { $('note').textContent = err.message; }
};
$('ask-form').onsubmit = async (e) => {
  e.preventDefault();
  const question = $('question').value.trim();
  if (!question || $('send').disabled) return;
  const say = (role, text) => $('chat').appendChild(make('div', { className: `msg ${role}`, textContent: text }));
  if (!keys[provider]) { say('assistant', `Save your ${PROVIDERS[provider].name} API key first.`); return; }
  say('user', question);
  $('question').value = '';
  $('send').disabled = true;
  const reply = say('assistant', '…');
  try {
    const text = await chat(window.fetch.bind(window), { provider, model: modelFor(), key: keys[provider], system: 'Be concise.', messages: [...chatLog.slice(-8), { role: 'user', content: question }] });
    chatLog.push({ role: 'user', content: question }, { role: 'assistant', content: text });
    reply.textContent = text;
  } catch (err) { reply.textContent = err.message; }
  $('send').disabled = false;
};

draw();
drawAI();
