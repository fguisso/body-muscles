import type { MuscleId } from "../../types";

/**
 * A single drawable region within a theme.
 *
 * A shape is one `<path>` in the rendered SVG. It carries its own geometry and
 * declares which canonical muscle(s) it visually represents via `covers`, so a
 * coarse theme (one drawing for the whole biceps) can map onto the library's
 * fine-grained canonical muscle vocabulary (`biceps-left` + `biceps-right`).
 */
export interface ThemeShape {
  /** Shape identifier reported on click/hover (classic: the canonical id; coarse themes: e.g. "biceps"). */
  id: string;
  /** Human-readable display name. */
  name: string;
  /** SVG path `d` attribute. */
  path: string;
  /** Canonical muscle ids this shape represents; state is aggregated across them. */
  covers: MuscleId[];
  /** Optional SVG transform (e.g. `translate(...)`) applied to the path element. */
  transform?: string;
}

/**
 * A single base-body background path. A bare string is a monochrome silhouette
 * path (filled with the neutral background color); an object can carry its own
 * `fill` (for full-color base art like wger's shaded anatomy) and `transform`.
 */
export type ThemeBackgroundPath = string | { d: string; fill?: string; transform?: string };

/**
 * The art for one anatomical view (front or back) of a theme.
 */
export interface ThemeView {
  /** SVG viewBox for this view, in the theme's own coordinate space. */
  viewBox: string;
  /** Interactive muscle shapes. */
  shapes: ThemeShape[];
  /**
   * Optional base-body illustration path(s), drawn as a non-interactive
   * background layer. When omitted, the background is synthesized from the
   * shapes themselves (the classic behavior).
   */
  background?: ThemeBackgroundPath[];
}

/**
 * Visual constants coupled to a theme's coordinate scale. Because each theme
 * authors its art in a different viewBox, stroke widths and filter radii must
 * scale with it, hence these live on the theme rather than as global constants.
 */
export interface ThemeTuning {
  /** Muscle outline (border) stroke width. */
  strokeWidth: number;
  /** Stroke width when a muscle is selected. */
  selectedStrokeWidth: number;
  /** Muscle outline (border) color. */
  borderColor: string;
  /** Muscle outline (border) color when selected. */
  selectedBorderColor: string;
  /** Gaussian blur radius for the selection/hover glow filter. */
  glowStdDeviation: number;
  /** Drop-shadow vertical offset. */
  shadowDy: number;
  /** Drop-shadow blur radius. */
  shadowStdDeviation: number;
  /** Opacity of the synthesized/base background layer. */
  backgroundOpacity: number;
}

/**
 * A complete visual theme: the base body + muscle drawings and their coordinate
 * space, plus attribution/licensing metadata for the art source.
 */
export interface BodyTheme {
  /** Stable theme identifier, e.g. "classic", "wger", "react-highlighter". */
  id: string;
  /** Display name. */
  name: string;
  /** Attribution line for the art source (shown in docs / NOTICE). */
  attribution: string;
  /** SPDX license of the art, e.g. "Apache-2.0", "MIT", "CC-BY-SA-3.0". */
  license: string;
  /** Anterior view art. */
  front: ThemeView;
  /** Posterior view art. */
  back: ThemeView;
  /** Coordinate-scale-dependent visual constants. */
  tuning: ThemeTuning;
  /** Optional intensity color palette override (0–10 → color). */
  palette?: Record<number, string>;
}
