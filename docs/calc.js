// Pure bench maths, shared by the pages and the tests.
(function (root) {
  function radix(text) {
    const s = String(text).trim();
    if (!/^(0x[0-9a-f]+|0b[01]+|\d+)$/i.test(s)) return null;
    const n = Number(s);
    if (n > 0xffffffff) return null;
    return {
      dec: String(n),
      hex: '0x' + n.toString(16).toUpperCase(),
      bin: n.toString(2).padStart(Math.ceil(Math.max(8, n.toString(2).length) / 4) * 4, '0').replace(/(.{4})(?=.)/g, '$1 '),
    };
  }
  function rcCutoff(ohms, nanofarads) {
    if (!(ohms > 0 && nanofarads > 0)) return null;
    return 1 / (2 * Math.PI * ohms * nanofarads * 1e-9);
  }
  // IPC-2221: I = k * dT^0.44 * A^0.725, with A in square mils.
  function traceWidth({ amps, rise, ounces, internal }) {
    if (!(amps > 0 && rise > 0 && ounces > 0)) return null;
    const k = internal ? 0.024 : 0.048;
    const area = (amps / (k * rise ** 0.44)) ** (1 / 0.725);
    const mil = area / (ounces * 1.378);
    return { mil, mm: mil * 0.0254 };
  }
  // Address bar autocomplete: the site name first, then the whole address.
  function complete(typed, urls) {
    const t = typed.toLowerCase();
    if (!t || /\s/.test(t)) return null;
    const bare = urls.map((u) => u.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''));
    const hit = [...bare.map((u) => u.split('/')[0]), ...bare, ...urls]
      .find((u) => u.length > typed.length && u.toLowerCase().startsWith(t));
    return hit ? typed + hit.slice(typed.length) : null;
  }
  const api = { radix, rcCutoff, traceWidth, complete };
  if (typeof module !== 'undefined') module.exports = api; else root.calc = api;
})(this);
