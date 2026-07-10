import type { BodyTheme } from "./types";
import { CLASSIC_THEME } from "./classic";
import { REACT_HIGHLIGHTER_THEME } from "./react-highlighter";

export type { BodyTheme, ThemeShape, ThemeView, ThemeTuning, ThemeBackgroundPath } from "./types";
export { CLASSIC_THEME } from "./classic";
export { REACT_HIGHLIGHTER_THEME } from "./react-highlighter";

/**
 * Registry of built-in bundled themes, keyed by theme id.
 *
 * Note: the `wger` theme is NOT included here, its art is CC BY-SA 3.0
 * (share-alike) and ships as an opt-in subpath import (`body-muscles/themes/wger`)
 * so the core package stays permissively licensed. Import it explicitly.
 */
export const THEMES: Record<string, BodyTheme> = {
  [CLASSIC_THEME.id]: CLASSIC_THEME,
  [REACT_HIGHLIGHTER_THEME.id]: REACT_HIGHLIGHTER_THEME,
};

/** The default theme used when none is supplied. */
export const DEFAULT_THEME: BodyTheme = CLASSIC_THEME;
