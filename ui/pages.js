// The caliber:// pages. Each factory returns { el, update(state) }.
const act = (name, arg) => window.caliber.do(name, arg);

function h(tag, props, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node[k] = v;
    else if (k in node) node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}
const icon = (name, cls = '') => h('i', { class: cls }, name);
const go = (url) => act('navigate', url);
const link = (url, ...children) => h('a', { onclick: () => go(url) }, ...children);
const heading = (title, detail, extra) => h('div', { class: 'row' }, h('div', null, h('h1', null, title), h('p', { class: 'muted' }, detail)), extra);
const page = (...children) => h('div', { class: 'page' }, ...children);
const short = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

function ago(time) {
  const m = Math.floor((Date.now() - time) / 60000);
  if (m < 1) return 'now';
  if (m < 60) return `${m}m ago`;
  return m < 1440 ? `${Math.floor(m / 60)}h ago` : `${Math.floor(m / 1440)}d ago`;
}

function radixCard() {
  const dec = h('p', { class: 'mono' }), bin = h('p', { class: 'mono' });
  let hex = '';
  const input = h('input', { class: 'mono', placeholder: 'Type a number', 'aria-label': 'Decimal, hex or binary input' });
  input.oninput = () => {
    const r = calc.radix(input.value);
    hex = r ? r.hex : '';
    dec.textContent = r ? r.dec : '—';
    bin.textContent = r ? r.bin : '—';
  };
  input.oninput();
  return h('div', { class: 'card tint' },
    h('div', { class: 'row' }, h('h2', null, 'Radix Converter'), h('span', { class: 'mono blue' }, '32-bit unsigned')),
    h('span', { class: 'muted' }, 'Decimal, hex (0xFF) or binary (0b1010)'), input,
    h('div', { class: 'grid' },
      h('div', { class: 'out' }, h('span', { class: 'muted' }, 'Decimal'), dec),
      h('div', { class: 'out' }, h('span', { class: 'muted' }, 'Binary'), bin)),
    h('div', { class: 'row' }, h('span', null), h('button', { class: 'primary', onclick: () => hex && act('copy', hex) }, 'Copy Hex')));
}

function newTabPage() {
  let state, scope = 'all';
  const input = h('input', { id: 'omnibox', placeholder: 'Search or type an address', autocomplete: 'off', spellcheck: false });
  const suggestions = h('ul', { class: 'list', hidden: true });
  const suggest = () => {
    const q = input.value.toLowerCase();
    const seen = new Set();
    const rows = [...state.bookmarks, ...state.history]
      .filter((x) => !seen.has(x.url) && seen.add(x.url) && `${x.title} ${x.url}`.toLowerCase().includes(q))
      .slice(0, 5)
      .map((x) => h('li', { onmousedown: () => go(x.url) }, h('span', { class: 'truncate' }, x.title), h('span', { class: 'mono blue truncate' }, short(x.url))));
    suggestions.replaceChildren(...rows);
    suggestions.hidden = !rows.length || document.activeElement !== input;
  };
  input.onfocus = input.oninput = suggest;
  input.onblur = () => (suggestions.hidden = true);
  const search = (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    if (q.startsWith('>')) {
      const cmd = q.slice(1).trim().toLowerCase();
      return ['split', 'focus'].includes(cmd) ? act(cmd) : act('open-page', cmd);
    }
    if (scope === 'repos') return go(`https://github.com/search?type=repositories&q=${encodeURIComponent(q)}`);
    if (scope === 'sheets') return act('search', `${q} datasheet filetype:pdf`);
    if (scope === 'local') return /^:?\d{2,5}$/.test(q) ? go(q) : act('open-page', 'ports');
    go(q);
  };
  const chips = h('div', { class: 'wrap' }, [['all', 'All Sources'], ['sheets', 'Datasheets'], ['repos', 'Repositories'], ['local', 'Localhost']].map(([id, label]) =>
    h('button', {
      class: `chip${id === scope ? ' on' : ''}`,
      onclick: (e) => { scope = id; for (const c of chips.children) c.classList.toggle('on', c === e.currentTarget); },
    }, label)));

  const saved = h('div', { class: 'grid four' });
  const el = page(
    h('div', { class: 'col' },
      h('h1', { 'aria-label': 'Caliber' }, logo('lockup')),
      h('form', { class: 'omnibox', onsubmit: search },
        h('div', { class: 'box' }, icon('search', 'accent'), input, h('kbd', { class: 'hide-narrow' }, 'Ctrl K'), h('button', { class: 'primary' }, 'Search')),
        suggestions),
      chips),
    saved);

  return {
    el,
    focus: () => input.focus(),
    update(s) {
      state = s;
      // Only the person's own favorites; a new install shows just the search box.
      saved.replaceChildren(...s.bookmarks.slice(0, 8).map((b) => h('a', { class: 'card', title: b.url, onclick: () => go(b.url) },
        h('b', { class: 'truncate' }, b.title || b.url), h('p', { class: 'mono muted truncate' }, short(b.url)))));
    },
  };
}

