// Runs beside web pages, in its own isolated world: the page can't call any of this.
const { ipcRenderer } = require('electron');

const visible = (el) => !el.disabled && el.getClientRects().length > 0;
const inputs = (root) => [...root.querySelectorAll('input')].filter(visible);
const isUser = (el) => ['text', 'email', 'tel'].includes(el.type);

function report(root) {
  const all = inputs(root);
  const secrets = all.filter((el) => el.type === 'password' && el.value);
  if (!secrets.length) { // the first step of a two-page sign-in
    const user = all.find((el) => isUser(el) && el.value && (el.type === 'email' || /user|email/i.test(`${el.autocomplete} ${el.name} ${el.id}`)));
    if (user) ipcRenderer.send('web-login', { username: user.value });
    return;
  }
  // On a change-password form, keep the new one rather than the old.
  const secret = secrets.find((el) => el.autocomplete === 'new-password') || (secrets.length > 2 ? secrets[1] : secrets[0]);
  const user = all.slice(0, all.indexOf(secrets[0])).reverse().find((el) => isUser(el) && el.value);
  ipcRenderer.send('web-login', { username: user ? user.value : '', password: secret.value });
}

// Many sites sign in without submitting a form, so clicks and Enter count too.
const signal = (e) => {
  if (!e.isTrusted) return;
  const el = e.target instanceof Element ? e.target : null;
  if (!el) return;
  if (e.type === 'keydown' && (e.key !== 'Enter' || el.tagName !== 'INPUT')) return;
  if (e.type === 'click' && !el.closest('button, input[type=submit], [role=button]')) return;
  report(el.closest('form') || document);
};
for (const type of ['submit', 'click', 'keydown']) window.addEventListener(type, signal, true);

ipcRenderer.on('fill-login', (_e, { origin, username, password }) => {
  if (window.location.origin !== origin) return;
  const all = inputs(document);
  const secret = all.find((el) => el.type === 'password');
  const before = secret ? all.slice(0, all.indexOf(secret)).reverse() : all;
  const user = before.find((el) => isUser(el) && (secret || el.type === 'email' || /user|email|login/i.test(`${el.autocomplete} ${el.name} ${el.id}`)));
  const set = (el, value) => {
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  if (user && username) set(user, username);
  if (secret) set(secret, password);
});
