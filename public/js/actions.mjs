'use strict';

import { buildFont as buildFontRequest, downloadPackage as downloadPackageRequest, startFixPolling } from './api.mjs';
import { $ } from './dom.mjs';
import { baseName, nextCodepoint, syncBuiltCodepoints, uid } from './icons.mjs';
import {
  createPack,
  currentPack,
  invalidateFont,
  packPayload,
  savePacks,
  selectPack,
  state,
  touch,
} from './state.mjs';
import { render, renderFontPreview, renderIcons, renderPackList, showStatus } from './ui.mjs';

export async function addFiles(fileList) {
  const pack = currentPack();
  if (!pack) return;

  const files = [...fileList].filter((f) => /\.svg$/i.test(f.name) || f.type === 'image/svg+xml');
  if (!files.length) {
    showStatus('No SVG files found in the selection.', 'err');
    return;
  }

  let added = 0;
  let skipped = 0;

  for (const file of files) {
    const text = await file.text();
    if (!text.includes('<svg')) {
      skipped++;
      continue;
    }
    pack.icons.push({
      id: uid(),
      name: baseName(file.name),
      unicode: nextCodepoint(pack),
      svg: text,
    });
    added++;
  }

  touch(pack);
  invalidateFont();
  render();
  showStatus(`Icons added: ${added}${skipped ? `, skipped (not SVG): ${skipped}` : ''}`);
}

export async function buildFont() {
  const pack = currentPack();
  if (!pack || !pack.icons.length) {
    showStatus('The pack has no icons.', 'err');
    return;
  }

  const btn = $('#btn-build');
  btn.disabled = true;
  btn.textContent = 'Building...';
  const stopPolling = startFixPolling(btn);

  try {
    const data = await buildFontRequest(packPayload());
    if (syncBuiltCodepoints(pack, data.icons)) touch(pack);
    const bytes = Uint8Array.from(atob(data.ttf), (c) => c.charCodeAt(0));
    state.loadedFamily = `${data.family}_build_${++state.buildCounter}`;
    const face = new FontFace(state.loadedFamily, bytes.buffer);
    await face.load();
    document.fonts.add(face);
    state.fontLoaded = true;
    state.lastDart = data.dart;

    renderIcons();
    renderFontPreview();
    showStatus(`Font built: ${data.icons.length} glyphs.`);
  } catch (err) {
    showStatus('Error: ' + err.message, 'err');
  } finally {
    stopPolling();
    btn.disabled = false;
    btn.textContent = 'Build font';
  }
}

export async function downloadPackage() {
  const pack = currentPack();
  if (!pack || !pack.icons.length) {
    showStatus('The pack has no icons.', 'err');
    return;
  }

  const btn = $('#btn-download');
  const baseText = btn.textContent;
  btn.disabled = true;
  const stopPolling = startFixPolling(btn);

  try {
    const data = await downloadPackageRequest(packPayload());
    const a = document.createElement('a');
    a.href = URL.createObjectURL(data.blob);
    a.download = data.fileName;
    a.click();
    URL.revokeObjectURL(a.href);
    showStatus('Flutter package downloaded.');
  } catch (err) {
    showStatus('Error: ' + err.message, 'err');
  } finally {
    stopPolling();
    btn.disabled = false;
    btn.textContent = baseText;
  }
}

export function exportPack() {
  const pack = currentPack();
  if (!pack) return;

  const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${pack.name || 'pack'}.iconpack.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function importPack(file) {
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.icons)) throw new Error('missing icons field');
    const id = uid();
    state.packs[id] = {
      id,
      name: String(data.name || 'imported_pack'),
      family: String(data.family || ''),
      className: String(data.className || ''),
      icons: data.icons
        .filter((i) => i && typeof i.svg === 'string')
        .map((i) => ({
          id: uid(),
          name: String(i.name || 'icon'),
          unicode: Number.isInteger(i.unicode) ? i.unicode : 0xe900,
          svg: i.svg,
        })),
      updatedAt: Date.now(),
    };
    savePacks();
    selectPack(id);
    showStatus(`Imported pack "${state.packs[id].name}" (${state.packs[id].icons.length} icons).`);
    render();
  } catch (err) {
    showStatus('Import failed: ' + err.message, 'err');
  }
}

export function promptNewPack() {
  const name = prompt('Pack name (Flutter package name):', 'my_icons');
  if (name === null) return;
  createPack(name.trim() || 'my_icons');
  render();
}

export function updatePackField(key, value) {
  const pack = currentPack();
  if (!pack) return;
  pack[key] = value.trim();
  touch(pack);
  invalidateFont();
  renderPackList();
}
