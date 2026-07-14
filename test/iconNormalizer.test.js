'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { normalizeIcons } = require('../src/services/iconNormalizer');

const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M4 4h16v16H4z"/></svg>';

test('reassigns duplicate codepoints without changing the first glyph', () => {
  const icons = normalizeIcons([
    { name: 'circle', unicode: 0xe900, svg },
    { name: 'square', unicode: 0xe900, svg },
  ]);

  assert.equal(icons[0].unicode, 0xe900);
  assert.notEqual(icons[1].unicode, icons[0].unicode);
});

test('preserves unique codepoints in existing large packs', () => {
  const input = Array.from({ length: 4448 }, (_, index) => ({
    name: `icon-${index}`,
    unicode: 0xe900 + index,
    svg,
  }));
  const icons = normalizeIcons(input);
  const codes = icons.map((icon) => icon.unicode);

  assert.equal(new Set(codes).size, input.length);
  assert.deepEqual(codes, input.map((icon) => icon.unicode));
  assert.ok(codes.at(-1) > 0xf8ff);
});

test('synchronizes server-assigned codepoints back into the browser pack', async () => {
  const { syncBuiltCodepoints } = await import('../public/js/icons.mjs');
  const pack = { icons: [{ unicode: 0xe900 }, { unicode: 0xe900 }] };

  assert.equal(syncBuiltCodepoints(pack, [{ unicode: 0xe900 }, { unicode: 0xe901 }]), true);
  assert.deepEqual(pack.icons.map((icon) => icon.unicode), [0xe900, 0xe901]);
});
