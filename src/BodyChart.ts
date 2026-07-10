import { getMuscleColor } from "./utils";
import { ViewSide, MuscleId, BodyState, BodyPartState } from "./types";
import { DEFAULT_THEME } from "./data/themes";
import type { BodyTheme, ThemeShape, ThemeView } from "./data/themes";

const SVG_NS = "http://www.w3.org/2000/svg";

/**
 * Muscle outline (border) configuration. Any omitted field falls back to the
 * active theme's tuning. Pass `false` (or `{ show: false }`) to hide outlines.
 */
export interface BorderConfig {
  /** Whether to draw muscle outlines (default: true). */
  show?: boolean;
  /** Outline color for idle muscles. */
  color?: string;
  /** Outline color for selected muscles. */
  selectedColor?: string;
  /** Outline width for idle muscles. */
  width?: number;
  /** Outline width for selected muscles. */
  selectedWidth?: number;
}

/**
 * Configuration options for the BodyChart
 */
export interface BodyChartOptions {
  /** Current anatomical view (FRONT or BACK) */
  view: ViewSide;
  /** State mapping for all body parts with intensity and selection */
  bodyState: BodyState;
  /** Visual theme (base body + muscle art). Defaults to the classic theme. */
  theme?: BodyTheme;
  /**
   * Muscle outline (border) configuration. `true` (default) uses the theme's
   * border; `false` hides it; an object overrides color/width per state.
   */
  border?: boolean | BorderConfig;
  /**
   * Callback fired when a muscle is clicked. `covers` lists the canonical
   * muscle ids the clicked shape represents (for coarse themes a single shape
   * may cover several canonical ids, e.g. left + right).
   */
  onMuscleClick?: (id: MuscleId, name: string, covers: MuscleId[]) => void;
  /** Callback fired when a muscle hover state changes */
  onMuscleHover?: (id: MuscleId | null) => void;
  /** Optional className for the container element */
  className?: string;
  /** Optional aria-label for accessibility */
  ariaLabel?: string;
  /** Show view indicator label (default: false) */
  showViewLabel?: boolean;
  /** Enable smooth transitions (default: true) */
  enableTransitions?: boolean;
}

type ResolvedOptions = Required<BodyChartOptions>;

function resolveOptions(options: BodyChartOptions): ResolvedOptions {
  return {
    theme: DEFAULT_THEME,
    border: true,
    className: "",
    ariaLabel: "",
    showViewLabel: false,
    enableTransitions: true,
    onMuscleClick: () => {},
    onMuscleHover: () => {},
    ...options,
  };
}

/**
 * BodyChart, Framework-agnostic interactive SVG body map
 *
 * Renders a detailed human body with clickable muscle regions into any DOM
 * element. Supports dual views (anterior/posterior), intensity visualization
 * (0-10 scale), interactive selection states, and swappable visual themes.
 *
 * @example
 * ```ts
 * const chart = new BodyChart(document.getElementById('container')!, {
 *   view: ViewSide.FRONT,
 *   bodyState: { 'biceps-left': { intensity: 7, selected: true } },
 *   onMuscleClick: (id, name) => console.log(`Clicked: ${name}`),
 * });
 *
 * // Update state
 * chart.update({ bodyState: newState });
 *
 * // Switch view or theme
 * chart.update({ view: ViewSide.BACK });
 * chart.update({ theme: REACT_HIGHLIGHTER_THEME });
 *
 * // Cleanup
 * chart.destroy();
 * ```
 */
export class BodyChart {
  private container: HTMLElement;
  private options: ResolvedOptions;
  private hoveredMuscle: string | null = null;
  private wrapperEl: HTMLDivElement | null = null;
  private svgEl: SVGSVGElement | null = null;
  private labelEl: HTMLDivElement | null = null;
  private musclePaths: Map<string, SVGPathElement> = new Map();
  private shapeById: Map<string, ThemeShape> = new Map();
  private eventCleanup: (() => void)[] = [];

  constructor(container: HTMLElement, options: BodyChartOptions) {
    this.container = container;
    this.options = resolveOptions(options);
    this.build();
  }

  /**
   * Update chart options. Partial updates are merged with current options.
   * Changing `view` or `theme` triggers a full re-render; other changes update in-place.
   */
  update(options: Partial<BodyChartOptions>): void {
    const viewChanged = options.view !== undefined && options.view !== this.options.view;
    const themeChanged = options.theme !== undefined && options.theme !== this.options.theme;
    Object.assign(this.options, options);

    if (viewChanged || themeChanged) {
      this.destroy();
      this.build();
    } else {
      this.refreshAllPaths();
    }
  }

  /**
   * Remove the chart from the DOM and clean up all event listeners.
   */
  destroy(): void {
    for (const fn of this.eventCleanup) fn();
    this.eventCleanup = [];
    this.musclePaths.clear();
    this.shapeById.clear();

    if (this.wrapperEl && this.container.contains(this.wrapperEl)) {
      this.container.removeChild(this.wrapperEl);
    }
    this.wrapperEl = null;
    this.svgEl = null;
    this.labelEl = null;
  }

