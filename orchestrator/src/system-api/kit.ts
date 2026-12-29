/**
 * System area `kit`: the libraries and helpers a package would otherwise carry
 * a copy of. One zod for all: what a package refuses reads like the rest.
 */
import { z } from 'zod';
import { apiError } from '../api-error.js';
import { moduleActive } from '../kernel/module-state.js';

export function open() {
  return {
    z, apiError,
    /** Whether a module of the product runs now, a package under its former id: off and removed read the same. */
    moduleActive,
  };
}