function toolsPage() {
  const tile = (symbol, name, detail, run) => h('a', { class: 'card', onclick: run }, icon(symbol, 'accent'), h('h2', null, name), h('p', { class: 'muted' }, detail));
  const open = (name) => () => act('open-page', name);
  return {
    el: page(
      heading('Tools', 'Everything extra in one place.'),
      h('div', { class: 'grid three' },
        tile('calculate', 'Calculators', 'Number bases, RC filter, PCB trace width.', open('bench')),
        tile('lan', 'Local ports', 'Dev servers running on this computer.', open('ports')),
        tile('workspaces', 'Workspaces', 'Separate sets of tabs.', open('workspaces')),
        tile('key', 'Passwords', 'Saved sign-ins.', open('passwords')),
        tile('bookmarks', 'Favorites', 'Saved pages and folders.', open('bookmarks')),
        tile('vertical_split', 'Split view', 'Two pages side by side.', () => act('split')),
        tile('forum', 'Ask AI', 'Questions about a page.', () => act('ai')))),
    update() {},
  };
}

function benchPage() {
  const num = () => h('input', { type: 'number', class: 'mono' });
  const field = (label, control) => h('label', { class: 'col' }, h('span', { class: 'muted' }, label), control);

  const r = num(), c = num(), rc = h('span', { class: 'mono accent' });
  r.oninput = c.oninput = () => {
    const f = calc.rcCutoff(Number(r.value), Number(c.value));
    rc.textContent = f === null ? '—' : f >= 1000 ? `${(f / 1000).toFixed(2)} kHz` : `${f.toFixed(1)} Hz`;
  };
  r.oninput();

  const amps = num(), rise = num(), oz = num(), out = h('span', { class: 'mono accent' });
  const layer = h('select', null, h('option', { value: 'external' }, 'External'), h('option', { value: 'internal' }, 'Internal'));
  amps.oninput = rise.oninput = oz.oninput = layer.onchange = () => {
    const w = calc.traceWidth({ amps: Number(amps.value), rise: Number(rise.value), ounces: Number(oz.value), internal: layer.value === 'internal' });
    out.textContent = w ? `${w.mm.toFixed(2)} mm (${w.mil.toFixed(1)} mil)` : '—';
  };
  amps.oninput();

  return {
    el: page(
      heading('Calculators', 'These work offline.'),
      h('div', { class: 'grid' },
        h('div', { class: 'card tint' },
          h('div', { class: 'row' }, h('h2', null, 'RC Low-Pass Filter'), h('span', { class: 'mono blue' }, 'fc = 1 / (2πRC)')),
          h('div', { class: 'grid' }, field('Resistance R (Ω)', r), field('Capacitance C (nF)', c)),
          h('div', { class: 'out row' }, h('span', { class: 'muted' }, 'Cutoff (−3 dB)'), rc)),
        h('div', { class: 'card' },
          h('div', { class: 'row' }, h('h2', null, 'IPC-2221 Trace Width'), h('span', { class: 'mono blue' }, 'estimate')),
          h('div', { class: 'grid' }, field('Current (A)', amps), field('Temp rise (°C)', rise), field('Copper (oz)', oz), field('Layer', layer)),
          h('div', { class: 'out row' }, h('span', { class: 'muted' }, 'Minimum width'), out)),
        radixCard())),
    update() {},
  };
}

function portsPage() {
  const list = h('div', { class: 'list' });
  const count = h('span', { class: 'mono blue' });
  return {
    el: page(
      heading('Localhost & Hardware Ports', 'Common dev-server ports on this machine, checked every few seconds.', count),
      h('div', { class: 'card' }, list)),
    update(s) {
      count.textContent = `${s.ports.length} TCP`;
      list.replaceChildren(...(s.ports.length
        ? s.ports.map((p) => h('div', null, h('span', { class: 'mono' }, `localhost:${p}`), h('button', { class: 'primary', onclick: () => go(`http://localhost:${p}`) }, 'Open')))
        : [h('p', { class: 'muted' }, 'Nothing is listening on the usual ports. Start a dev server and it will appear here.')]));
    },
  };
}

