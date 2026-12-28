/*! @license MIT. Copyright (c) 2026 zzzzshawn (OrbKit). See ./LICENSE.
    The types of orbs/core/orbkit-core.tsx. */

export type OrbState = 'idle' | 'thinking' | 'speaking';

export interface OrbParamDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  default: number;
  /**
   * Rate params. The engine integrates them into a clock
   * (`clock += dt * value * volumeSpeed`) and uploads the clock instead of the
   * raw value, so changing the rate never jumps the phase — the motion speeds
   * up or slows down rather than snapping to a new position.
   */
  integrate?: boolean;
}

export interface OrbColorDef {
  key: string;
  label: string;
  /** hex, e.g. `#ff8b73` */
  default: string;
}

export interface OrbVariant {
  key: string;
  label: string;
  note: string;
  /** GLSL fragment shader body. Uniform declarations are generated for you. */
  frag: string;
  params: OrbParamDef[];
  colors: OrbColorDef[];
  /** Per-state parameter targets: each param glides toward the active one. */
  statePresets?: Partial<Record<OrbState, Record<string, number>>>;
  /** The colour counterpart of `statePresets`. */
  stateColors?: Partial<Record<OrbState, Record<string, string>>>;
}
