'use strict';

const { toDartIdentifier } = require('../utils/names');

const PUA_START = 0xe000;
const PUA_PREFERRED_START = 0xe900;
const PUA_END = 0xf8ff;

function isPrivateUseCodepoint(value) {
  return Number.isInteger(value) && value >= PUA_START && value <= PUA_END;
}

function isValidIconCodepoint(value) {
  return Number.isInteger(value) && value >= PUA_START && value <= 0x10ffff;
}

function codepointCandidates() {
  const values = [];
  for (let value = PUA_PREFERRED_START; value <= PUA_END; value++) values.push(value);
  for (let value = PUA_START; value < PUA_PREFERRED_START; value++) values.push(value);
  return values;
}

function normalizeIcons(icons) {
  if (!Array.isArray(icons) || icons.length === 0) {
    throw new Error('No icons to build');
  }

  const usedNames = new Set();
  const reservedCodes = new Set();
  const keepOriginalCode = icons.map((icon) => {
    const unicode = Number.parseInt(icon?.unicode, 10);
    if (!isValidIconCodepoint(unicode) || reservedCodes.has(unicode)) return false;
    reservedCodes.add(unicode);
    return true;
  });
  const availableCodes = codepointCandidates().filter((unicode) => !reservedCodes.has(unicode));
  let availableIndex = 0;

  return icons.map((icon, i) => {
    if (!icon || typeof icon.svg !== 'string' || !icon.svg.includes('<svg')) {
      throw new Error(`Icon #${i + 1}: invalid SVG`);
    }

    const baseName = toDartIdentifier(icon.name || `icon_${i + 1}`);
    let dartName = baseName;
    for (let n = 2; usedNames.has(dartName); n++) dartName = baseName + n;
    usedNames.add(dartName);

    let unicode = Number.parseInt(icon.unicode, 10);
    if (!keepOriginalCode[i]) unicode = availableCodes[availableIndex++];
    if (unicode === undefined) throw new Error('Too many icons: the Unicode Private Use Area is exhausted');
    return { svg: icon.svg, dartName, unicode, originalName: icon.name || dartName };
  });
}

module.exports = {
  codepointCandidates,
  isPrivateUseCodepoint,
  isValidIconCodepoint,
  normalizeIcons,
};
