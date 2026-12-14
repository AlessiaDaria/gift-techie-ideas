const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scriptStart = html.indexOf("let purchased=JSON.parse");
const scriptEnd = html.indexOf('</script>', scriptStart);
assert.notEqual(scriptStart, -1, 'gift tracking script exists in index.html');
const trackingScript = html.slice(scriptStart, scriptEnd);
const gifts = [{ name: 'Set de cabluri organizatoare' }, { name: 'Boxă Bluetooth portabilă' }];

class MockElement {
  constructor(className = '') {
    this.className = className;
    this.classes = new Set(className.split(/\s+/).filter(Boolean));
    this.classList = {
      toggle: (name, force) => {
        if (force) this.classes.add(name);
        else this.classes.delete(name);
      }
    };
    this.attributes = {};
    this.children = [];
    this.dataset = {};
  }

  append(...children) {
    this.children.push(...children);
  }

  appendChild(child) {
    this.children.push(child);
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  insertAdjacentElement(_position, element) {
    this.nextElement = element;
  }

  querySelector(selector) {
    return this.elements[selector];
  }

  querySelectorAll(selector) {
    return selector === '.idea' ? this.cards : [];
  }
}

function createApp(storage = new Map()) {
  const root = new MockElement();
  const ideasHead = new MockElement();
  const document = {
    head: new MockElement(),
    createElement: () => new MockElement(),
    getElementById: id => id === 'ideas' ? root : null,
    querySelector: selector => selector === '.ideas-head' ? ideasHead : null
  };
  const localStorage = {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, value)
  };
  const context = {
    document,
    gifts,
    localStorage,
    toast: () => {},
    renderGifts: () => {
      root.cards = gifts.map(gift => {
        const saveButton = new MockElement();
        saveButton.dataset.name = gift.name;
        const content = new MockElement();
        const card = new MockElement('panel idea');
        card.elements = { '.save': saveButton, '.idea-content': content };
        return card;
      });
    }
  };

  vm.runInNewContext(trackingScript, context);

  return {
    context,
    progress: ideasHead.nextElement,
    cards: () => root.cards
  };
}

test('marks a gift as purchased and updates overall progress', () => {
  const app = createApp();
  const purchaseButton = app.cards()[0].querySelector('.idea-content').children[0];

  assert.equal(purchaseButton.textContent, 'Marchează ca cumpărat');
  purchaseButton.onclick();

  assert.equal(app.cards()[0].classes.has('purchased'), true);
  assert.equal(app.cards()[0].querySelector('.idea-content').children[0].attributes['aria-pressed'], 'true');
  assert.equal(app.progress.children[0].textContent, '1 din 2 cadouri cumpărate');
  assert.equal(app.progress.children[1].value, 1);
});

test('persists the purchased status and restores it after reloading', () => {
  const storage = new Map();
  const app = createApp(storage);
  app.cards()[0].querySelector('.idea-content').children[0].onclick();

  assert.deepEqual(JSON.parse(storage.get('giftgrid-purchased')), [gifts[0].name]);

  const reloadedApp = createApp(storage);
  const restoredCard = reloadedApp.cards()[0];
  const restoredButton = restoredCard.querySelector('.idea-content').children[0];

  assert.equal(restoredCard.classes.has('purchased'), true);
  assert.equal(restoredButton.textContent, 'Marchează ca necumpărat');
  assert.equal(restoredButton.attributes['aria-pressed'], 'true');
  assert.equal(reloadedApp.progress.children[1].value, 1);
});

test('allows a purchased gift to be marked as not purchased', () => {
  const storage = new Map([['giftgrid-purchased', JSON.stringify([gifts[0].name])]]);
  const app = createApp(storage);

  app.cards()[0].querySelector('.idea-content').children[0].onclick();

  assert.deepEqual(JSON.parse(storage.get('giftgrid-purchased')), []);
  assert.equal(app.cards()[0].classes.has('purchased'), false);
  assert.equal(app.progress.children[1].value, 0);
});
