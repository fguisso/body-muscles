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

// wger showcase bundle, bundled straight from source so the core stays clean.
esbuild.buildSync({
  stdin: {
    contents:
      `export * from ${JSON.stringify(path.join(root, "src", "index.ts"))};\n` +
      `export { WGER_THEME } from ${JSON.stringify(path.join(root, "src", "themes", "wger.ts"))};`,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true,
  format: "iife",
  globalName: "BodyMuscles",
  outfile: path.join(libDir, "body-muscles-wger.umd.js"),
});

console.log("docs/lib ready (core + wger showcase bundle)");
