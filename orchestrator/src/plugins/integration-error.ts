/** A refusal of the messaging queue; `status` is the HTTP answer it stands for. */
export class IntegrationQueueError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}
