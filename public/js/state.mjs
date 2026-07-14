'use strict';

import { $ } from './dom.mjs';
import { uid } from './icons.mjs';

const LS_PACKS = 'fip.packs.v1';
const LS_CURRENT = 'fip.current.v1';

function loadPacks() {
  try {
    return JSON.parse(localStorage.getItem(LS_PACKS)) || {};
  } catch {
    return {};
  }
}

export const state = {
  packs: loadPacks(),
  currentId: localStorage.getItem(LS_CURRENT),
  fontLoaded: false,
  buildCounter: 0,
  loadedFamily: null,
  lastDart: '',
};

export function savePacks() {
  localStorage.setItem(LS_PACKS, JSON.stringify(state.packs));
}

export function currentPack() {
  return state.currentId && state.packs[state.currentId] ? state.packs[state.currentId] : null;
}

export function createPack(name) {
  const id = uid();
  state.packs[id] = {
    id,
    name: name || 'my_icons',
    family: '',
    className: '',
    icons: [],
    updatedAt: Date.now(),
  };
  savePacks();
  selectPack(id);
}

export function selectPack(id) {
  state.currentId = id;
  localStorage.setItem(LS_CURRENT, id || '');
  invalidateFont();
}

export function touch(pack) {
  pack.updatedAt = Date.now();
  savePacks();
}

export function invalidateFont() {
  state.fontLoaded = false;
  state.loadedFamily = null;
  $('#font-section')?.classList.add('hidden');
}

export function ensureCurrentPack() {
  if (currentPack()) return;
  const first = Object.values(state.packs).sort((a, b) => b.updatedAt - a.updatedAt)[0];
  state.currentId = first ? first.id : null;
}

export function packPayload() {
  const pack = currentPack();
  return {
    packageName: pack.name,
    family: pack.family || pack.name,
    className: pack.className || pack.family || pack.name,
    fixSvg: pack.fixSvg !== false,
    icons: pack.icons.map((i) => ({ name: i.name, unicode: i.unicode, svg: i.svg })),
  };
}
