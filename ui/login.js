const $ = (id) => document.getElementById(id);
$('server').textContent = new URLSearchParams(location.search).get('server');
document.querySelector('form').onsubmit = (e) => {
  e.preventDefault();
  window.login.send({ user: $('user').value, password: $('password').value });
};
$('cancel').onclick = () => window.login.send(null);
onkeydown = (e) => { if (e.key === 'Escape') window.login.send(null); };
