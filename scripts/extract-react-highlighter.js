/**
 * Extraction script, react-muscle-highlighter theme.
 *
 * Fetches the muscle SVG path data from `soroojshehryar/react-muscle-highlighter`
 * (MIT) and emits committed TypeScript theme data under
 * `src/data/themes/react-highlighter/`. Run once by the author to (re)generate;
 * the library itself never fetches at runtime (stays zero-dependency).
 *
 *   node scripts/extract-react-highlighter.js
 *
 * Source: https://github.com/soroojshehryar/react-muscle-highlighter (MIT)
 * Art coordinate space: front `0 0 724 1448`, back `724 0 724 1448`.
 */
const fs = require("fs");
const path = require("path");
const https = require("https");

const BASE = "https://raw.githubusercontent.com/soroojshehryar/react-muscle-highlighter/main/assets";
const OUT_DIR = path.join(__dirname, "..", "src", "data", "themes", "react-highlighter");

/**
 * slug → canonical-id map, per side. A shape whose mapped list is empty is
 * rendered as static background (body outline / chrome), never interactive.
 * `L`/`R`/`C` = left / right / common.
 */
const FRONT_MAP = {
  chest: { L: ["chest-upper-left", "chest-lower-left"], R: ["chest-upper-right", "chest-lower-right"] },
  obliques: { L: ["obliques-left"], R: ["obliques-right"] },
  abs: { L: ["abs-upper-left", "abs-lower-left"], R: ["abs-upper-right", "abs-lower-right"] },
  biceps: { L: ["biceps-left"], R: ["biceps-right"] },
  triceps: { L: [], R: [] },
  neck: { C: [], L: ["neck-left"], R: ["neck-right"] },
  trapezius: { L: [], R: [] },
  deltoids: { L: ["shoulder-front-left", "shoulder-side-left"], R: ["shoulder-front-right", "shoulder-side-right"] },
  adductors: { L: ["adductors-left"], R: ["adductors-right"] },
  quadriceps: { L: ["quads-left"], R: ["quads-right"] },
  knees: { L: ["knee-left"], R: ["knee-right"] },
  tibialis: { L: ["tibialis-anterior-left"], R: ["tibialis-anterior-right"] },
  calves: { L: [], R: [] },
  forearm: { L: ["forearm-left"], R: ["forearm-right"] },
  hands: { L: ["hand-left"], R: ["hand-right"] },
  ankles: { L: [], R: [] },
  feet: { L: ["foot-left"], R: ["foot-right"] },
  head: { C: ["head"] },
  hair: { C: [] },
};

const BACK_MAP = {
  neck: { L: ["nape"], R: ["nape"] },
  trapezius: {
    L: ["traps-upper-left", "traps-mid-left", "traps-lower-left"],
    R: ["traps-upper-right", "traps-mid-right", "traps-lower-right"],
  },
  deltoids: { L: ["deltoid-rear-left"], R: ["deltoid-rear-right"] },
  "upper-back": {
    L: ["lats-upper-left", "lats-mid-left", "lats-lower-left"],
    R: ["lats-upper-right", "lats-mid-right", "lats-lower-right"],
  },
  triceps: { L: ["triceps-long-left", "triceps-lateral-left"], R: ["triceps-long-right", "triceps-lateral-right"] },
  "lower-back": {
    L: ["lower-back-erectors-left", "lower-back-ql-left"],
    R: ["lower-back-erectors-right", "lower-back-ql-right"],
  },
  forearm: {
    L: ["forearm-flexors-left", "forearm-extensors-left"],
    R: ["forearm-flexors-right", "forearm-extensors-right"],
  },
  gluteal: { L: ["gluteus-medius-left", "gluteus-maximus-left"], R: ["gluteus-medius-right", "gluteus-maximus-right"] },
  adductors: { L: [], R: [] },
  hamstring: {
    L: ["hamstrings-medial-left", "hamstrings-lateral-left"],
    R: ["hamstrings-medial-right", "hamstrings-lateral-right"],
  },
  calves: {
    L: ["calves-gastroc-medial-left", "calves-gastroc-lateral-left", "calves-soleus-left"],
    R: ["calves-gastroc-medial-right", "calves-gastroc-lateral-right", "calves-soleus-right"],
  },
  ankles: { L: [], R: [] },
  feet: { L: ["foot-back-left"], R: ["foot-back-right"] },
  hands: { L: ["hand-back-left"], R: ["hand-back-right"] },
  head: { C: ["head-back"] },
  hair: { C: [] },
};

