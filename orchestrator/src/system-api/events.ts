/** System area `events`: the daemon's own bus, whole. The SDK's `ctx.events` stays the filtered one. */
import { bus, type BusEvent } from '../bus.js';
import type { SystemScope } from './index.js';

export function open({ ctx }: SystemScope) {
  return {
    /** Heard until the package unloads or the returned function is called. */
    on(handler: (event: BusEvent) => void): () => void {
      const stop = (): void => { bus.off('event', handler); };
      bus.on('event', handler);
      ctx.effect(() => stop);
      return stop;
    },
    /** Told to every listener of the daemon, triggers included. */
    publish: (event: BusEvent): void => { bus.publish(event); },
  };
}
