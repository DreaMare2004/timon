import type { VoiceErrorCode } from './contract';

/** A call that could not open, for a reason the person must be told. A refusal is not one. */
export class CallOpenError extends Error {
  constructor(readonly code: VoiceErrorCode, message: string) {
    super(message);
    this.name = 'CallOpenError';
  }
}
