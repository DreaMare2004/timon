// Incremental Server-Sent Events parser. EventSource cannot send an
// Authorization header, so the stream is read with fetch and parsed here.

export function createSseParser(onEvent) {
  let buffer = '';
  return {
    push(chunk) {
      buffer += chunk.replace(/\r\n?/g, '\n');
      let cut;
      while ((cut = buffer.indexOf('\n\n')) !== -1) {
        const block = buffer.slice(0, cut);
        buffer = buffer.slice(cut + 2);
        const data = [];
        let event = 'message';
        for (const line of block.split('\n')) {
          if (!line || line.startsWith(':')) continue;
          const i = line.indexOf(':');
          const field = i === -1 ? line : line.slice(0, i);
          const value = i === -1 ? '' : line.slice(i + 1).replace(/^ /, '');
          if (field === 'data') data.push(value);
          else if (field === 'event') event = value;
        }
        if (data.length) onEvent({ event, data: data.join('\n') });
      }
    },
  };
}

function assistantText(payload) {
  const content = payload?.message?.content;
  if (!Array.isArray(content)) return '';
  return content.filter((b) => b?.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n');
}

/**
 * Maps one frame of the daemon's per-conversation stream (the app's own, see
 * API.md) to a UI action:
 *   { kind: 'delta', text, mode: 'append'|'replace' }  live fragment of the answer
 *   { kind: 'assistant', text }                        a complete text block, persisted
 *   { kind: 'done' } | { kind: 'error' } | { kind: 'ignore' }
 * `since`: epoch ms the message was sent. The daemon replays the tail of the
 * conversation on connect; persisted rows older than the send are that replay,
 * not this turn's answer. Live fragments and turn markers carry no timestamp
 * and are never replayed.
 */
export function interpretStreamEvent({ event, data }, since = 0) {
  let frame;
  try {
    frame = JSON.parse(data);
  } catch {
    return { kind: 'ignore' };
  }
  const kind = frame?.kind ?? event;
  if (kind === 'event_delta') {
    const text = frame?.payload?.text;
    if (frame?.type !== 'assistant_delta' || typeof text !== 'string' || !text) return { kind: 'ignore' };
    return { kind: 'delta', text, mode: frame.payload.mode === 'replace' ? 'replace' : 'append' };
  }
  if (kind === 'turn_complete') {
    return frame?.outcome === 'failed' || frame?.outcome === 'cancelled' ? { kind: 'error' } : { kind: 'done' };
  }
  if (kind === 'mission_complete') return frame?.status === 'failed' ? { kind: 'error' } : { kind: 'done' };
  if (kind === 'event') {
    if (typeof frame.timestamp === 'number' && frame.timestamp < since) return { kind: 'ignore' };
    if (frame.type === 'assistant') {
      const text = assistantText(frame.payload);
      return text ? { kind: 'assistant', text } : { kind: 'ignore' };
    }
    if (frame.type === 'result') {
      return frame.payload?.is_error === true || (frame.payload?.subtype && frame.payload.subtype !== 'success')
        ? { kind: 'error' } : { kind: 'done' };
    }
  }
  return { kind: 'ignore' };
}
