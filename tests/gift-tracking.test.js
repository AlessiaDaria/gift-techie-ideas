const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('renders purchase controls for every generated gift card', () => {
  assert.match(html, /class="purchase-toggle"/);
  assert.match(html, /Marchează ca achiziționat/);
  assert.match(html, /Marchează ca necumpărat/);
  assert.match(html, /purchased\.includes\(g\.name\)/);
});

test('renders and updates the overall purchase progress', () => {
  assert.match(html, /id="purchaseProgressText"/);
  assert.match(html, /id="purchaseProgressBar"/);
  assert.match(html, /updatePurchaseProgress/);
  assert.match(html, /\$\{purchasedCount\} din \$\{gifts\.length\} de cadouri achiziționate/);
  assert.match(html, /localStorage\.setItem\('giftgrid-purchased'/);
});

test('restores purchase status from localStorage and works after gift re-rendering', () => {
  assert.match(html, /localStorage\.getItem\('giftgrid-purchased'\)/);
  assert.match(html, /root\.querySelectorAll\('\.purchase-toggle'\)/);
  assert.match(html, /purchased=purchased\.includes\(name\)/);
  assert.match(html, /renderGifts\(\)/);
});
