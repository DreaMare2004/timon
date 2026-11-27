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

/**
 * Maps a stream payload to a UI action: { kind: 'delta'|'done'|'error'|'ignore', text? }.
 * Tolerant on purpose: the exact event names follow the daemon contract.
 */
export function interpretStreamEvent({ event, data }) {
  let payload;
  try {
    payload = JSON.parse(data);
  } catch {
    payload = { text: data };
  }
  const type = payload?.type ?? event;
  if (type === 'done' || type === 'end' || type === 'complete') return { kind: 'done' };
  if (type === 'error') return { kind: 'error', text: String(payload?.message ?? payload?.error ?? '') };
  if (type === 'delta' || type === 'text' || type === 'content' || type === 'message') {
    const text = payload?.text ?? payload?.delta ?? payload?.content;
    return typeof text === 'string' && text ? { kind: 'delta', text } : { kind: 'ignore' };
  }
  return { kind: 'ignore' };
}
