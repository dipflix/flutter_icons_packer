'use strict';

const express = require('express');
const { getFixProgress } = require('../services/svgFixer');
const { buildFontPayload, createPackageArchive } = require('../services/packageService');

const router = express.Router();

router.get('/fix/progress', (req, res) => res.json(getFixProgress()));

router.post('/build', async (req, res) => {
  try {
    const built = await buildFontPayload(req.body);
    res.json({
      family: built.family,
      ttf: built.ttf.toString('base64'),
      dart: built.dart,
      icons: built.icons.map(({ dartName, unicode, originalName }) => ({ dartName, unicode, originalName })),
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.post('/package', async (req, res) => {
  try {
    const built = await buildFontPayload(req.body);
    const archive = createPackageArchive(req.body, built);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${built.packageName}.zip"`);

    archive.on('error', (err) => res.destroy(err));
    archive.pipe(res);
    await archive.finalize();
  } catch (err) {
    if (!res.headersSent) res.status(400).json({ error: err.message });
    else res.destroy();
  }
});

module.exports = router;
