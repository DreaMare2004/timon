/** The WebRTC link of a GPT-Live session, without a network: what the service says is dispatched on the channel. */
export class FakeLink extends EventTarget {
  static last: FakeLink | null = null;
  iceGatheringState = 'complete';
  connectionState = 'connected';
  localDescription = { sdp: 'offer' };
  closed = false;
  readonly added: unknown[] = [];
  readonly sent: string[] = [];
  readonly remote = { kind: 'audio', enabled: true, muted: false, stop() {} };
  readonly channel = Object.assign(new EventTarget(), {
    readyState: 'open',
    send: (data: string) => { this.sent.push(data); },
    close: () => { this.channel.readyState = 'closed'; },
  });
  constructor() { super(); FakeLink.last = this; }
  addTrack(track: unknown) { this.added.push(track); }
  createDataChannel() { return this.channel; }
  async createOffer() { return { type: 'offer', sdp: 'offer' }; }
  async setLocalDescription() {}
  async setRemoteDescription() { this.dispatchEvent(Object.assign(new Event('track'), { track: this.remote })); }
  async getStats() { return new Map(); }
  close() { this.closed = true; this.connectionState = 'closed'; }
  receive(event: Record<string, unknown>) {
    this.channel.dispatchEvent(Object.assign(new Event('message'), { data: JSON.stringify(event) }));
  }
}

export const heard = (start_ms: number, end_ms: number, text: string) => ({ type: 'input_transcript.added', start_ms, end_ms, item: { id: `in_${start_ms}`, text } });
export const spoke = (start_ms: number, end_ms: number, text: string) => ({ type: 'output_transcript.added', start_ms, end_ms, item: { id: `out_${start_ms}`, text } });
export const handOver = (offset_ms: number, text: string, id = 'item_d') => ({
  type: 'delegation.created', offset_ms, item: { id, type: 'delegation', target: 'client', content: text ? [{ type: 'input_text', text }] : [] },
});
