// Generated from packages/sdk/src/contract/browser.ts by packages/sdk/scripts/gen-daemon-contract.mjs: do not edit.
/** Public plugin types, extracted from the host implementations (TODO #512). */
/** @deprecated Answered by `ctx.browser`, whose per-project browsers were removed: none is ever returned. */
export type PluginBrowserSession = {
    /** The project slug: one browser per project. */
    project: string;
    status: string;
    /** Remote-desktop address, `null` when no host is configured. */
    url: string | null;
    startedAt: number | null;
    stoppedAt: number | null;
    lastUsedAt: number | null;
    /** Started by the caller's account (or by this plugin, in a job). */
    mine: boolean;
};
