'use strict';

const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..', '..');

module.exports = {
  ROOT_DIR,
  PUBLIC_DIR: path.join(ROOT_DIR, 'public'),
  FIX_CACHE_DIR: path.join(ROOT_DIR, '.cache', 'fixed-svg'),
};
