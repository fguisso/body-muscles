# Changelog

This project follows [Semantic Versioning](https://semver.org/): MAJOR.MINOR.PATCH.
Breaking API changes bump MAJOR, backward-compatible features bump MINOR, and
fixes bump PATCH. The public API is the package entry (`body-muscles`) and its
subpath exports (e.g. `body-muscles/themes/wger`).

## 1.2.0 (2026-07-10)

### Features

- New opt-in `openstax` theme via the `body-muscles/themes/openstax` subpath
  export. A detailed anatomical body (front + back figures, ~15 coarse muscle
  groups mapped onto the canonical vocabulary), extracted from Wikimedia Commons
  "File:Muscles_front_and_back.svg" by OpenStax & Tomáš Kebert & umimeto.org. Its
  art is CC BY-SA 4.0, so it is excluded from the permissively-licensed core
  bundle. See src/data/themes/openstax/NOTICE.

### Notes

- Fully backward compatible; the core bundle and its exports are unchanged.

## 1.1.0 (2026-07-09)

### Features

- Swappable visual themes via the `theme` option (base body + muscle art). Your
  `bodyState` stays keyed by the same canonical muscle ids across all themes.
- New bundled `REACT_HIGHLIGHTER_THEME` (RMH) art, from
  soroojshehryar/react-muscle-highlighter (MIT).
- New opt-in `wger` theme via the `body-muscles/themes/wger` subpath export. Its
  art is CC BY-SA 3.0, so it is excluded from the permissively-licensed core
  bundle. See src/data/themes/wger/NOTICE.
- Configurable muscle outline via the `border` option (`false` to hide, or
  override color/width per state); themes now carry `borderColor` /
  `selectedBorderColor` tuning.
- `onMuscleClick` now receives a third `covers` argument (the canonical muscle
  ids the clicked shape represents).

### Notes

- Fully backward compatible. Default behavior (classic theme, existing
  `bodyState` ids, existing callbacks) is unchanged.

## 1.0.0 (2026-04-14)

### Features

- Interactive SVG body chart with 70+ individually targetable muscles
- Front and back body views
- Muscle intensity visualization with customizable color mapping
- Muscle group definitions and filtering utilities
- CJS, ESM, and UMD builds
- Zero dependencies
- Framework-agnostic (works with React, Vue, Svelte, or vanilla JS)
