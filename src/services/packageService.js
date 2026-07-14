'use strict';

const archiver = require('archiver');
const {
  generateChangelog,
  generateDart,
  generatePubspec,
  generateReadme,
} = require('../generators/flutterFiles');
const { toPascalCase, toSnakeCase } = require('../utils/names');
const { buildTtf, prepareIcons } = require('./fontService');

async function buildFontPayload(payload) {
  const family = toPascalCase(payload.family || payload.name || 'MyIcons');
  const className = toPascalCase(payload.className || family);
  const packageName = toSnakeCase(payload.packageName || family);
  const icons = await prepareIcons(payload);
  const ttf = await buildTtf(family, icons);
  const dart = generateDart(className, family, icons, { fontPackage: packageName });

  return {
    family,
    packageName,
    className,
    ttf,
    dart,
    icons,
  };
}

function appendPackageArchive(archive, payload, built) {
  archive.append(generatePubspec(built.packageName, built.family, payload.description), {
    name: `${built.packageName}/pubspec.yaml`,
  });
  archive.append(built.dart, {
    name: `${built.packageName}/lib/${built.packageName}.dart`,
  });
  archive.append(built.ttf, {
    name: `${built.packageName}/fonts/${built.family}.ttf`,
  });
  archive.append(generateReadme(built.packageName, built.className, built.family, built.icons), {
    name: `${built.packageName}/README.md`,
  });
  archive.append(generateChangelog(built.icons), {
    name: `${built.packageName}/CHANGELOG.md`,
  });
}

function createPackageArchive(payload, built) {
  const archive = archiver('zip', { zlib: { level: 9 } });
  appendPackageArchive(archive, payload, built);
  return archive;
}

module.exports = {
  buildFontPayload,
  createPackageArchive,
};
