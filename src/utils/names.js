'use strict';

const DART_KEYWORDS = new Set([
  'abstract', 'as', 'assert', 'async', 'await', 'break', 'case', 'catch',
  'class', 'const', 'continue', 'covariant', 'default', 'deferred', 'do',
  'dynamic', 'else', 'enum', 'export', 'extends', 'extension', 'external',
  'factory', 'false', 'final', 'finally', 'for', 'function', 'get', 'hide',
  'if', 'implements', 'import', 'in', 'interface', 'is', 'late', 'library',
  'mixin', 'new', 'null', 'on', 'operator', 'part', 'required', 'rethrow',
  'return', 'set', 'show', 'static', 'super', 'switch', 'sync', 'this',
  'throw', 'true', 'try', 'typedef', 'var', 'void', 'while', 'with', 'yield',
]);

function toDartIdentifier(name) {
  const parts = String(name).split(/[^a-zA-Z0-9]+/).filter(Boolean);
  if (!parts.length) return 'icon';
  let id = parts
    .map((p, i) => (i === 0 ? p[0].toLowerCase() : p[0].toUpperCase()) + p.slice(1))
    .join('');
  if (/^[0-9]/.test(id)) id = 'i' + id[0].toUpperCase() + id.slice(1);
  if (DART_KEYWORDS.has(id)) id += 'Icon';
  return id;
}

function toPascalCase(name) {
  const parts = String(name).split(/[^a-zA-Z0-9]+/).filter(Boolean);
  if (!parts.length) return 'MyIcons';
  let out = parts.map((p) => p[0].toUpperCase() + p.slice(1)).join('');
  if (/^[0-9]/.test(out)) out = 'I' + out;
  return out;
}

function toSnakeCase(name) {
  let id = String(name)
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  if (!id) id = 'my_icons';
  if (/^[0-9]/.test(id)) id = 'p' + id;
  return id;
}

module.exports = {
  toDartIdentifier,
  toPascalCase,
  toSnakeCase,
};
