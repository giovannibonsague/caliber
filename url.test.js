const test = require('node:test');
const assert = require('node:assert');
const { toURL, isDistraction } = require('./url');

test('address bar input', () => {
  assert.equal(toURL('3000'), 'http://localhost:3000');
  assert.equal(toURL('localhost:5173/x'), 'http://localhost:5173/x');
  assert.equal(toURL('github.com/giovannibonsague'), 'https://github.com/giovannibonsague');
  assert.equal(toURL('how to exit vim'), 'https://www.google.com/search?q=how%20to%20exit%20vim');
  assert.equal(toURL('javascript:alert(1)'), 'https://www.google.com/search?q=javascript%3Aalert(1)');
});

test('focus list matches subdomains only', () => {
  assert.ok(isDistraction('https://www.youtube.com/watch'));
  assert.ok(!isDistraction('https://notyoutube.com'));
  assert.ok(!isDistraction('https://netflix.com.example.org'));
});

const { pageOf } = require('./url');
const calc = require('./calc');

test('internal pages', () => {
  assert.equal(toURL('caliber://bench'), 'caliber://bench');
  assert.equal(pageOf('caliber://constructor'), 'new-tab');
  assert.equal(pageOf('https://example.com'), null);
});

test('bench maths', () => {
  assert.deepEqual(calc.radix('0x4A'), { dec: '74', hex: '0x4A', bin: '0100 1010' });
  assert.equal(calc.radix('4294967296'), null);
  assert.equal(calc.radix('12abc'), null);
  assert.equal(calc.rcCutoff(4700, 100).toFixed(1), '338.6');
  const w = calc.traceWidth({ amps: 5, rise: 10, ounces: 2 });
  assert.ok(Math.abs(w.mm - 1.38) < 0.02, String(w.mm));
});

test('address autocomplete', () => {
  const seen = ['https://www.github.com/a/repo', 'http://localhost:5173/'];
  assert.equal(calc.complete('git', seen), 'github.com');
  assert.equal(calc.complete('github.com/a', seen), 'github.com/a/repo');
  assert.equal(calc.complete('Loc', seen), 'Localhost:5173');
  assert.equal(calc.complete('how to', seen), null);
  assert.equal(calc.complete('zzz', seen), null);
});

test('search engine choice and command-line addresses', () => {
  assert.equal(toURL('a b', 'bing'), 'https://www.bing.com/search?q=a%20b');
  assert.equal(toURL('a b', 'nonsense'), 'https://www.google.com/search?q=a%20b');
  const { urlFromArgs } = require('./url');
  assert.equal(urlFromArgs(['Caliber.exe', '--flag', 'https://example.com/']), 'https://example.com/');
  assert.equal(urlFromArgs(['Caliber.exe', 'file:///c:/x', 'javascript:1']), '');
});
