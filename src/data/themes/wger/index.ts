import type { BodyTheme } from "../types";
import { FRONT } from "./front";
import { BACK } from "./back";

/**
 * wger theme, OPT-IN, CC BY-SA 3.0 art (NOT part of the permissive core bundle).
 *
 * Import explicitly:
 *   import { WGER_THEME } from "body-muscles/themes/wger";
 *
 * The muscle art derives from Wikimedia Commons "Muscular_system.svg" by
 * Termininja (CC BY-SA 3.0), packaged by the wger project (AGPL-3.0). Using or
 * redistributing this theme carries CC BY-SA 3.0 attribution + share-alike
 * obligations. See ./LICENSE and ./NOTICE.
 *
 * A shaded greyscale base body (full-color background paths) sits under 15
 * per-muscle overlays mapped onto the library's canonical muscle vocabulary.
 * Art coordinate space: 200×369 per view (front and back are separate).
 */
export const WGER_THEME: BodyTheme = {
  id: "wger",
  name: "wger",
  attribution: "Termininja / Wikimedia Commons (CC BY-SA 3.0), via wger (AGPL-3.0)",
  license: "CC-BY-SA-3.0",
  front: FRONT,
  back: BACK,
  tuning: {
    strokeWidth: 0.5,
    selectedStrokeWidth: 1.5,
    borderColor: "#334155",
    selectedBorderColor: "#ffffff",
    glowStdDeviation: 2,
    shadowDy: 1,
    shadowStdDeviation: 1.5,
    backgroundOpacity: 0.6,
  },
};
