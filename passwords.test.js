const test = require('node:test');
const assert = require('node:assert');
const { originOf, forOrigin, offer, upsert } = require('./passwords');

test('saved sign-ins stay with their own site', () => {
  const store = { logins: [], never: [] };
  const site = originOf('https://example.com/login?x=1');
  assert.equal(offer(store, site, 'gio', 'a'), 'save');
  upsert(store, site, 'gio', 'a');
  assert.equal(offer(store, site, 'gio', 'a'), '');
  assert.equal(offer(store, site, 'gio', 'b'), 'update');
  upsert(store, site, 'gio', 'b');
  assert.equal(store.logins.length, 1);
  for (const other of ['http://example.com/', 'https://example.com.evil.test/', 'https://sub.example.com/', 'file:///x', 'caliber://settings']) {
    assert.deepEqual(forOrigin(store, originOf(other)), [], other);
  }
  store.never.push('https://no.test');
  assert.equal(offer(store, 'https://no.test', 'gio', 'a'), '');
});
