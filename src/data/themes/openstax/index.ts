import type { BodyTheme } from "../types";
import { FRONT } from "./front";
import { BACK } from "./back";

/**
 * OpenStax theme, OPT-IN, CC BY-SA 4.0 art (NOT part of the permissive core
 * bundle).
 *
 * Import explicitly:
 *   import { OPENSTAX_THEME } from "body-muscles/themes/openstax";
 *
 * The muscle art derives from Wikimedia Commons
 * "File:Muscles_front_and_back.svg" by OpenStax & Tomáš Kebert & umimeto.org
 * (CC BY-SA 4.0). Using or redistributing this theme carries CC BY-SA 4.0
 * attribution + share-alike obligations. See ./LICENSE and ./NOTICE.
 *
 * A detailed anatomical base body (full-color background paths) sits under
 * ~15 coarse muscle-group overlays mapped onto the library's canonical muscle
 * vocabulary. Front and back are separate figures with their own viewBox.
 */
export const OPENSTAX_THEME: BodyTheme = {
  id: "openstax",
  name: "OpenStax",
  attribution: "OpenStax & Tomáš Kebert & umimeto.org / Wikimedia Commons (CC BY-SA 4.0)",
  license: "CC-BY-SA-4.0",
  front: FRONT,
  back: BACK,
  tuning: {
    strokeWidth: 0.7,
    selectedStrokeWidth: 1.6,
    borderColor: "#334155",
    selectedBorderColor: "#ffffff",
    glowStdDeviation: 2,
    shadowDy: 1,
    shadowStdDeviation: 1.5,
    backgroundOpacity: 0.9,
  },
  // Idle muscles sit as a cool tint over the grey base and are outlined, so the
  // muscle groups stay distinguishable; intensity then ramps through a saturated
  // heat scale that pops against the neutral body.
  palette: {
    0: "#8b96a8",
    1: "#38bdf8",
    2: "#22d3ee",
    3: "#a3e635",
    4: "#facc15",
    5: "#fb923c",
    6: "#f97316",
    7: "#f43f5e",
    8: "#e11d48",
    9: "#be123c",
    10: "#881337",
  },
};
