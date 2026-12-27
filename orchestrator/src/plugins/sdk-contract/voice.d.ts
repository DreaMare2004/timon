// Generated from packages/sdk/src/contract/voice.ts by packages/sdk/scripts/gen-daemon-contract.mjs: do not edit.
export type VoiceUtterance = {
    /** Unique in the call. For an `answer`, the `requestId` it answers. */
    readonly id: string;
    readonly text: string;
    /** `answer`: say it. `note`: know it, say it only if it matters. `notice`: Timon's own words, say them as they are. */
    readonly kind: 'answer' | 'note' | 'notice';
};
export type VoiceHostApi = {
    /** Whether the signed-in person behind this request owns this live call. Every engine route asks it. */
    ownsCall(request: unknown, callId: string): boolean;
    /**
     * An engine whose link lives in the daemon says answers itself, page frozen
     * or not. `true`: said, the page is not asked. Called once per `requestId`.
     */
    onAnswer(engineId: string, say: (callId: string, utterance: VoiceUtterance) => Promise<boolean>): () => void;
    /** The call is over, whatever ended it: free what the engine keeps for it. */
    onCallEnded(listener: (callId: string) => void): () => void;
};
