'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('./version-route.js'), 'utf8');
const base = 'https://am1ya520.github.io/snowletter-for-you/';

function resolve(href) {
  let target;
  const root = { hidden: false };
  vm.runInNewContext(source, {
    URL,
    location: { href, protocol: new URL(href).protocol, replace: value => { target = value; } },
    document: { documentElement: root }
  });
  return [target, root.hidden];
}

for (const page of ['', 'index.html', 'letter2.html']) {
  for (const version of ['1', '2', '3', '3.1', '3.2', '', '3.3&v=3.2']) {
    assert.deepEqual(resolve(base + page + '?v=' + version + '&lite=1#letter'), [base + 'expired.html', true]);
  }
  assert.deepEqual(resolve(base + page + '?lite=1&open=1#letter'), [base + page + '?lite=1&open=1&v=3.3#letter', false]);
  assert.deepEqual(resolve(base + page + '?v=3.3'), [undefined, false]);
  assert.deepEqual(resolve(base + page + '?v=3.3&v=3.3'), [base + page + '?v=3.3', false]);
}
assert.deepEqual(resolve('file:///site/index.html'), [undefined, false]);
for (const page of ['index.html', 'letter2.html']) {
  assert.match(fs.readFileSync(require.resolve('./' + page), 'utf8'), /<script src="\.\/version-route\.js\?v=3\.3"><\/script>/);
}
assert.match(fs.readFileSync(require.resolve('./expired.html'), 'utf8'), /href="\.\/\?v=3\.3"/);
console.log('Version routing, lite/return URL preservation, and local preview checks passed.');
