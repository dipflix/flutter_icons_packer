'use strict';

const { toDartIdentifier } = require('../utils/names');

function normalizeIcons(icons) {
  if (!Array.isArray(icons) || icons.length === 0) {
    throw new Error('No icons to build');
  }

  const usedNames = new Set();
  const usedCodes = new Set();

  return icons.map((icon, i) => {
    if (!icon || typeof icon.svg !== 'string' || !icon.svg.includes('<svg')) {
      throw new Error(`Icon #${i + 1}: invalid SVG`);
    }

    const baseName = toDartIdentifier(icon.name || `icon_${i + 1}`);
    let dartName = baseName;
    for (let n = 2; usedNames.has(dartName); n++) dartName = baseName + n;
    usedNames.add(dartName);

    let unicode = parseInt(icon.unicode, 10);
    if (!Number.isInteger(unicode) || unicode < 0xe000 || unicode > 0xf8ff) {
      unicode = 0xe900 + i;
    }
    while (usedCodes.has(unicode)) unicode += 1;
    usedCodes.add(unicode);

    return { svg: icon.svg, dartName, unicode, originalName: icon.name || dartName };
  });
}

module.exports = {
  normalizeIcons,
};
