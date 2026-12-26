const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');

test('the phone app uses the same logic as the desktop app', () => {
  for (const name of ['ai.js', 'url.js', 'calc.js']) assert.equal(fs.readFileSync(`docs/${name}`, 'utf8'), fs.readFileSync(name, 'utf8'), name);
});
