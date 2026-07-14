'use strict';

import {
  addFiles,
  buildFont,
  downloadPackage,
  exportPack,
  importPack,
  promptNewPack,
  updatePackField,
} from './actions.mjs';
import { $ } from './dom.mjs';
import { currentPack, ensureCurrentPack, invalidateFont, state, touch } from './state.mjs';
import { deleteCurrentPack, render, renderFontPreview, showStatus } from './ui.mjs';

$('#btn-new-pack').onclick = promptNewPack;
$('#btn-delete-pack').onclick = deleteCurrentPack;

$('#f-fix').addEventListener('change', (e) => {
  const pack = currentPack();
  if (!pack) return;
  pack.fixSvg = e.target.checked;
  touch(pack);
  invalidateFont();
});

for (const [sel, key] of [['#f-name', 'name'], ['#f-family', 'family'], ['#f-class', 'className']]) {
  $(sel).addEventListener('change', (e) => updatePackField(key, e.target.value));
}

const dz = $('#dropzone');
dz.addEventListener('dragover', (e) => {
  e.preventDefault();
  dz.classList.add('drag');
});
dz.addEventListener('dragleave', () => dz.classList.remove('drag'));
dz.addEventListener('drop', (e) => {
  e.preventDefault();
  dz.classList.remove('drag');
  addFiles(e.dataTransfer.files);
});

$('#file-input').addEventListener('change', (e) => {
  addFiles(e.target.files);
  e.target.value = '';
});

$('#btn-build').onclick = buildFont;
$('#btn-download').onclick = downloadPackage;
$('#btn-export').onclick = exportPack;
$('#btn-import').onclick = () => $('#import-input').click();
$('#import-input').addEventListener('change', (e) => {
  if (e.target.files[0]) importPack(e.target.files[0]);
  e.target.value = '';
});
$('#size-range').addEventListener('input', () => {
  if (state.fontLoaded) renderFontPreview();
});
$('#btn-copy').onclick = async () => {
  await navigator.clipboard.writeText(state.lastDart);
  showStatus('Dart code copied.');
};

ensureCurrentPack();
render();
