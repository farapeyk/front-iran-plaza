const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { load } = require('./helpers.cjs');

const root = path.join(__dirname, '..');

test('the Yalda artwork is one linked banner with local assets', () => {
  const { YaldaBanner } = load('src/features/public/components/yalda-banner.tsx');
  const html = renderToStaticMarkup(React.createElement(YaldaBanner));
  assert.match(html, /<a class="yalda" href="https:\/\/yalda\.naghshafarinnovin\.ir\/"/);
  assert.equal((html.match(/<a\b/g) || []).length, 1);
  assert.match(html, /چله طلایی ایران پلازا/);
  for (const asset of ['background', 'brands', 'pomegranate', 'headline', 'offer', 'cta', 'neon', 'decor']) {
    assert.ok(fs.existsSync(path.join(root, 'public/campaigns/yalda', `${asset}.webp`)), asset);
  }
});

test('the banner precedes all page content in the root layout', () => {
  const layout = fs.readFileSync(path.join(root, 'src/app/layout.tsx'), 'utf8');
  assert.ok(layout.indexOf('<YaldaBanner />') > -1);
  assert.ok(layout.indexOf('<YaldaBanner />') < layout.indexOf('{children}'));
});
