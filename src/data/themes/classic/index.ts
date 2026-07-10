import { FRONT_MUSCLES } from "../../muscles.front";
import { BACK_MUSCLES } from "../../muscles.back";
import type { MuscleDef } from "../../types";
import type { BodyTheme, ThemeShape } from "../types";

/**
 * The original `body-muscles` art by Ivan Vulović. Every muscle is a `<path>`
 * in a ~35×93 unit space (front x<35, back x>37), and each shape maps 1:1 onto
 * its own canonical muscle id, so the classic theme is fully backward
 * compatible with the pre-theme public API and `bodyState` vocabulary.
 */
function toShapes(muscles: MuscleDef[]): ThemeShape[] {
  return muscles.map((m) => ({ id: m.id, name: m.name, path: m.path, covers: [m.id] }));
}

export const CLASSIC_THEME: BodyTheme = {
  id: "classic",
  name: "Classic",
  attribution: "Ivan Vulović",
  license: "Apache-2.0",
  front: { viewBox: "0 0 35 93", shapes: toShapes(FRONT_MUSCLES) },
  back: { viewBox: "37 0 35 93", shapes: toShapes(BACK_MUSCLES) },
  tuning: {
    strokeWidth: 0.1,
    selectedStrokeWidth: 0.3,
    borderColor: "#1e293b",
    selectedBorderColor: "#ffffff",
    glowStdDeviation: 0.4,
    shadowDy: 0.2,
    shadowStdDeviation: 0.3,
    backgroundOpacity: 0.1,
  },
};
