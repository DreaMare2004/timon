/**
 * The licence, as the rest of the daemon reads it: which rights are in force,
 * and the assertions that refuse what they do not cover.
 *
 * Every feature imports this file and nothing else of the folder. What
 * CHANGES the licence (activation, renewal, the stored receipt, the setter)
 * is deliberately absent: only the few files that operate it may reach those,
 * and `entry.test.ts` names each of them.
 */
export {
  assertAccountWrite,
  assertCompositionMutable,
  assertLicensedExecution,
  entitledTo,
  fixedComposition,
  LicenseCapabilityError,
  licenseCurrentlyValid,
  whiteLabelAllowed,
  withCompositionWrite,
} from './capabilities.js';
export { covers, effectiveEdition, unlicensed } from './license.js';
export type { LicenseState } from './license.js';
export { licenseRevision, licenseState, mutationLicenseState } from './runtime.js';
