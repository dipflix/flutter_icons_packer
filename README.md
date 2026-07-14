# Flutter Icon Packer

Local web tool for turning SVG icons into a TTF font and a ready-to-use Flutter package.

## Run

```bash
npm install
npm start
```

Open http://localhost:3177

Run checks:

```bash
npm run check
```

## Features

- **Icon packs**: create, delete, switch between multiple packs, and store them in browser localStorage.
- **Pack import/export**: save and load `.json` packs with embedded SVG data.
- **SVG upload**: drag and drop files or choose them manually.
- **SVG checks**: warnings for icons with `stroke`, `<text>`, or `<image>`.
- **SVG fixing**: optional `oslllo-svg-fixer` pass before building to normalize outlines and convert strokes.
- **Icon editing**: edit icon names and codepoints in the private-use Unicode range.
- **Font build**: server-side `svgicons2svgfont` and `svg2ttf`; the TTF is loaded in the browser with `FontFace`.
- **Flutter package export**: download a `.zip` package containing the font, Dart class, and package metadata.

## Architecture

```text
server.js
src/
  app.js
  routes/api.js
  services/
  generators/
  utils/
  config/
public/
  index.html
  style.css
  js/*.mjs
```

- `routes`: HTTP API layer.
- `services`: build, normalize, fix, and package workflows.
- `generators`: generated Flutter package files.
- `utils`: shared naming helpers.
- `public/js`: browser state, API calls, UI rendering, and user actions.

Exported package structure:

```text
my_icons/
  pubspec.yaml
  lib/my_icons.dart
  fonts/MyIcons.ttf
  README.md
  CHANGELOG.md
```

Use it in a Flutter app:

```yaml
dependencies:
  my_icons:
    path: ../my_icons
```

```dart
import 'package:my_icons/my_icons.dart';

Icon(MyIcons.home)
```

## API

- `POST /api/build`: `{ packageName, family, className, fixSvg, icons: [{name, unicode, svg}] }` to `{ ttf: base64, dart, icons }`
- `GET /api/fix/progress`: `{ active, done, total }`
- `POST /api/package`: same payload to `application/zip`
