import type { BodyTheme } from "../types";
import { FRONT } from "./front";
import { BACK } from "./back";

/**
 * Theme derived from `soroojshehryar/react-muscle-highlighter` (MIT).
 *
 * Coarse, side-split anatomy in a 724×1448 portrait space (back offset +724).
 * Each drawing maps onto the library's canonical muscle vocabulary via
 * `covers`, so muscle state set under fine-grained ids still lights up here.
 */
export const REACT_HIGHLIGHTER_THEME: BodyTheme = {
  id: "react-highlighter",
  name: "RMH",
  attribution: "soroojshehryar, react-muscle-highlighter (MIT)",
  license: "MIT",
  front: FRONT,
  back: BACK,
  tuning: {
    strokeWidth: 1.5,
    selectedStrokeWidth: 4,
    borderColor: "#1e293b",
    selectedBorderColor: "#ffffff",
    glowStdDeviation: 6,
    shadowDy: 3,
    shadowStdDeviation: 5,
    backgroundOpacity: 0.18,
  },
};
