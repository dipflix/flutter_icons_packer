'use strict';

const express = require('express');
const { PUBLIC_DIR } = require('./config/paths');
const apiRouter = require('./routes/api');

function createApp() {
  const app = express();

  app.use(express.json({ limit: '50mb' }));
  app.use(express.static(PUBLIC_DIR));
  app.use('/api', apiRouter);

  return app;
}

module.exports = {
  createApp,
};