  // ── Build ────────────────────────────────────────────────

  private get themeView(): ThemeView {
    const { view, theme } = this.options;
    return view === ViewSide.FRONT ? theme.front : theme.back;
  }

  private build(): void {
    const { view, theme, className, ariaLabel, showViewLabel, enableTransitions } = this.options;
    const themeView = this.themeView;
    const tuning = theme.tuning;

    // Wrapper
    this.wrapperEl = document.createElement("div");
    this.wrapperEl.className = `body-chart-container ${className}`.trim();
    setStyles(this.wrapperEl, {
      position: "relative",
      width: "100%",
      height: "100%",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      padding: "1rem",
    });
    this.wrapperEl.setAttribute("role", "img");
    this.wrapperEl.setAttribute("aria-label", ariaLabel || `${view === ViewSide.FRONT ? "Anterior" : "Posterior"} body map view`);

    // SVG
    this.svgEl = document.createElementNS(SVG_NS, "svg");
    this.svgEl.setAttribute("viewBox", themeView.viewBox);
    this.svgEl.classList.add("body-chart-svg");
    this.svgEl.setAttribute("aria-hidden", "true");
    setStyles(this.svgEl as unknown as HTMLElement, {
      height: "auto",
      width: "100%",
      maxHeight: "70vh",
      maxWidth: "400px",
      filter: "drop-shadow(0 4px 20px rgba(0, 0, 0, 0.3))",
      ...(enableTransitions ? { transition: "all 200ms ease-out" } : {}),
    });

    // Defs (SVG filters, tuned to this theme's coordinate scale)
    this.svgEl.appendChild(this.buildDefs());

    // Background layer: explicit base-body art if the theme provides it,
    // otherwise synthesize a silhouette from the muscle shapes (classic behavior).
    const bgGroup = document.createElementNS(SVG_NS, "g");
    bgGroup.classList.add("body-chart-background");
    bgGroup.setAttribute("aria-hidden", "true");
    (bgGroup as unknown as HTMLElement).style.opacity = String(tuning.backgroundOpacity);
    (bgGroup as unknown as HTMLElement).style.pointerEvents = "none";

    const backgroundPaths = themeView.background ?? themeView.shapes.map((s) => s.path);
    for (const entry of backgroundPaths) {
      const p = document.createElementNS(SVG_NS, "path");
      if (typeof entry === "string") {
        p.setAttribute("d", entry);
        p.setAttribute("fill", "#cbd5e1");
      } else {
        p.setAttribute("d", entry.d);
        p.setAttribute("fill", entry.fill ?? "#cbd5e1");
        if (entry.transform) p.setAttribute("transform", entry.transform);
      }
      bgGroup.appendChild(p);
    }
    this.svgEl.appendChild(bgGroup);

    // Interactive muscle shapes
    for (const shape of themeView.shapes) {
      const path = this.buildMusclePath(shape);
      this.svgEl.appendChild(path);
      this.musclePaths.set(shape.id, path);
      this.shapeById.set(shape.id, shape);
    }

    this.wrapperEl.appendChild(this.svgEl);

    // Optional view label
    if (showViewLabel) {
      this.labelEl = this.buildViewLabel(view);
      this.wrapperEl.appendChild(this.labelEl);
    }

    this.container.appendChild(this.wrapperEl);
    this.refreshAllPaths();
  }

  private buildDefs(): SVGDefsElement {
    const { tuning } = this.options.theme;
    const defs = document.createElementNS(SVG_NS, "defs");

    // Glow filter
    const glow = document.createElementNS(SVG_NS, "filter");
    glow.setAttribute("id", "glow");
    const blur = document.createElementNS(SVG_NS, "feGaussianBlur");
    blur.setAttribute("stdDeviation", String(tuning.glowStdDeviation));
    blur.setAttribute("result", "coloredBlur");
    const merge = document.createElementNS(SVG_NS, "feMerge");
    const mn1 = document.createElementNS(SVG_NS, "feMergeNode");
    mn1.setAttribute("in", "coloredBlur");
    const mn2 = document.createElementNS(SVG_NS, "feMergeNode");
    mn2.setAttribute("in", "SourceGraphic");
    merge.appendChild(mn1);
    merge.appendChild(mn2);
    glow.appendChild(blur);
    glow.appendChild(merge);
    defs.appendChild(glow);

    // Shadow filter
    const shadow = document.createElementNS(SVG_NS, "filter");
    shadow.setAttribute("id", "shadow");
    const ds = document.createElementNS(SVG_NS, "feDropShadow");
    ds.setAttribute("dx", "0");
    ds.setAttribute("dy", String(tuning.shadowDy));
    ds.setAttribute("stdDeviation", String(tuning.shadowStdDeviation));
    ds.setAttribute("flood-opacity", "0.3");
    shadow.appendChild(ds);
    defs.appendChild(shadow);

    return defs;
  }

