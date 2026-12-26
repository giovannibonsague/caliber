const $ = (id) => document.getElementById(id);
const chatLog = [];
const cache = new Map();
const ICONS = { 'new-tab': 'architecture', bench: 'calculate', tools: 'apps', passwords: 'key', ports: 'lan', bookmarks: 'bookmarks', workspaces: 'workspaces', settings: 'settings' };
let state, shownId;
$('brand').append(logo('mark'));

document.querySelectorAll('[data-do]').forEach((b) => (b.onclick = () => act(b.dataset.do)));
$('workspace').onclick = () => act('open-page', 'workspaces');
$('settings').onclick = () => act('open-page', 'settings');
$('tools').onclick = () => act('open-page', 'tools');
$('favorites-button').onclick = () => act('open-page', 'bookmarks');
$('provider').onchange = (e) => { $('models-note').textContent = ''; act('provider', e.target.value); };
$('model').onchange = (e) => {
  if (e.target.value) return act('model', e.target.value);
  $('custom-model').hidden = false;
  $('custom-model').querySelector('input').focus();
};
$('custom-model').onsubmit = (e) => {
  e.preventDefault();
  act('model', e.target.querySelector('input').value);
  e.target.reset();
  e.target.hidden = true;
};
$('update-models').onclick = async () => {
  $('models-note').textContent = 'Checking…';
  const res = await caliber.updateModels();
  $('models-note').textContent = res.error || `${res.count} models`;
};

// Only rebuilt when something changed, so an open list isn't closed underneath the person.
let drawnAI = '', drawnBar = '';
function drawAI(s) {
  const next = JSON.stringify([s.provider, s.model, s.modelList]);
  if (next === drawnAI) return;
  drawnAI = next;
  const option = (value, label) => h('option', { value }, label);
  $('provider').replaceChildren(...s.providers.map((p) => option(p.id, p.name)));
  $('provider').value = s.provider;
  const models = s.modelList.includes(s.model) ? s.modelList : [s.model, ...s.modelList];
  $('model').replaceChildren(...models.map((m) => option(m, m)), option('', 'Other model…'));
  $('model').value = s.model;
  $('custom-model').hidden = true;
  $('key-label').textContent = `Paste your ${s.providers.find((p) => p.id === s.provider).name} API key. Its use is billed to you.`;
}
function drawFavorites(s) {
  const next = JSON.stringify([s.folders, s.bookmarks]);
  if (next === drawnBar) return;
  drawnBar = next;
  const show = s.folders.length > 0 || s.bookmarks.length > 0;
  $('favorites').hidden = !show;
  document.documentElement.style.setProperty('--bar', show ? '34px' : '0px');
  $('favorites').replaceChildren(
    ...s.folders.map((f) => h('button', { onclick: () => act('folder-menu', f) }, icon('folder'), h('span', { class: 'truncate' }, f))),
    ...s.bookmarks.filter((b) => !b.folder).map((b) => h('button', { title: b.url, onclick: () => go(b.url) }, icon('star'), h('span', { class: 'truncate' }, b.title || b.url))));
}
$('theme').onclick = () => act('theme', state.dark ? 'light' : 'dark');

// Fills in the rest of a visited address and selects it, so typing on replaces it.
$('address').oninput = (e) => {
  const box = e.target;
  if (!e.inputType?.startsWith('insert') || box.selectionEnd !== box.value.length) return;
  const typed = box.value;
  const full = calc.complete(typed, state.known);
  if (full) { box.value = full; box.setSelectionRange(typed.length, full.length); }
};
// First click selects the whole address, like other browsers; Esc puts it back.
$('address').onmousedown = (e) => {
  if (document.activeElement === e.target) return;
  e.preventDefault();
  focusAddress();
};
$('address').onkeydown = (e) => { if (e.key === 'Escape') { e.target.value = state.url; e.target.select(); } };

const find = (fresh, forward = true) => {
  if (!$('find-text').value) $('find-count').textContent = '';
  act('find', { text: $('find-text').value, fresh, forward });
};
const closeFind = () => { $('find').hidden = true; act('close-find'); };
$('find-text').oninput = () => find(true);
$('find-text').onkeydown = (e) => {
  if (e.key === 'Enter') find(false, !e.shiftKey);
  if (e.key === 'Escape') closeFind();
};
$('find-next').onclick = () => find(false);
$('find-prev').onclick = () => find(false, false);
$('find-close').onclick = closeFind;
caliber.onFocusFind(() => { $('find').hidden = false; $('find-text').select(); find(true); });
caliber.onFound((text) => { $('find-count').textContent = text; });
$('download').onclick = () => act('show-download');

$('address-form').onsubmit = (e) => {
  e.preventDefault();
  const value = $('address').value;
  $('address').blur();
  go(value);
};
const focusAddress = () => { $('address').focus(); $('address').select(); };
caliber.onFocusAddress(focusAddress);
caliber.onFocusSearch(() => {
  const view = activePage();
  if (view?.focus) view.focus(); else focusAddress();
});
setInterval(() => {
  if (state?.panes.some((p) => p.page === 'ports')) act('scan-ports');
}, 5000);

