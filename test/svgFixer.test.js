'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { prepareIcons, buildTtf } = require('../src/services/fontService');
const { fixSvg, isEmptyTrace, isFullCanvasTrace, traceSvg } = require('../src/services/svgFixer');

const tokenCircle = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="#141B34" stroke-linejoin="round" stroke-width="1.5"><path d="M11.538 7.253a.547.547 0 0 1 .924 0l.622.978a8.8 8.8 0 0 0 2.685 2.685l.978.622a.547.547 0 0 1 0 .924l-.978.622a8.8 8.8 0 0 0-2.685 2.685l-.622.978a.547.547 0 0 1-.924 0l-.622-.978a8.8 8.8 0 0 0-2.685-2.685l-.978-.622a.547.547 0 0 1 0-.924l.978-.622a8.8 8.8 0 0 0 2.685-2.685z"/><circle cx="12" cy="12" r="10"/></g></svg>';

test('rasterizes strokes and traces them back into a filled path', async () => {
  const fixed = await fixSvg(tokenCircle);

  assert.equal((fixed.match(/<path\b/g) || []).length, 1);
  assert.match(fixed, /fill="(?:black|#000)"/);
  assert.match(fixed, /stroke="none"/);
  assert.doesNotMatch(fixed, /<circle|<g\b/);
});

test('builds the raster-traced token-circle as a TTF glyph', async () => {
  const icons = [{ name: 'token-circle', originalName: 'token-circle', dartName: 'tokenCircle', unicode: 0xe900, svg: tokenCircle }];
  const prepared = await prepareIcons({ icons, fixSvg: true });
  const ttf = await buildTtf('RasterRegressionIcons', prepared);

  assert.ok(ttf.length > 500);
  assert.equal((prepared[0].svg.match(/<path\b/g) || []).length, 1);
});

test('retraces white foreground instead of returning an empty glyph', async () => {
  const whiteStroke = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="2"/></svg>';
  const fixed = await traceSvg(whiteStroke);

  assert.equal(isEmptyTrace(fixed), false);
  assert.equal(isFullCanvasTrace(fixed), false);
});

test('removes a white canvas background before retracing the icon', async () => {
  const whiteBackground = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path fill="#fff" d="M0 0h24v24H0z"/><circle cx="12" cy="12" r="6" fill="#000"/></svg>';
  const fixed = await traceSvg(whiteBackground);

  assert.equal(isEmptyTrace(fixed), false);
  assert.equal(isFullCanvasTrace(fixed), false);
});
