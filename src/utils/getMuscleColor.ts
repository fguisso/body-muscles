import { INTENSITY_COLORS } from "../data";
import { BodyPartState } from "../types";

/**
 * Get the fill color for a muscle based on its state and hover.
 *
 * @param palette - Optional intensity palette override (e.g. a theme palette);
 *                  falls back to the default INTENSITY_COLORS.
 */
export function getMuscleColor(
  state: BodyPartState,
  isHovered: boolean,
  palette: Record<number, string> = INTENSITY_COLORS,
): string {
  if (state.intensity > 0) {
    const roundedIntensity = Math.min(Math.round(state.intensity), 10);
    return palette[roundedIntensity] || palette[10];
  }
  return palette[0];
}
