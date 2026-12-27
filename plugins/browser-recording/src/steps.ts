/** What the review reads of a recorded step. */
import type { useBrowserRecording } from '@timon/ui';
import { t } from './strings.js';

export type BrowserRecordingHandle = NonNullable<ReturnType<typeof useBrowserRecording>>;
export type BrowserRecordingMeta = BrowserRecordingHandle['recordings'][number];
export type BrowserRecordingDetail = Awaited<ReturnType<BrowserRecordingHandle['read']>>;
export type RecordedStep = NonNullable<BrowserRecordingDetail['steps']>[number];
export type BrowserRecordingOp = Parameters<BrowserRecordingHandle['patch']>[1][number];
export type BrowserRecordingLearnAgent = { name: string; main: boolean };

export function stepCount(count: number): string {
  return t('steps', { count });
}

/** Same rule as the daemon (`BrowserRecordingOp`, op `param`). */
export const PARAMETER_NAME = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
const SECRET_PLACEHOLDER = /^\{SECRET:[^{}]*\}$/;

function isMaskedValue(value: string | undefined): boolean {
  return typeof value === 'string' && SECRET_PLACEHOLDER.test(value);
}

/** The value a Mask would overwrite, or `null` when there is nothing left to mask. */
export function maskableValue(step: RecordedStep): string | null {
  if (step.value !== undefined && step.value !== '') return isMaskedValue(step.value) ? null : step.value;
  if (step.text && !isMaskedValue(step.text)) return step.text;
  return null;
}
