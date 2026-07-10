// Prepares docs/lib for the demo site.
//   • body-muscles.umd.js        , the core bundle (classic + react-highlighter)
//   • body-muscles-wger.umd.js   , core + the opt-in wger theme (CC BY-SA 3.0 art),
//                                    loaded lazily by the demo only when "wger" is picked.
const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");

const root = path.resolve(__dirname, "..");
const libDir = path.join(root, "docs", "lib");

fs.rmSync(libDir, { recursive: true, force: true });
fs.mkdirSync(libDir, { recursive: true });

// Core bundle (must be built first: `npm run build`)
fs.copyFileSync(path.join(root, "dist", "umd", "body-muscles.umd.js"), path.join(libDir, "body-muscles.umd.js"));

// Opt-in theme showcase bundles (CC BY-SA art), bundled straight from source so
// the core stays clean. The demo loads these lazily only when picked.
const optInBundles = [
  { name: "wger", theme: "WGER_THEME", entry: "wger.ts" },
  { name: "openstax", theme: "OPENSTAX_THEME", entry: "openstax.ts" },
];
for (const b of optInBundles) {
  esbuild.buildSync({
    stdin: {
      contents:
        `export * from ${JSON.stringify(path.join(root, "src", "index.ts"))};\n` +
        `export { ${b.theme} } from ${JSON.stringify(path.join(root, "src", "themes", b.entry))};`,
      resolveDir: root,
      loader: "ts",
    },
    bundle: true,
    format: "iife",
    globalName: "BodyMuscles",
    outfile: path.join(libDir, `body-muscles-${b.name}.umd.js`),
  });
}

console.log("docs/lib ready (core + wger + openstax showcase bundles)");
