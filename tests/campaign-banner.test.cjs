const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { load } = require('./helpers.cjs');

const { CampaignBanner } = load('src/features/public/components/campaign-banner.tsx', {
  'next/image': () => null,
});

test('HTML campaign applies separate CSS and links the whole banner', () => {
  const html = renderToStaticMarkup(React.createElement(CampaignBanner, {
    banner: { enabled: true, mode: 'HTML', html: '<html><head><style>img { width: 50%; }</style></head><body><img src="/yalda.png"></body></html>', css: 'img { width: 100%; }', targetUrl: '/campaign', height: 60, title: 'Yalda' },
  }));
  assert.match(html, /<iframe[^>]+srcDoc=/);
  assert.match(html, /width: 100%/);
  assert.ok(html.indexOf('width: 50%') < html.indexOf('width: 100%'));
  assert.match(html, /href="\/campaign"/);
  assert.match(html, /aria-label="Yalda"/);
});

test('disabled campaign does not render', () => {
  assert.equal(renderToStaticMarkup(React.createElement(CampaignBanner, { banner: { enabled: false } })), '');
});
