/**
 * Every refusal of a voice call, one literal `apiError` each so the webview's
 * translations are checked against this file (`app/src/lib/api-error-codes.test.ts`).
 */
import { timon, type Timon } from './timon.js';

type ApiErrorBody = ReturnType<Timon['kit']['apiError']>;

/** Looked up at each refusal: the kit arrives with `apply`. */
const apiError: Timon['kit']['apiError'] = (...args) => timon.kit.apiError(...args);

export class CallError extends Error {
  constructor(readonly status: number, readonly body: ApiErrorBody) {
    super(body.error);
    this.name = 'CallError';
  }
}

export const callNotFound = (): CallError => new CallError(404,
  apiError('call_not_found', 'no such voice call'));

export const callInProgress = (): CallError => new CallError(409,
  apiError('call_in_progress', 'another voice call of yours is in progress'));

export const callInvalid = (what: string): CallError => new CallError(400,
  apiError('call_invalid', what));

export const callFailed = (): CallError => new CallError(500,
  apiError('call_failed', 'the voice call did not work'));

export const missionNotFound = (): CallError => new CallError(404,
  apiError('mission_not_found', 'mission not found'));
