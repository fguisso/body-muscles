// Copies third-party theme LICENSE/NOTICE files next to their compiled data in
// dist/, so the published package carries the required attribution alongside the
// art it ships (the generated *.js headers reference ./LICENSE and ./NOTICE).
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const themes = ["react-highlighter", "wger", "openstax"];

for (const theme of themes) {
  const srcDir = path.join(root, "src", "data", "themes", theme);
  const outDirs = [
    path.join(root, "dist", "data", "themes", theme),
    path.join(root, "dist", "esm", "data", "themes", theme),
  ];
  for (const name of ["LICENSE", "NOTICE"]) {
    const from = path.join(srcDir, name);
    if (!fs.existsSync(from)) continue;
    for (const outDir of outDirs) {
      if (!fs.existsSync(outDir)) continue;
      fs.copyFileSync(from, path.join(outDir, name));
    }
  }
}

console.log("Copied theme LICENSE/NOTICE files into dist/");
