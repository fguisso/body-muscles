// Main class export
export { BodyChart } from "./BodyChart";
export type { BodyChartOptions, BorderConfig } from "./BodyChart";

// Type exports
export * from "./types";

// Data exports
export { MUSCLE_MAP, MUSCLE_GROUPS, INTENSITY_COLORS, FRONT_MUSCLES, BACK_MUSCLES } from "./data";
export type { MuscleDef } from "./data";

// Theme exports (bundled themes; the wger theme ships separately via "body-muscles/themes/wger")
export { THEMES, DEFAULT_THEME, CLASSIC_THEME, REACT_HIGHLIGHTER_THEME } from "./data/themes";
export type { BodyTheme, ThemeShape, ThemeView, ThemeTuning } from "./data/themes";

// Utility exports
export { getMuscleColor, filterMuscles } from "./utils";
