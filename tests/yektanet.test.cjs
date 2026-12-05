const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('Yektanet bootstrap loads from the site-wide head before hydration', () => {
  const layout = fs.readFileSync(path.join(__dirname, '../src/app/layout.tsx'), 'utf8');
  const head = layout.indexOf('<head>');
  const script = layout.match(/<Script id="yektanet-analytics" strategy="beforeInteractive">\s*\{`([\s\S]*?)`\}\s*<\/Script>/);
  assert.ok(head >= 0);
  assert.ok(script);
  assert.ok(head < layout.indexOf(script[0]));
  assert.ok(layout.indexOf(script[0]) < layout.indexOf('<body'));

  const inserted = [];
  const window = {};
  const document = {
    createElement: () => ({ dataset: {} }),
    getElementsByTagName: () => [{ parentNode: { insertBefore: element => inserted.push(element) } }],
  };
  vm.runInNewContext(script[1], { window, document, Date });

  assert.equal(window.yektanetAnalyticsObject, 'yektanet');
  window.yektanet('event', 'test');
  assert.deepEqual(Array.from(window.yektanet.q[0]), ['event', 'test']);
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].id, 'ua-script-G6gs1bvB');
  assert.equal(inserted[0].dataset.analyticsobject, 'yektanet');
  assert.equal(inserted[0].async, 1);
  assert.match(inserted[0].src, /^https:\/\/cdn\.yektanet\.ir\/rg_woebegone\/scripts_v3\/G6gs1bvB\/rg\.complete\.js\?v=/);
});