const activePage = () => {
  const p = state?.panes.find((x) => x.focused);
  return p && cache.get(`${p.id}:${p.page}`);
};

function paneFor(p, i) {
  const split = state.panes.length > 1;
  let view, content;
  if (p.blockedByFocus) content = h('div', { class: 'center' }, h('h1', null, 'Stay focused'), h('p', null, 'This site is blocked while focus mode is on.'));
  else if (p.error) content = h('div', { class: 'center' }, h('h1', null, "Couldn't load page"), h('p', null, p.error));
  else if (p.page) {
    const key = `${p.id}:${p.page}`;
    if (!cache.has(key)) {
      const made = PAGES[p.page]();
      made.pane = h('div', null, made.el);
      cache.set(key, made);
    }
    view = cache.get(key);
  }
  // A page keeps its own element so that typing survives re-renders.
  const pane = view ? view.pane : h('div', null, content);
  pane.className = `pane${split ? ' split' : ''}${p.focused ? ' focused' : ''}`;
  pane.onmousedown = () => act('focus-pane', i);
  view?.update(state);
  return pane;
}

caliber.onState((s) => {
  state = s;
  document.documentElement.style.setProperty('--aiw', `${s.aiWidth}px`);
  // Set directly: the media query doesn't follow nativeTheme on every platform.
  document.documentElement.style.colorScheme = s.dark ? 'dark' : 'light';
  $('ai').hidden = !s.ai;
  drawAI(s);
  $('fill').hidden = !s.fillable;
  drawFavorites(s);

  $('tabs').replaceChildren(...s.tabs.map((t) => {
    const page = /^caliber:\/\/(.+)$/.exec(t.url)?.[1];
    return h('div', {
      class: `tab${t.pane >= 0 ? ' shown' : ''}${t.pane >= 0 && s.panes[t.pane].focused ? ' focused' : ''}`,
      title: t.title,
      onclick: () => act('select-tab', t.id),
    },
    icon(t.loading ? 'progress_activity' : ICONS[page] || (/\.pdf($|\?)/i.test(t.url) ? 'picture_as_pdf' : 'language')),
    h('span', { class: 'truncate' }, t.title),
    h('button', { title: 'Close tab', onclick: (e) => { e.stopPropagation(); act('close-tab', t.id); } }, icon('close')));
  }));
  if (s.activeId !== shownId) $('find').hidden = true;
  $('download').hidden = !s.download;
  $('download').querySelector('span').textContent = s.download;
  $('workspace').querySelector('span').textContent = s.spaces[s.current].name;

  const next = s.panes.map(paneFor);
  const stage = $('stage');
  if (next.length !== stage.children.length || next.some((n, i) => stage.children[i] !== n)) stage.replaceChildren(...next);
  if (cache.size > 30) for (const [k, v] of cache) if (!next.includes(v.pane)) cache.delete(k);

  // Don't overwrite what's being typed, unless the tab changed underneath it.
  if (s.activeId !== shownId || document.activeElement !== $('address')) $('address').value = s.url;
  shownId = s.activeId;
  $('lock').textContent = s.url.startsWith('http:') ? 'no_encryption' : 'verified_user';
  $('back').disabled = !s.canBack;
  $('forward').disabled = !s.canForward;
  $('split').classList.toggle('on', s.panes.length > 1);
  $('swap').hidden = s.panes.length < 2;
  $('ai-toggle').classList.toggle('on', s.ai);
  $('focus').classList.toggle('on', s.focus);
  $('bookmark').classList.toggle('on', s.bookmarked);
  $('theme').firstElementChild.textContent = s.dark ? 'light_mode' : 'dark_mode';
  const block = { loading: '…', unavailable: 'offline' }[s.blockerStatus];
  $('blocking').querySelector('span').textContent = block || (s.blocking ? String(s.blocked) : 'off');
  $('blocking').classList.toggle('on', s.blocking && !block);
  $('key-form').hidden = s.hasKey;
});

function say(text, me = false) {
  const msg = h('div', { class: me ? 'msg me' : 'msg' }, text);
  $('chat').append(msg);
  msg.scrollIntoView();
  return msg;
}
$('key-form').onsubmit = (e) => { e.preventDefault(); act('set-key', $('key').value); $('key').value = ''; };
$('question').onkeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('ask-form').requestSubmit(); }
};
$('ask-form').onsubmit = async (e) => {
  e.preventDefault();
  const question = $('question').value.trim();
  if (!question || $('send').disabled) return;
  $('question').value = '';
  $('send').disabled = true;
  say(question, true);
  const reply = say('Thinking…');
  const res = await caliber.ask({ question, history: chatLog, includePage: $('include-page').checked });
  reply.textContent = res.text || res.error;
  if (res.text) chatLog.push({ role: 'user', content: question }, { role: 'assistant', content: res.text });
  $('send').disabled = false;
};

act('ready');