function bookmarksPage() {
  const groups = h('div', { class: 'col' });
  const name = h('input', { placeholder: 'New folder name', 'aria-label': 'New folder name' });
  const add = (e) => { e.preventDefault(); act('add-folder', name.value); name.value = ''; };
  let drawn = '';
  return {
    el: page(
      heading('Favorites', 'Press Ctrl+D or the star on any page to save it, then file it here.'),
      h('form', { class: 'wrap', onsubmit: add }, name, h('button', { class: 'primary' }, 'Add folder')),
      groups),
    update(s) {
      const next = JSON.stringify([s.folders, s.bookmarks]);
      if (next === drawn) return;
      drawn = next;
      const row = (b) => {
        const move = h('select', { 'aria-label': 'Folder', onchange: (e) => act('move-bookmark', { url: b.url, folder: e.target.value }) },
          h('option', { value: '' }, 'Favorites bar'), s.folders.map((f) => h('option', { value: f }, f)));
        move.value = b.folder || '';
        return h('div', null,
          h('input', { class: 'grow', value: b.title, 'aria-label': 'Name', onchange: (e) => act('rename-bookmark', { url: b.url, title: e.target.value }) }),
          move,
          h('button', { onclick: () => go(b.url), title: b.url }, 'Open'),
          h('button', { onclick: () => act('remove-bookmark', b.url) }, 'Remove'));
      };
      const group = (folder) => {
        const items = s.bookmarks.filter((b) => (b.folder || '') === folder);
        const del = h('button', { onclick: () => (del.textContent === 'Delete folder' ? (del.textContent = 'Sure?') : act('delete-folder', folder)) }, 'Delete folder');
        return h('div', { class: 'card' },
          folder
            ? h('div', { class: 'row' }, h('input', { value: folder, 'aria-label': 'Folder name', onchange: (e) => act('rename-folder', { from: folder, to: e.target.value }) }), del)
            : h('h2', null, 'Favorites bar'),
          h('div', { class: 'list' }, items.length ? items.map(row) : h('p', { class: 'muted' }, folder ? 'Empty folder.' : 'Nothing saved here yet.')));
      };
      groups.replaceChildren(group(''), ...s.folders.map(group));
    },
  };
}

function passwordsPage() {
  const list = h('div', { class: 'card' });
  let drawn = '';
  return {
    el: page(
      heading('Passwords', 'Encrypted on this computer. To sign in, press the key button next to the address.'),
      list),
    update(s) {
      const next = JSON.stringify([s.logins, s.never]);
      if (next === drawn) return;
      drawn = next;
      const rows = s.logins.map((l) => {
        const copy = h('button', { onclick: () => { act('copy-password', l.id); copy.textContent = 'Copied'; } }, 'Copy password');
        const del = h('button', { onclick: () => (del.textContent === 'Delete' ? (del.textContent = 'Sure?') : act('delete-password', l.id)) }, 'Delete');
        return h('div', null, h('span', { class: 'grow truncate' }, short(l.origin)), h('span', { class: 'muted truncate' }, l.username), copy, del);
      });
      const blocked = s.never.map((o) => h('div', null, h('span', { class: 'grow truncate' }, short(o)), h('span', { class: 'muted' }, 'Never saved'),
        h('button', { onclick: () => act('allow-saving', o) }, 'Ask again')));
      list.replaceChildren(h('div', { class: 'list' }, rows.length || blocked.length ? [...rows, ...blocked]
        : h('p', { class: 'muted' }, 'Nothing saved yet. Sign in to a site and Caliber will ask.')));
    },
  };
}

