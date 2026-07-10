# Body Muscles

**Interactive SVG body map with 70+ muscles, intensity visualization, and zero dependencies.**

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![npm](https://img.shields.io/npm/v/body-muscles)](https://www.npmjs.com/package/body-muscles)

Works with React, Vue, Svelte, Angular, or vanilla JavaScript. No framework required.

## Features

- **70+ Anatomical Regions** — Granular muscle mapping with accurate SVG paths
- **Dual Views** — Anterior (front) and posterior (back) with automatic viewport switching
- **Intensity Scale** — 0–10 gradient color mapping (yellow → orange → red)
- **Interactive** — Hover effects, selection states, glow filters
- **Zero Dependencies** — Pure TypeScript, ~40KB UMD / ~29KB minified
- **Three Build Formats** — ESM, CommonJS, UMD (works with `file://` too)
- **TypeScript First** — Full type safety with exported types and interfaces

## Installation

```bash
npm install body-muscles
```

```bash
yarn add body-muscles
```

```bash
pnpm add body-muscles
```

**CDN (ESM):**

```html
<script type="module">
  import { BodyChart, ViewSide } from "https://esm.sh/body-muscles";
</script>
```

**CDN (UMD) — no bundler needed, works from filesystem:**

```html
<script src="https://unpkg.com/body-muscles/dist/umd/body-muscles.umd.min.js"></script>
<script>
  const { BodyChart, ViewSide } = BodyMuscles;
</script>
```

## Quick Start

```typescript
import { BodyChart, ViewSide } from "body-muscles";

const chart = new BodyChart(document.getElementById("container"), {
  view: ViewSide.FRONT,
  bodyState: {},
  onMuscleClick: (id, name) => {
    console.log(`Clicked: ${name} (${id})`);
  },
  onMuscleHover: (id) => {
    console.log("Hovered:", id);
  },
});

// Update body state
chart.update({
  bodyState: {
    "biceps-left": { intensity: 7, selected: true },
    "chest-upper-right": { intensity: 4, selected: false },
  },
});

// Switch to back view
chart.update({ view: ViewSide.BACK });

// Cleanup when done
chart.destroy();
```

## API Reference

### `new BodyChart(container, options)`

Creates an interactive body map inside the given DOM element.

#### Options

| Option              | Type                                   | Default     | Description                                 |
| ------------------- | -------------------------------------- | ----------- | ------------------------------------------- |
| `view`              | `ViewSide`                             | —           | `FRONT` or `BACK` anatomical view           |
| `bodyState`         | `BodyState`                            | —           | Map of muscle IDs to intensity & selection   |
| `theme`             | `BodyTheme`                            | `CLASSIC_THEME` | Visual theme (base body + muscle art), see [Themes](#themes) |
| `border`            | `boolean \| BorderConfig`              | `true`      | Muscle outline: `false` hides it, or override color/width, see [Themes](#themes) |
| `onMuscleClick`     | `(id, name, covers) => void`           | `() => {}`  | Click handler (`covers`: canonical ids the shape represents) |
| `onMuscleHover`     | `(id: MuscleId \| null) => void`       | `() => {}`  | Hover state change handler                  |
| `className`         | `string`                               | `""`        | CSS class for the container wrapper          |
| `ariaLabel`         | `string`                               | `""`        | Accessibility label for the SVG             |
| `showViewLabel`     | `boolean`                              | `false`     | Show "Front View" / "Back View" indicator   |
| `enableTransitions` | `boolean`                              | `true`      | Smooth CSS transitions on state changes     |

#### Methods

| Method                              | Description                                       |
| ----------------------------------- | ------------------------------------------------- |
| `update(options: Partial<Options>)` | Merge new options. View change triggers re-render. |
| `destroy()`                         | Remove all DOM elements and event listeners.       |

### Types

```typescript
enum ViewSide {
  FRONT = "FRONT",
  BACK = "BACK",
}

type MuscleId = string;

interface BodyPartState {
  intensity: number; // 0-10
  selected: boolean;
}

type BodyState = Partial<Record<MuscleId, BodyPartState>>;
```

### Data Exports

| Export             | Description                                                                            |
| ------------------ | -------------------------------------------------------------------------------------- |
| `MUSCLE_MAP`       | All 70+ muscle definitions (front + back)                                              |
| `FRONT_MUSCLES`    | Anterior-view muscle definitions                                                       |
| `BACK_MUSCLES`     | Posterior-view muscle definitions                                                      |
| `MUSCLE_GROUPS`    | Named groups: Head & Neck, Shoulders, Arms, Chest, Back, Abdominals, Legs, Hands & Feet |
| `INTENSITY_COLORS` | Color map (0-10) from slate → yellow → orange → red                                    |

### Utility Functions

| Function                                     | Description                              |
| -------------------------------------------- | ---------------------------------------- |
| `getMuscleColor(state, isHovered)`           | Returns hex color for a `BodyPartState`   |
| `filterMuscles(view)`                        | Returns `MuscleDef[]` for the given view  |
| `createBodyPartState(intensity?, selected?)` | Factory with validation                   |
| `isValidIntensity(value)`                    | Type guard for 0-10 integer               |
| `extractMuscleSide(id)`                      | Returns `"left" \| "right" \| "central"`  |
| `extractMuscleGroup(id)`                     | Returns base group string                 |

## Themes

The base body and muscle art are swappable via the `theme` option. Your
`bodyState` is keyed by the same canonical muscle ids across every theme. A
theme's drawing declares which canonical muscles it `covers`, so coarser themes
aggregate automatically (setting `biceps-left` lights a theme's single "biceps"
drawing). Switching themes preserves state.

```typescript
import { BodyChart, ViewSide, THEMES, REACT_HIGHLIGHTER_THEME } from "body-muscles";

const chart = new BodyChart(el, {
  view: ViewSide.FRONT,
  bodyState: { "biceps-left": { intensity: 8, selected: true } },
  theme: REACT_HIGHLIGHTER_THEME, // or THEMES["react-highlighter"], or omit for classic
});

chart.update({ theme: THEMES.classic }); // switch at runtime
```

### Muscle outline (border)

Each theme ships a default outline (color and width tuned to its coordinate
scale). Configure or disable it with the `border` option:

```typescript
new BodyChart(el, { view, bodyState, border: false }); // no outlines
new BodyChart(el, {
  view,
  bodyState,
  border: { color: "#0f172a", selectedColor: "#22d3ee", width: 0.2 },
});
```

Any omitted field falls back to the active theme's `tuning` (`borderColor`,
`selectedBorderColor`, `strokeWidth`, `selectedStrokeWidth`).

### Bundled themes & credits

| Theme                    | Import                         | Art source                                                | License      |
| ------------------------ | ------------------------------ | --------------------------------------------------------- | ------------ |
| `CLASSIC_THEME` (default) | `body-muscles`                | Ivan Vulović (this project)                               | Apache-2.0   |
| `REACT_HIGHLIGHTER_THEME` | `body-muscles`                | [soroojshehryar/react-muscle-highlighter][rmh]            | MIT          |

`THEMES` is a registry (`{ classic, "react-highlighter" }`) and `DEFAULT_THEME`
is the classic theme.

### Opt-in: the `wger` theme (CC BY-SA 3.0)

A theme built from [wger][wger]'s shaded anatomical body is available as a
**separate opt-in import**, because its art is **CC BY-SA 3.0** (share-alike),
not this project's permissive license:

```typescript
import { WGER_THEME } from "body-muscles/themes/wger";
```

⚠️ **Using or redistributing the `wger` theme carries CC BY-SA 3.0 obligations**
(attribute "Termininja / Wikimedia Commons", note changes, keep adaptations
share-alike). This obligation stays with the art and cannot be relicensed. It is
excluded from the core bundle so the default install stays permissively
licensed. See [`src/data/themes/wger/NOTICE`](src/data/themes/wger/NOTICE).

### Opt-in: the `openstax` theme (CC BY-SA 4.0)

A detailed anatomical theme built from Wikimedia Commons'
[`File:Muscles_front_and_back.svg`][openstax] is available as a **separate opt-in
import**, because its art is **CC BY-SA 4.0** (share-alike):

```typescript
import { OPENSTAX_THEME } from "body-muscles/themes/openstax";
```

⚠️ **Using or redistributing the `openstax` theme carries CC BY-SA 4.0
obligations** (attribute "OpenStax & Tomáš Kebert & umimeto.org / Wikimedia
Commons", note changes, keep adaptations share-alike). It is excluded from the
core bundle so the default install stays permissively licensed. See
[`src/data/themes/openstax/NOTICE`](src/data/themes/openstax/NOTICE).

### Authoring / regenerating theme art

The third-party themes are generated once from upstream sources into committed
TypeScript (the library never fetches at runtime):

```bash
node scripts/extract-react-highlighter.js
node scripts/extract-wger.js
node scripts/extract-openstax.js
```

[rmh]: https://github.com/soroojshehryar/react-muscle-highlighter
[wger]: https://github.com/wger-project/wger
[openstax]: https://commons.wikimedia.org/wiki/File:Muscles_front_and_back.svg

## Framework Examples

### Vanilla JavaScript

```html
<div id="body-map"></div>
<script src="https://unpkg.com/body-muscles/dist/umd/body-muscles.umd.min.js"></script>
<script>
  const { BodyChart, ViewSide } = BodyMuscles;
  const state = {};

  const chart = new BodyChart(document.getElementById("body-map"), {
    view: ViewSide.FRONT,
    bodyState: state,
    onMuscleClick(id, name) {
      const cur = state[id] || { intensity: 0, selected: false };
      state[id] = { ...cur, selected: !cur.selected };
      chart.update({ bodyState: state });
    },
  });
</script>
```

### React

```jsx
import { useRef, useEffect, useState } from "react";
import { BodyChart, ViewSide } from "body-muscles";

function BodyMap() {
  const ref = useRef(null);
  const chartRef = useRef(null);
  const [bodyState, setBodyState] = useState({});

  useEffect(() => {
    chartRef.current = new BodyChart(ref.current, {
      view: ViewSide.FRONT,
      bodyState,
      onMuscleClick(id) {
        setBodyState((prev) => ({
          ...prev,
          [id]: {
            intensity: prev[id]?.intensity ?? 0,
            selected: !prev[id]?.selected,
          },
        }));
      },
    });
    return () => chartRef.current?.destroy();
  }, []);

  useEffect(() => {
    chartRef.current?.update({ bodyState });
  }, [bodyState]);

  return <div ref={ref} />;
}
```

### Vue 3

```vue
<template>
  <div ref="container" />
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from "vue";
import { BodyChart, ViewSide } from "body-muscles";

const container = ref(null);
const bodyState = ref({});
let chart;

onMounted(() => {
  chart = new BodyChart(container.value, {
    view: ViewSide.FRONT,
    bodyState: bodyState.value,
    onMuscleClick(id) {
      const cur = bodyState.value[id] || { intensity: 0, selected: false };
      bodyState.value = {
        ...bodyState.value,
        [id]: { ...cur, selected: !cur.selected },
      };
    },
  });
});

watch(bodyState, (s) => chart?.update({ bodyState: s }), { deep: true });
onUnmounted(() => chart?.destroy());
</script>
```

### Svelte

```svelte
<script>
  import { onMount, onDestroy } from "svelte";
  import { BodyChart, ViewSide } from "body-muscles";

  let container;
  let chart;
  let bodyState = {};

  onMount(() => {
    chart = new BodyChart(container, {
      view: ViewSide.FRONT,
      bodyState,
      onMuscleClick(id) {
        const cur = bodyState[id] || { intensity: 0, selected: false };
        bodyState = { ...bodyState, [id]: { ...cur, selected: !cur.selected } };
        chart.update({ bodyState });
      },
    });
  });

  onDestroy(() => chart?.destroy());
</script>

<div bind:this={container} />
```

## Muscle ID Naming

```
{muscle_group}-{side}             →  biceps-left
{muscle_group}-{sub_group}-{side} →  shoulder-front-left
{singular}                        →  spine
```

## Project Structure

```
body-muscles/
├── src/
│   ├── BodyChart.ts          # Main class
│   ├── types.ts              # TypeScript types & utilities
│   ├── index.ts              # Public exports
│   ├── data/                 # SVG path data & muscle definitions
│   │   └── themes/           # Theme art (classic, react-highlighter, wger)
│   ├── themes/wger.ts        # Opt-in subpath entry for the wger theme
│   └── utils/                # getMuscleColor, filterMuscles
├── dist/
│   ├── esm/                  # ESM build
│   └── umd/                  # UMD build (browser/CDN)
├── docs/                     # Documentation site
├── scripts/                  # Build scripts
├── package.json
└── tsconfig.json
```

## Versioning

This project follows [Semantic Versioning](https://semver.org/). The public API
is the package entry (`body-muscles`) plus its subpath exports (currently
`body-muscles/themes/wger`). Backward-compatible additions bump the minor
version; breaking changes bump the major version. See [CHANGELOG](CHANGELOG.md).

## License

The library code is Apache 2.0. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

Theme art carries its own license: the `react-highlighter` theme is MIT, and the
opt-in `wger` theme is CC BY-SA 3.0 (share-alike, not relicensable). Their
license and attribution files live under `src/data/themes/<theme>/`. See the
[Themes](#themes) section before redistributing.
