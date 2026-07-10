/**
 * Extraction script, OpenStax theme (OPT-IN, CC BY-SA 4.0 art).
 *
 * Flattens the Inkscape SVG `src/data/themes/openstax/source.svg` (nested group
 * transforms + mirror matrices) into absolute, split front/back theme data under
 * `src/data/themes/openstax/`. Run once by the author; the library never parses
 * or fetches at runtime.
 *
 *   node scripts/extract-openstax.js
 *
 * ── LICENSING (important) ──────────────────────────────────────────────────
 * The art is Wikimedia Commons "File:Muscles_front_and_back.svg" by **OpenStax
 * & Tomáš Kebert & umimeto.org**, licensed **CC BY-SA 4.0** (share-alike). The
 * generated data therefore stays CC BY-SA 4.0 and ships ONLY as an opt-in
 * subpath (`body-muscles/themes/openstax`), NOT in the permissive core bundle.
 * See src/data/themes/openstax/{LICENSE,NOTICE}.
 */
const fs = require("fs");
const path = require("path");
const { DOMParser } = require("@xmldom/xmldom");
const svgpath = require("svgpath");

const DIR = path.join(__dirname, "..", "src", "data", "themes", "openstax");
const SPLIT = 200; // the empty gap between the front (cx≈0–120) and back (cx≈300–400) figures
const H = 354.43411;
const DEC = 3;

// PT muscle group → canonical muscle ids (coarse; a shape covers the whole set).
const CANON = {
  peito: ["chest-upper-left", "chest-lower-left", "chest-upper-right", "chest-lower-right"],
  biceps: ["biceps-left", "biceps-right"],
  ombro: ["shoulder-front-left", "shoulder-side-left", "shoulder-front-right", "shoulder-side-right"],
  abdomen: ["abs-upper-left", "abs-lower-left", "abs-upper-right", "abs-lower-right"],
  obliquos: ["obliques-left", "obliques-right"],
  antebraco: [
    "forearm-left", "forearm-flexors-left", "forearm-extensors-left",
    "forearm-right", "forearm-flexors-right", "forearm-extensors-right",
  ],
  quadriceps: ["quads-left", "quads-right"],
  pescoco: ["neck-left", "neck-right", "nape"],
  triceps: ["triceps-long-left", "triceps-lateral-left", "triceps-long-right", "triceps-lateral-right"],
  "posterior-ombro": ["deltoid-rear-left", "deltoid-rear-right"],
  trapezio: [
    "traps-upper-left", "traps-mid-left", "traps-lower-left",
    "traps-upper-right", "traps-mid-right", "traps-lower-right",
  ],
  costas: [
    "lats-upper-left", "lats-mid-left", "lats-lower-left",
    "lats-upper-right", "lats-mid-right", "lats-lower-right",
  ],
  gluteos: ["gluteus-maximus-left", "gluteus-medius-left", "gluteus-maximus-right", "gluteus-medius-right"],
  "posterior-coxa": [
    "hamstrings-medial-left", "hamstrings-lateral-left", "hamstrings-medial-right", "hamstrings-lateral-right",
  ],
  panturrilha: [
    "calves-gastroc-medial-left", "calves-gastroc-lateral-left", "calves-soleus-left",
    "calves-gastroc-medial-right", "calves-gastroc-lateral-right", "calves-soleus-right",
    "tibialis-anterior-left", "tibialis-anterior-right",
  ],
};
const NAME = {
  peito: "Chest", biceps: "Biceps", ombro: "Shoulder", abdomen: "Abdominals", obliquos: "Obliques",
  antebraco: "Forearm", quadriceps: "Quadriceps", pescoco: "Neck", triceps: "Triceps",
  "posterior-ombro": "Rear Deltoid", trapezio: "Trapezius", costas: "Lats", gluteos: "Glutes",
  "posterior-coxa": "Hamstrings", panturrilha: "Calves",
};

const tag = (n) => (n.tagName || "").replace(/^.*:/, "").toLowerCase();
const elements = (n) => Array.from(n.childNodes || []).filter((c) => c.nodeType === 1);