function workspacesPage() {
  const grid = h('div', { class: 'grid three' });
  const memory = h('span', { class: 'mono muted' });
  let drawn = '';
  return {
    el: page(
      heading('Workspaces', 'Group tabs by project.', h('button', { class: 'primary', onclick: () => act('new-space') }, 'New Workspace')),
      memory, grid),
    update(s) {
      memory.textContent = `Caliber is using about ${s.memoryMB} MB`;
      const next = JSON.stringify([s.current, s.spaces]);
      if (next === drawn || grid.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
      drawn = next;
      grid.replaceChildren(...s.spaces.map((w, i) => {
        const name = h('input', { value: w.name, 'aria-label': 'Workspace name', onchange: (e) => act('rename-space', { index: i, name: e.target.value }) });
        const active = i === s.current;
        const del = h('button', { onclick: () => (del.textContent === 'Delete' ? (del.textContent = 'Sure?') : act('delete-space', i)) }, 'Delete');
        return h('div', { class: 'card' },
          name,
          h('span', { class: `mono badge${active ? ' on' : ''}` }, active ? 'Active' : w.loaded ? 'Loaded' : 'Suspended'),
          h('div', { class: 'list' }, w.tabs.slice(0, 5).map((t) => h('div', null, h('span', { class: 'truncate' }, t)))),
          h('span', { class: 'grow' }),
          h('span', { class: 'mono muted' }, `${w.tabs.length} tab${w.tabs.length === 1 ? '' : 's'}${i < 4 ? ` · Ctrl+Shift+${i + 1}` : ''}`),
          h('div', { class: 'wrap' },
            !active && h('button', { class: 'primary', onclick: () => act('select-space', i) }, 'Switch'),
            !active && w.loaded && h('button', { onclick: () => act('suspend-space', i) }, 'Suspend'),
            s.spaces.length > 1 && del));
      }));
    },
  };
}

function settingsPage() {
  const themes = [['light', 'Warm Drafting Vellum', 'Light'], ['dark', 'Oscilloscope Charcoal', 'Dark'], ['system', 'Match System', 'Follows your OS']].map(([id, name, detail]) =>
    Object.assign(h('button', { class: 'outlined', onclick: () => act('theme', id) }, `${name} · ${detail}`), { theme: id }));
  const blocking = h('button', { class: 'chip', onclick: () => act('blocking') });
  const focus = h('button', { class: 'chip', onclick: () => act('focus') });
  const key = h('button', { class: 'chip', onclick: () => act('set-key', '') }, 'Remove AI key');
  const engine = h('select', { 'aria-label': 'Search engine', onchange: (e) => act('engine', e.target.value) });
  const makeDefault = h('button', { class: 'primary', onclick: () => act('default-browser') }, 'Make Caliber my default browser');
  const defaultCard = h('div', { class: 'card' }, h('h2', null, 'Default browser'),
    h('p', { class: 'muted' }, 'Windows opens its settings page, where you confirm the choice with “Set default”.'), h('div', { class: 'wrap' }, makeDefault));
  const keys = [['Search', 'Ctrl K'], ['Address bar', 'Ctrl L'], ['New / close tab', 'Ctrl T / W'], ['Split view', 'Ctrl \\'], ['Tools', 'Ctrl Shift P'], ['Workspace 1–4', 'Ctrl Shift 1–4'], ['Add to favorites', 'Ctrl D'], ['Favorites', 'Ctrl Shift O'], ['Focus mode', 'Ctrl Shift F'], ['AI panel', 'Ctrl Shift A'], ['DevTools', 'F12'], ['Find in page', 'Ctrl F'], ['Zoom', 'Ctrl + / − / 0'], ['Next tab', 'Ctrl Tab'], ['Reload', 'F5']];
  return {
    el: page(
      heading('Settings & Keyboard Shortcuts', 'Appearance, privacy and keys.'),
      h('div', { class: 'card' }, h('h2', null, 'Search engine'), h('div', { class: 'wrap' }, engine)),
      defaultCard,
      h('div', { class: 'card' }, h('h2', null, 'Appearance'), h('div', { class: 'wrap' }, themes)),
      h('div', { class: 'card' }, h('h2', null, 'Privacy'), h('div', { class: 'wrap' }, blocking, focus, h('button', { class: 'chip', onclick: () => act('clear-history') }, 'Clear history'), key)),
      h('div', { class: 'card' }, h('h2', null, 'Keyboard Shortcuts'), h('div', { class: 'list' }, keys.map(([name, k]) => h('div', null, h('span', null, name), h('kbd', null, k)))))),
    update(s) {
      if (!engine.options.length) engine.append(...s.engines.map((e) => h('option', { value: e.id }, e.name)));
      engine.value = s.engine;
      defaultCard.hidden = !s.windows;
      for (const t of themes) t.classList.toggle('on', t.theme === s.theme);
      blocking.textContent = `Ad blocking: ${s.blocking ? 'on' : 'off'}`;
      focus.textContent = `Focus mode: ${s.focus ? 'on' : 'off'}`;
      key.hidden = !s.hasKey;
    },
  };
}

window.PAGES = { 'new-tab': newTabPage, passwords: passwordsPage, tools: toolsPage, bench: benchPage, ports: portsPage, bookmarks: bookmarksPage, workspaces: workspacesPage, settings: settingsPage };
