/** The locks of one browser: each tab has its own manager over the same state, and a tab that goes drops what it held. */
type Held = { name: string; mode: LockMode; tab: number; free(): void };

export function fakeBrowserLocks() {
  const held = new Set<Held>();
  let tabs = 0;
  return {
    /** A tab or a worker of this browser. */
    open(): { locks: LockManager; crash(): void } {
      const tab = tabs += 1;
      const locks = {
        async request(name: string, options: LockOptions, run: (lock: Lock | null) => unknown) {
          const mode = options.mode ?? 'exclusive';
          const others = [...held].filter((lock) => lock.name === name && (mode === 'exclusive' || lock.mode === 'exclusive'));
          // No queue: whoever would wait asks with `ifAvailable`.
          if (others.length > 0) return run(null);
          const lock: Held = { name, mode, tab, free: () => { held.delete(lock); } };
          held.add(lock);
          try { return await run({ name, mode }); } finally { lock.free(); }
        },
        query: async () => ({ held: [...held].map(({ name, mode }) => ({ name, mode })), pending: [] }),
      };
      return {
        locks: locks as unknown as LockManager,
        crash() { for (const lock of [...held]) if (lock.tab === tab) lock.free(); },
      };
    },
  };
}
