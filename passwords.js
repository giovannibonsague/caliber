// Saved sign-ins. A login is only ever matched to the exact site (scheme, host and port) it came from.
const originOf = (url) => {
  try { const u = new URL(url); return /^https?:$/.test(u.protocol) ? u.origin : ''; } catch { return ''; }
};
const forOrigin = (store, origin) => (origin ? store.logins.filter((l) => l.origin === origin) : []);

// What saving this sign-in would do: 'save', 'update' or '' for nothing.
function offer(store, origin, username, password) {
  if (!origin || !password || store.never.includes(origin)) return '';
  const known = forOrigin(store, origin).find((l) => l.username === username);
  if (!known) return 'save';
  return known.password === password ? '' : 'update';
}

function upsert(store, origin, username, password) {
  const known = forOrigin(store, origin).find((l) => l.username === username);
  if (known) known.password = password;
  else store.logins.push({ id: store.logins.reduce((n, l) => Math.max(n, l.id), 0) + 1, origin, username, password });
}

module.exports = { originOf, forOrigin, offer, upsert };