const SIDE_KEY = { left: "L", right: "R", common: "C" };
const SIDE_LABEL = { left: "Left", right: "Right", common: "" };

function titleCase(slug) {
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function fetch(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode !== 200) return reject(new Error(`${url} → HTTP ${res.statusCode}`));
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve(data));
      })
      .on("error", reject);
  });
}

/** Parse a `bodyFront.ts` / `bodyBack.ts` module into its BodyPart array. */
function parseParts(tsSource) {
  const start = tsSource.indexOf("[");
  const end = tsSource.lastIndexOf("]");
  // The array is a pure literal (objects, arrays, strings), safe to eval.
  return Function("return " + tsSource.slice(start, end + 1))();
}

function buildView(parts, map) {
  const shapes = [];
  const background = [];
  for (const part of parts) {
    const rules = map[part.slug];
    if (!rules) {
      console.warn(`  ! no mapping for slug "${part.slug}", skipped`);
      continue;
    }
    for (const [sideName, subpaths] of Object.entries(part.path)) {
      const d = subpaths.join(" ");
      const covers = rules[SIDE_KEY[sideName]] ?? [];
      if (covers.length === 0) {
        background.push(d);
        continue;
      }
      const label = SIDE_LABEL[sideName];
      shapes.push({
        id: `${part.slug}-${sideName}`,
        name: label ? `${titleCase(part.slug)} (${label})` : titleCase(part.slug),
        path: d,
        covers,
      });
    }
  }
  return { shapes, background };
}

function emit(view, viewBox, data) {
  const shapesLit = data.shapes
    .map(
      (s) =>
        `  {\n    id: ${JSON.stringify(s.id)},\n    name: ${JSON.stringify(s.name)},\n    covers: ${JSON.stringify(
          s.covers,
        )},\n    path: ${JSON.stringify(s.path)},\n  },`,
    )
    .join("\n");
  const bgLit = data.background.map((d) => `  ${JSON.stringify(d)},`).join("\n");
  return `// AUTO-GENERATED by scripts/extract-react-highlighter.js, do not edit by hand.
// Source: https://github.com/soroojshehryar/react-muscle-highlighter (MIT)
import type { ThemeView } from "../types";

export const ${view.toUpperCase()}: ThemeView = {
  viewBox: ${JSON.stringify(viewBox)},
  shapes: [
${shapesLit}
  ],
  background: [
${bgLit}
  ],
};
`;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log("Fetching react-muscle-highlighter source…");
  const [frontSrc, backSrc] = await Promise.all([fetch(`${BASE}/bodyFront.ts`), fetch(`${BASE}/bodyBack.ts`)]);

  const front = buildView(parseParts(frontSrc), FRONT_MAP);
  const back = buildView(parseParts(backSrc), BACK_MAP);

  fs.writeFileSync(path.join(OUT_DIR, "front.ts"), emit("front", "0 0 724 1448", front));
  fs.writeFileSync(path.join(OUT_DIR, "back.ts"), emit("back", "724 0 724 1448", back));
  console.log(
    `  front: ${front.shapes.length} shapes, ${front.background.length} bg paths\n` +
      `  back:  ${back.shapes.length} shapes, ${back.background.length} bg paths`,
  );
  console.log("Wrote src/data/themes/react-highlighter/{front,back}.ts");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
