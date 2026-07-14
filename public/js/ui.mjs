'use strict';

import { $ } from './dom.mjs';
import { escapeHtml, svgWarning } from './icons.mjs';
import { currentPack, invalidateFont, savePacks, selectPack, state, touch } from './state.mjs';

export function showStatus(msg, kind) {
  const el = $('#status');
  el.textContent = msg;
  el.className = 'status ' + (kind || 'ok');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 6000);
}

export function render() {
  renderPackList();
  const pack = currentPack();
  $('#empty-state').classList.toggle('hidden', !!pack);
  $('#pack-view').classList.toggle('hidden', !pack);
  if (!pack) return;

  $('#f-name').value = pack.name;
  $('#f-family').value = pack.family;
  $('#f-class').value = pack.className;
  $('#f-fix').checked = pack.fixSvg !== false;
  renderIcons();
}

export function renderPackList() {
  const list = $('#pack-list');
  list.innerHTML = '';
  const sorted = Object.values(state.packs).sort((a, b) => b.updatedAt - a.updatedAt);

  for (const p of sorted) {
    const el = document.createElement('div');
    el.className = 'pack-item' + (p.id === state.currentId ? ' active' : '');
    el.innerHTML = `<span class="pi-name">${escapeHtml(p.name)}</span><span class="pi-count">${p.icons.length}</span>`;
    el.onclick = () => {
      selectPack(p.id);
      render();
    };
    list.appendChild(el);
  }
}

export function renderIcons() {
  const pack = currentPack();
  const grid = $('#icon-grid');
  grid.innerHTML = '';
  $('#icon-count').textContent = pack.icons.length ? `(${pack.icons.length})` : '';
  $('#font-hint').textContent = state.fontLoaded
    ? 'The right preview shows the glyph from the built font'
    : 'Build the font to preview glyphs';

  for (const icon of pack.icons) {
    const card = document.createElement('div');
    card.className = 'icon-card';

    const warn = svgWarning(icon.svg);
    const glyphBox = state.fontLoaded
      ? `<div class="box box-glyph" style="font-family:'${state.loadedFamily}'">${String.fromCodePoint(icon.unicode)}<span class="tag">ttf</span></div>`
      : '';

    card.innerHTML = `
      ${warn ? `<span class="i-warn" title="${escapeHtml(warn)}">!</span>` : ''}
      <button class="i-del" title="Delete">x</button>
      <div class="previews">
        <div class="box box-svg">${icon.svg}<span class="tag">svg</span></div>
        ${glyphBox}
      </div>
      <input class="i-name" value="${escapeHtml(icon.name)}" spellcheck="false">
      <div class="i-code-row">U+<input class="i-code" value="${icon.unicode.toString(16)}" spellcheck="false"></div>
    `;

    const svgEl = card.querySelector('.box-svg svg');
    if (svgEl) {
      svgEl.removeAttribute('width');
      svgEl.removeAttribute('height');
      svgEl.setAttribute('width', '40');
      svgEl.setAttribute('height', '40');
    }

    card.querySelector('.i-del').onclick = () => {
      pack.icons = pack.icons.filter((i) => i !== icon);
      touch(pack);
      invalidateFont();
      render();
    };
    card.querySelector('.i-name').onchange = (e) => {
      icon.name = e.target.value.trim() || icon.name;
      e.target.value = icon.name;
      touch(pack);
      invalidateFont();
    };
    card.querySelector('.i-code').onchange = (e) => {
      const v = parseInt(e.target.value, 16);
      if (Number.isInteger(v) && v >= 0xe000 && v <= 0xf8ff && !pack.icons.some((i) => i !== icon && i.unicode === v)) {
        icon.unicode = v;
        touch(pack);
        invalidateFont();
      }
      e.target.value = icon.unicode.toString(16);
      renderIcons();
    };

    grid.appendChild(card);
  }
}

export function renderFontPreview() {
  const pack = currentPack();
  const section = $('#font-section');
  section.classList.remove('hidden');

  const size = +$('#size-range').value;
  $('#size-label').textContent = size + 'px';

  const wrap = $('#font-preview');
  wrap.innerHTML = '';
  for (const icon of pack.icons) {
    const item = document.createElement('div');
    item.className = 'fp-item';
    item.innerHTML = `
      <div class="fp-glyph" style="font-family:'${state.loadedFamily}';font-size:${size}px">${String.fromCodePoint(icon.unicode)}</div>
      <div class="fp-name">${escapeHtml(icon.name)}</div>`;
    wrap.appendChild(item);
  }

  $('#dart-code').textContent = state.lastDart;
  section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

export function deleteCurrentPack() {
  const pack = currentPack();
  if (!pack || !confirm(`Delete pack "${pack.name}" (${pack.icons.length} icons)?`)) return;
  delete state.packs[pack.id];
  savePacks();
  selectPack(Object.keys(state.packs)[0] || null);
  render();
}
