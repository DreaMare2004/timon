// Generated from packages/sdk/src/contract/realtime.ts by packages/sdk/scripts/gen-daemon-contract.mjs: do not edit.
/** Public plugin types, extracted from the host implementations (TODO #512). */
export type PluginRealtimeOptions = {
    ownerUserId: string;
};
export type PluginRealtime = {
    publish(topic: string, payload: unknown, options: PluginRealtimeOptions): void;
};
