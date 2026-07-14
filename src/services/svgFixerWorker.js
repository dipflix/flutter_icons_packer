'use strict';

const { parentPort } = require('worker_threads');
const { traceSvg } = require('./svgFixer');

parentPort.on('message', async ({ index, svg }) => {
  try {
    parentPort.postMessage({ index, svg: await traceSvg(svg) });
  } catch (error) {
    parentPort.postMessage({ index, error: error.message });
  }
});
