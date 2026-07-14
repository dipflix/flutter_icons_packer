'use strict';

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function nextCodepoint(pack) {
  let cp = 0xe900;
  const used = new Set(pack.icons.map((i) => i.unicode));
  while (used.has(cp)) cp++;
  return cp;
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
