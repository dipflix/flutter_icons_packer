'use strict';

const { Readable } = require('stream');
const SVGIcons2SVGFontStream = require('svgicons2svgfont');
const svg2ttf = require('svg2ttf');
const { normalizeIcons } = require('./iconNormalizer');
const { fixIcons } = require('./svgFixer');

async function prepareIcons(payload) {
  const icons = normalizeIcons(payload.icons);
  return payload.fixSvg === false ? icons : fixIcons(icons);
}

function buildSvgFont(family, icons) {
  return new Promise((resolve, reject) => {
    const fontStream = new SVGIcons2SVGFontStream({
      fontName: family,
      fontHeight: 1000,
      normalize: true,
      centerHorizontally: true,
      descent: 0,
      log: () => {},
    });

    let svgFont = '';
    fontStream
      .on('data', (chunk) => { svgFont += chunk.toString('utf8'); })
      .on('end', () => resolve(svgFont))
      .on('error', reject);

    for (const icon of icons) {
      const glyph = new Readable();
      glyph.push(icon.svg);
      glyph.push(null);
      glyph.metadata = {
        unicode: [String.fromCodePoint(icon.unicode)],
        name: icon.dartName,
      };
      fontStream.write(glyph);
    }

    fontStream.end();
  });
}

async function buildTtf(family, icons) {
  const svgFont = await buildSvgFont(family, icons);
  return Buffer.from(svg2ttf(svgFont, {}).buffer);
}

module.exports = {
  prepareIcons,
  buildTtf,
};