  private buildMusclePath(shape: ThemeShape): SVGPathElement {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", shape.path);
    if (shape.transform) path.setAttribute("transform", shape.transform);
    path.classList.add("body-chart-muscle");
    path.setAttribute("role", "button");
    path.setAttribute("tabindex", "0");

    const title = document.createElementNS(SVG_NS, "title");
    title.textContent = shape.name;
    path.appendChild(title);

    // Event listeners
    const onEnter = () => {
      this.hoveredMuscle = shape.id;
      this.options.onMuscleHover(shape.id);
      this.refreshPath(shape.id);
    };
    const onLeave = () => {
      const prev = this.hoveredMuscle;
      this.hoveredMuscle = null;
      this.options.onMuscleHover(null);
      if (prev) this.refreshPath(prev);
    };
    const onClick = () => {
      this.options.onMuscleClick(shape.id, shape.name, shape.covers);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        this.options.onMuscleClick(shape.id, shape.name, shape.covers);
      }
    };

    path.addEventListener("mouseenter", onEnter);
    path.addEventListener("mouseleave", onLeave);
    path.addEventListener("click", onClick);
    path.addEventListener("keydown", onKeyDown);

    this.eventCleanup.push(() => {
      path.removeEventListener("mouseenter", onEnter);
      path.removeEventListener("mouseleave", onLeave);
      path.removeEventListener("click", onClick);
      path.removeEventListener("keydown", onKeyDown);
    });

    return path;
  }

  // ── State refresh ────────────────────────────────────────

  /**
   * Aggregate the body state across all canonical ids a shape covers:
   * intensity = max, selected = any. This lets a coarse theme's single shape
   * reflect state stored under the fine-grained canonical vocabulary.
   */
  private aggregateState(shape: ThemeShape): BodyPartState {
    let intensity = 0;
    let selected = false;
    for (const cid of shape.covers) {
      const s = this.options.bodyState[cid];
      if (!s) continue;
      if (s.intensity > intensity) intensity = s.intensity;
      if (s.selected) selected = true;
    }
    return { intensity, selected };
  }

  /** Resolve the effective border settings, merging option overrides over theme tuning. */
  private resolveBorder(): Required<BorderConfig> {
    const { tuning } = this.options.theme;
    const b = this.options.border;
    const cfg: BorderConfig = b === false ? { show: false } : b === true || b === undefined ? {} : b;
    return {
      show: cfg.show !== false,
      color: cfg.color ?? tuning.borderColor,
      selectedColor: cfg.selectedColor ?? tuning.selectedBorderColor,
      width: cfg.width ?? tuning.strokeWidth,
      selectedWidth: cfg.selectedWidth ?? tuning.selectedStrokeWidth,
    };
  }

  private refreshAllPaths(): void {
    for (const id of this.musclePaths.keys()) {
      this.refreshPath(id);
    }
  }

  private refreshPath(shapeId: string): void {
    const path = this.musclePaths.get(shapeId);
    const shape = this.shapeById.get(shapeId);
    if (!path || !shape) return;

    const { palette } = this.options.theme;
    const state = this.aggregateState(shape);
    const isSelected = state.selected;
    const isHovered = this.hoveredMuscle === shapeId;
    const fill = getMuscleColor(state, isHovered, palette);
    const opacity = state.intensity === 0 && !isSelected ? 0.6 : 1;
    const border = this.resolveBorder();

    path.setAttribute("fill", fill);
    path.setAttribute("stroke", border.show ? (isSelected ? border.selectedColor : border.color) : "none");
    path.setAttribute("stroke-width", String(border.show ? (isSelected ? border.selectedWidth : border.width) : 0));
    path.setAttribute(
      "aria-label",
      `${shape.name}${isSelected ? " (selected)" : ""}${state.intensity > 0 ? ` - intensity ${state.intensity}` : ""}`,
    );

    path.style.fillOpacity = String(opacity);
    path.style.filter = isSelected || isHovered ? "url(#glow)" : "none";
    path.style.cursor = "pointer";
    path.style.transition = this.options.enableTransitions ? "all 200ms ease-out" : "none";
    path.style.outline = "none";
  }

  // ── View label ───────────────────────────────────────────

  private buildViewLabel(view: ViewSide): HTMLDivElement {
    const el = document.createElement("div");
    el.className = "body-chart-view-label";
    el.setAttribute("aria-hidden", "true");
    setStyles(el, {
      position: "absolute",
      bottom: "1rem",
      left: "50%",
      transform: "translateX(-50%)",
      color: "#64748b",
      fontSize: "0.875rem",
      fontFamily: "monospace",
      letterSpacing: "0.1em",
      textTransform: "uppercase",
      pointerEvents: "none",
      backgroundColor: "rgba(15, 23, 42, 0.5)",
      padding: "0.25rem 0.75rem",
      borderRadius: "9999px",
      backdropFilter: "blur(4px)",
      zIndex: "10",
    });
    el.textContent = `${view === ViewSide.FRONT ? "Anterior" : "Posterior"} View`;
    return el;
  }
}

// ── Helpers ──────────────────────────────────────────────

function setStyles(el: HTMLElement, styles: Record<string, string>) {
  for (const [k, v] of Object.entries(styles)) {
    (el.style as any)[k] = v;
  }
}
