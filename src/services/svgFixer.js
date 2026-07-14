'use strict';

const crypto = require('crypto');
const fs = require('fs');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const SVGFixer = require('oslllo-svg-fixer');
const { FIX_CACHE_DIR } = require('../config/paths');

fs.mkdirSync(FIX_CACHE_DIR, { recursive: true });

const progress = { active: false, done: 0, total: 0, token: 0 };
let tokenCounter = 0;

async function fixSvg(svg) {
  const hash = crypto.createHash('sha1').update(svg).digest('hex');
  const cachedPath = path.join(FIX_CACHE_DIR, hash + '.svg');

  try {
    return await fsp.readFile(cachedPath, 'utf8');
  } catch {}

  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'fip-fix-'));

  try {
    const srcDir = path.join(tmp, 'in');
    const outDir = path.join(tmp, 'out');
    await fsp.mkdir(srcDir);
    await fsp.mkdir(outDir);
    await fsp.writeFile(path.join(srcDir, 'icon.svg'), svg);
    await SVGFixer(srcDir, outDir, { showProgressBar: false, throwIfDestinationDoesNotExist: false }).fix();
    const fixed = await fsp.readFile(path.join(outDir, 'icon.svg'), 'utf8');
    await fsp.writeFile(cachedPath, fixed);
    return fixed;
  } finally {
    fsp.rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}

async function fixIcons(icons) {
  const token = ++tokenCounter;
  const owns = () => progress.token === token;
  progress.token = token;
  progress.active = true;
  progress.done = 0;
  progress.total = icons.length;

  try {
    const out = [];
    let done = 0;

    for (const icon of icons) {
      let svg = icon.svg;
      try {
        svg = await fixSvg(icon.svg);
      } catch (err) {
        console.warn(`fixSvg failed for "${icon.originalName}": ${err.message}`);
      }
      out.push({ ...icon, svg });
      done++;
      if (owns()) progress.done = done;
    }

    return out;
  } finally {
    if (owns()) progress.active = false;
  }
}

function getFixProgress() {
  return progress;
}

module.exports = {
  fixIcons,
  getFixProgress,
};
