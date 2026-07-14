'use strict';

const crypto = require('crypto');
const fs = require('fs');
const fsp = require('fs/promises');
const os = require('os');
const path = require('path');
const { Worker } = require('worker_threads');
const domino = require('domino');
const fixSvgString = require('oslllo-svg-fixer/src/string-fixer');
const { FIX_CACHE_DIR } = require('../config/paths');

fs.mkdirSync(FIX_CACHE_DIR, { recursive: true });

const CACHE_VERSION = 'raster-trace-v3';
const TRACE_RESOLUTION = 600;
const progress = { active: false, done: 0, total: 0, token: 0 };
let tokenCounter = 0;

function cachePath(svg) {
  const hash = crypto.createHash('sha1').update(CACHE_VERSION).update('\0').update(svg).digest('hex');
  return path.join(FIX_CACHE_DIR, hash + '.svg');
}

function tracePathData(svg) {
  return svg.match(/<path\b[^>]*\bd=["']([^"']*)["']/i)?.[1] || '';
}

function isEmptyTrace(svg) {
  return !tracePathData(svg).trim();
}

function isFullCanvasTrace(svg) {
  const viewBox = svg.match(/\bviewBox=["']([^"']+)["']/i)?.[1]
    ?.trim().split(/[\s,]+/).map(Number);
  const d = tracePathData(svg);
  if (!viewBox || viewBox.length !== 4 || !d || /[CQAST]/i.test(d)) return false;

  const values = [...d.matchAll(/-?(?:\d+\.?\d*|\.\d+)/g)].map((match) => Number(match[0]));
  const xs = values.filter((value, index) => index % 2 === 0);
  const ys = values.filter((value, index) => index % 2 === 1);
  if (!xs.length || !ys.length) return false;

  const [x, y, width, height] = viewBox;
  const epsilon = Math.max(width, height) * 0.005;
  return Math.min(...xs) <= x + epsilon
    && Math.max(...xs) >= x + width - epsilon
    && Math.min(...ys) <= y + epsilon
    && Math.max(...ys) >= y + height - epsilon;
}

function paintValue(element, name) {
  const attribute = element.getAttribute(name);
  if (attribute) return attribute.trim().toLowerCase();
  return element.getAttribute('style')?.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, 'i'))?.[1]
    ?.trim().toLowerCase() || '';
}

function isWhitePaint(value) {
  return value === '#fff' || value === '#ffffff' || value === 'white' || value === 'rgb(255,255,255)';
}

function removeWhiteBackground(svg) {
  const document = domino.createWindow(svg).document;
  const root = document.querySelector('svg');
  const shapes = [...root.querySelectorAll('path,rect,circle,ellipse,polygon,polyline')];
  if (shapes.length < 2) return svg;

  const background = shapes.find((element) => isWhitePaint(paintValue(element, 'fill')));
  if (!background) return svg;
  background.remove();
  return root.outerHTML;
}

function normalizePaints(svg) {
  const document = domino.createWindow(svg).document;
  const root = document.querySelector('svg');

  for (const element of [root, ...root.querySelectorAll('*')]) {
    for (const attribute of ['fill', 'stroke', 'color']) {
      const value = element.getAttribute(attribute)?.trim().toLowerCase();
      if (value && value !== 'none' && value !== 'transparent' && !value.startsWith('url(')) {
        element.setAttribute(attribute, '#000');
      }
    }
    const style = element.getAttribute('style');
    if (style) {
      element.setAttribute('style', style.replace(/(^|;)\s*(fill|stroke|color)\s*:\s*(?!none\b|transparent\b|url\()[^;]+/gi, '$1$2:#000'));
    }
  }
  return root.outerHTML.replaceAll('currentColor', '#000');
}

async function traceSvg(svg) {
  const source = svg.replaceAll('currentColor', '#000');
  let fixed = await fixSvgString(source, TRACE_RESOLUTION);

  if (isFullCanvasTrace(fixed)) {
    const withoutBackground = removeWhiteBackground(source);
    if (withoutBackground !== source) {
      const retry = await fixSvgString(normalizePaints(withoutBackground), TRACE_RESOLUTION);
      if (!isEmptyTrace(retry) && !isFullCanvasTrace(retry)) fixed = retry;
    }
  } else if (isEmptyTrace(fixed)) {
    const retry = await fixSvgString(normalizePaints(source), TRACE_RESOLUTION);
    if (!isEmptyTrace(retry)) fixed = retry;
  }

  if (isFullCanvasTrace(fixed)) throw new Error('Raster trace produced a full-canvas rectangle');
  if (isEmptyTrace(fixed)) throw new Error('Raster trace produced an empty glyph');

  return fixed;
}

async function fixSvg(svg) {
  const cachedPath = cachePath(svg);
  try {
    const cached = await fsp.readFile(cachedPath, 'utf8');
    if (!isEmptyTrace(cached) && !isFullCanvasTrace(cached)) return cached;
  } catch {}

  const fixed = await traceSvg(svg);
  await fsp.writeFile(cachedPath, fixed);
  return fixed;
}

function traceInWorkers(tasks, onProgress) {
  if (!tasks.length) return Promise.resolve(new Map());

  const workerCount = Math.min(tasks.length, Math.max(1, Math.min(8, os.availableParallelism() - 1)));
  const workerPath = path.join(__dirname, 'svgFixerWorker.js');

  return new Promise((resolve, reject) => {
    const results = new Map();
    const workers = [];
    let next = 0;
    let completed = 0;
    let settled = false;

    const stop = () => Promise.allSettled(workers.map((worker) => worker.terminate()));
    const fail = async (error) => {
      if (settled) return;
      settled = true;
      await stop();
      reject(error);
    };
    const dispatch = (worker) => {
      if (next < tasks.length) worker.postMessage(tasks[next++]);
    };

    for (let index = 0; index < workerCount; index++) {
      const worker = new Worker(workerPath);
      workers.push(worker);
      worker.on('message', async (message) => {
        if (settled) return;
        results.set(message.index, message);
        completed++;
        onProgress();

        if (completed === tasks.length) {
          settled = true;
          await stop();
          resolve(results);
        } else {
          dispatch(worker);
        }
      });
      worker.on('error', fail);
      dispatch(worker);
    }
  });
}

async function fixIcons(icons) {
  const token = ++tokenCounter;
  const owns = () => progress.token === token;
  progress.token = token;
  progress.active = true;
  progress.done = 0;
  progress.total = icons.length;

  try {
    const out = new Array(icons.length);
    const missing = [];
    let done = 0;

    for (const [index, icon] of icons.entries()) {
      try {
        const svg = await fsp.readFile(cachePath(icon.svg), 'utf8');
        if (isEmptyTrace(svg) || isFullCanvasTrace(svg)) throw new Error('Invalid raster cache entry');
        out[index] = { ...icon, svg };
        done++;
        if (owns()) progress.done = done;
      } catch {
        missing.push({ index, svg: icon.svg });
      }
    }

    const results = await traceInWorkers(missing, () => {
      done++;
      if (owns()) progress.done = done;
    });

    await Promise.all(missing.map(async ({ index }) => {
      const icon = icons[index];
      const result = results.get(index);
      if (result?.error) {
        console.warn(`fixSvg failed for "${icon.originalName}": ${result.error}`);
        out[index] = { ...icon };
        return;
      }
      out[index] = { ...icon, svg: result.svg };
      await fsp.writeFile(cachePath(icon.svg), result.svg);
    }));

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
  fixSvg,
  getFixProgress,
  isEmptyTrace,
  isFullCanvasTrace,
  normalizePaints,
  removeWhiteBackground,
  traceSvg,
};