// Recursively walk the render tree, resolving <use> (the mirror mechanism this
// SVG uses for the body's right half). Collects { node, transform } for every
// rendered <path>, with the full accumulated transform chain (outermost first).
function walkRender(node, chain, byId, out, depth = 0) {
  if (depth > 40) return;
  const t = tag(node);
  if (t === "defs") return; // defs are only rendered when referenced by <use>
  const own = node.getAttribute && node.getAttribute("transform");
  const next = own ? chain.concat(own.trim()) : chain;
  if (t === "path") {
    out.push({ node, transform: next.join(" ") });
    return;
  }
  if (t === "use") {
    const href = (node.getAttribute("xlink:href") || node.getAttribute("href") || "").replace(/^#/, "");
    const target = byId[href];
    if (target) walkRender(target, next, byId, out, depth + 1); // instantiate target (its own transform applies)
    return;
  }
  for (const c of elements(node)) walkRender(c, next, byId, out, depth + 1);
}

// Base body renders as a clean neutral-grey figure. The source shades muscle
// masses with userSpaceOnUse gradients (fill:url(...)) that don't survive the
// transform flatten, and warm skin tones on face/hands; both are remapped to a
// cohesive grey so the base reads as a clean anatomical body under the overlays.
const GREY_MASS = "#a6abb2"; // muscle masses (were gradients)
const GREY_SKIN = "#d3d7dc"; // face/hands (were warm skin)
const SKIN_FILLS = new Set(["#fde8cc", "#f39079", "#f5a794", "#a45e49"]);
function styleFill(node) {
  const s = node.getAttribute("style") || "";
  const m = s.match(/fill:\s*(url\([^)]*\)|#[0-9a-fA-F]+|rgb[^;]+|[a-z]+)/);
  if (!m || m[1] === "none") return null;
  const fill = m[1].toLowerCase();
  if (fill.startsWith("url")) return GREY_MASS;
  if (SKIN_FILLS.has(fill)) return GREY_SKIN;
  return m[1];
}

// Command-aware bbox of an (absolute) svgpath instance. H/V carry a single
// coordinate, so we use the current point (x,y) iterate provides for the other.
function bboxOf(p) {
  let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
  const upd = (x, y) => {
    if (x < minx) minx = x;
    if (x > maxx) maxx = x;
    if (y < miny) miny = y;
    if (y > maxy) maxy = y;
  };
  p.abs().iterate((seg, _i, x, y) => {
    const c = seg[0];
    if (c === "H") upd(seg[1], y);
    else if (c === "V") upd(x, seg[1]);
    else if (c !== "Z") for (let k = 1; k + 1 < seg.length; k += 2) upd(seg[k], seg[k + 1]);
  });
  return { minx, maxx, miny, maxy, cx: (minx + maxx) / 2 };
}

// Flatten a path to an absolute `d` (given its accumulated transform) and bbox.
function flatten(node, tf) {
  const d = node.getAttribute("d");
  let p = svgpath(d).unarc().unshort();
  if (tf) p = p.transform(tf);
  p = p.abs().round(DEC);
  return { d: p.toString(), ...bboxOf(p) };
}

function main() {
  const svg = fs.readFileSync(path.join(DIR, "source.svg"), "utf8");
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");

  // Index every element by id, then walk the render tree resolving <use> so the
  // mirror-instantiated right half of the body is included.
  const byId = {};
  for (const el of Array.from(doc.getElementsByTagName("*"))) {
    const id = el.getAttribute && el.getAttribute("id");
    if (id) byId[id] = el;
  }
  const root = doc.getElementsByTagName("svg")[0];
  const rendered = [];
  walkRender(root, [], byId, rendered);

  const shapes = { front: [], back: [] };
  const bg = { front: [], back: [] };
  const bounds = { front: {}, back: {} };
  const groupSides = {};
  const usedIds = new Map();
  const uniqueId = (base) => {
    const n = (usedIds.get(base) || 0) + 1;
    usedIds.set(base, n);
    return n === 1 ? base : `${base}-${n}`;
  };

  // Source paths to drop: p156 is a skull-cap path that renders as a stray peak
  // above the crown on the posterior head.
  const EXCLUDE = new Set(["p156"]);

  for (const { node, transform } of rendered) {
    const cls = node.getAttribute("class") || "";
    const base = node.getAttribute("data-auto-path") || "p";
    if (!node.getAttribute("d")) continue;
    if (EXCLUDE.has(base)) continue;
    let f;
    try {
      f = flatten(node, transform);
    } catch (e) {
      console.warn(`  ! ${base}: flatten failed (${e.message})`);
      continue;
    }
    const id = uniqueId(base);
    // Skip paths that lie entirely off the canvas (stray/defs artifacts).
    if (f.maxy < -2 || f.miny > H + 2 || f.maxx < -2 || f.minx > 407) {
      console.warn(`  ~ ${id}: off-canvas, skipped`);
      continue;
    }
    // Skip base paths that span both figures (whole-canvas background artifacts).
    if (cls.includes("anatomy-base-path") && f.minx < SPLIT - 20 && f.maxx > SPLIT + 20) {
      console.warn(`  ~ ${id}: spans both figures, skipped`);
      continue;
    }
    // Skip degenerate hairline base paths (e.g. the ~1px spine seam) that render
    // as stray lines rather than body silhouette.
    if (cls.includes("anatomy-base-path") && Math.min(f.maxx - f.minx, f.maxy - f.miny) < 1.8) {
      continue;
    }
    const side = f.cx < SPLIT ? "front" : "back";

    if (cls.includes("muscle-path")) {
      const g = node.getAttribute("data-muscle-group");
      const covers = CANON[g];
      if (!covers) {
        console.warn(`  ! ${id}: unknown group "${g}", skipped`);
        continue;
      }
      shapes[side].push({ id, name: `${NAME[g] || g}`, covers, path: f.d });
      (groupSides[g] = groupSides[g] || { front: 0, back: 0 })[side]++;
    } else if (cls.includes("anatomy-base-path")) {
      bg[side].push({ fill: styleFill(node) || "#cbd5e1", d: f.d });
    }
  }

  // Per-side content bounds → viewBox
  for (const side of ["front", "back"]) {
    let minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    const all = shapes[side].concat(bg[side]);
    for (const s of all) {
      const b = bboxOf(svgpath(s.path || s.d));
      if (b.minx < minx) minx = b.minx;
      if (b.miny < miny) miny = b.miny;
      if (b.maxx > maxx) maxx = b.maxx;
      if (b.maxy > maxy) maxy = b.maxy;
    }
    const pad = 4;
    const r = (n) => Number(n.toFixed(2));
    bounds[side] = `${r(minx - pad)} ${r(miny - pad)} ${r(maxx - minx + 2 * pad)} ${r(maxy - miny + 2 * pad)}`;
  }

  fs.writeFileSync(path.join(DIR, "front.ts"), emit("front", bounds.front, shapes.front, bg.front));
  fs.writeFileSync(path.join(DIR, "back.ts"), emit("back", bounds.back, shapes.back, bg.back));

  console.log("group sides (front/back):");
  for (const g of Object.keys(groupSides)) console.log(`  ${g.padEnd(16)} ${groupSides[g].front} / ${groupSides[g].back}`);
  console.log(`shapes: front ${shapes.front.length}, back ${shapes.back.length}; base: front ${bg.front.length}, back ${bg.back.length}`);
  console.log(`viewBox front "${bounds.front}" | back "${bounds.back}"`);
}

function emit(view, viewBox, shapes, bg) {
  const shapesLit = shapes
    .map(
      (s) =>
        `  {\n    id: ${JSON.stringify(s.id)},\n    name: ${JSON.stringify(s.name)},\n` +
        `    covers: ${JSON.stringify(s.covers)},\n    path: ${JSON.stringify(s.path)},\n  },`,
    )
    .join("\n");
  const bgLit = bg.map((b) => `  { fill: ${JSON.stringify(b.fill)}, d: ${JSON.stringify(b.d)} },`).join("\n");
  return `// AUTO-GENERATED by scripts/extract-openstax.js, do not edit by hand.
// Muscle art © OpenStax & Tomáš Kebert & umimeto.org, CC BY-SA 4.0 (Wikimedia
// Commons "File:Muscles_front_and_back.svg"). See ./LICENSE and ./NOTICE.
// This file is CC BY-SA 4.0, NOT Apache-2.0.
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

main();
