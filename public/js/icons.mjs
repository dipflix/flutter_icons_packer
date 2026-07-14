'use strict';

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function nextCodepoint(pack) {
  const used = new Set(pack.icons.map((i) => i.unicode));
  for (let cp = 0xe900; cp <= 0xf8ff; cp++) {
    if (!used.has(cp)) return cp;
  }
  for (let cp = 0xe000; cp < 0xe900; cp++) {
    if (!used.has(cp)) return cp;
  }
  throw new Error('The Unicode Private Use Area is exhausted');
}

export function syncBuiltCodepoints(pack, builtIcons) {
  let changed = false;
  for (let index = 0; index < pack.icons.length; index++) {
    const unicode = builtIcons[index]?.unicode;
    if (!Number.isInteger(unicode) || pack.icons[index].unicode === unicode) continue;
    pack.icons[index].unicode = unicode;
    changed = true;
  }
  return changed;
}

export function baseName(fileName) {
  return fileName.replace(/\.svg$/i, '').trim();
}

export function svgWarning(svg) {
  const hasStroke = /stroke\s*=\s*"(?!none)[^"]+"|stroke\s*:\s*(?!none)/i.test(svg);
  const hasImage = /<image[\s>]/i.test(svg);
  const hasText = /<text[\s>]/i.test(svg);
  const warns = [];
  if (hasStroke) warns.push('Stroke detected. Convert strokes to outlines before building.');
  if (hasText) warns.push('<text> detected. Convert text to paths before building.');
  if (hasImage) warns.push('<image> detected. Raster images cannot be converted.');
  return warns.join('\n');
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
