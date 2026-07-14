'use strict';

function generateDart(className, family, icons, { fontPackage } = {}) {
  const pkgLine = fontPackage
    ? `\n  static const String? _kFontPkg = '${fontPackage}';`
    : '\n  static const String? _kFontPkg = null;';
  const lines = icons
    .map((icon) =>
      `  static const IconData ${icon.dartName} =\n` +
      `      IconData(0x${icon.unicode.toString(16)}, fontFamily: _kFontFam, fontPackage: _kFontPkg);`)
    .join('\n');

  return `import 'package:flutter/widgets.dart';

class ${className} {
  ${className}._();

  static const String _kFontFam = '${family}';${pkgLine}

${lines}
}
`;
}

function generatePubspec(packageName, family, description) {
  return `name: ${packageName}
description: ${description || 'Icon font package generated with Flutter Icon Packer.'}
version: 1.0.0
publish_to: none

environment:
  sdk: ">=3.0.0 <4.0.0"

dependencies:
  flutter:
    sdk: flutter

flutter:
  fonts:
    - family: ${family}
      fonts:
        - asset: fonts/${family}.ttf
`;
}

function generateReadme(packageName, className, family, icons) {
  const sample = icons.slice(0, 3).map((i) => `Icon(${className}.${i.dartName})`).join('\n');
  return `# ${packageName}

Icon font **${family}** (${icons.length} icons), generated with Flutter Icon Packer.

## Installation

In your app \`pubspec.yaml\`:

\`\`\`yaml
dependencies:
  ${packageName}:
    path: ../${packageName}
\`\`\`

## Usage

\`\`\`dart
import 'package:${packageName}/${packageName}.dart';

${sample}
\`\`\`

## Icons

| Name | Code |
|-----|-----|
${icons.map((i) => `| \`${className}.${i.dartName}\` | \`0x${i.unicode.toString(16)}\` |`).join('\n')}
`;
}

function generateChangelog(icons) {
  return `## 1.0.0

- Initial release: ${icons.length} icons.
`;
}

module.exports = {
  generateDart,
  generatePubspec,
  generateReadme,
  generateChangelog,
};
