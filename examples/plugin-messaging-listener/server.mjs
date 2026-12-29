/**
 * A chat service in memory, to try the example with no account anywhere:
 * `node server.mjs <token> [port]`, then type in the terminal. Loopback only.
 */
import { createServer } from 'node:http';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

/** @param {{ token: string, onMessage?: (message: any) => void }} options */
export function createChatServer({ token, onMessage = () => {} }) {
  const events = [];
  const messages = [];
  const reactions = [];
  const waiting = new Set();
  let readers = 0;
  let mostReaders = 0;
  const server = createServer(async (req, res) => {
    const reply = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body)); };
    if (req.headers.authorization !== `Bearer ${token}`) { reply(401, {}); return; }
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (req.method === 'GET' && url.pathname === '/places') { reply(200, { places: [{ id: 'general', name: 'General', kind: 'group' }] }); return; }
    if (req.method === 'GET' && url.pathname === '/events') {
      const after = Number(url.searchParams.get('after'));
      const send = () => { reply(200, { events: events.slice(after) }); };
      if (events.length > after) { send(); return; }
      mostReaders = Math.max(mostReaders, ++readers);
      const wake = () => { clearTimeout(timer); waiting.delete(wake); send(); };
      const timer = setTimeout(wake, 20_000);
      waiting.add(wake);
      res.on('close', () => { clearTimeout(timer); waiting.delete(wake); readers--; });
      return;
    }
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw || '{}');
    if (url.pathname === '/reactions') { reactions.push(body); reply(200, {}); return; }
    // A key already seen is the same message sent again after a lost answer.
    const known = body.key && messages.find((message) => message.key === body.key);
    const message = known || { ...body, id: `m${messages.length + 1}` };
    if (!known) { messages.push(message); onMessage(message); }
    reply(200, { id: message.id });
  });
  return {
    server, messages, reactions, get mostReaders() { return mostReaders; },
    /** Someone writes, or presses a button. @param {Record<string, unknown>} event */
    say(event) {
      events.push({ kind: 'message', id: `e${events.length + 1}`, conversation: 'direct', place: { id: 'direct', kind: 'direct' }, sender: { id: 'you', name: 'You' }, ...event, cursor: events.length + 1 });
      for (const wake of [...waiting]) wake();
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [token, port = '8790'] = process.argv.slice(2);
  if (!token) { console.error('usage: node server.mjs <token> [port]'); process.exit(64); }
  let buttons = [];
  const chat = createChatServer({ token, onMessage: (message) => {
    buttons = message.buttons ?? [];
    if (message.file) { console.log(`\n[file] ${message.file.name}, ${Buffer.from(message.file.base64, 'base64').length} bytes\n`); return; }
    console.log(`\n${message.text}${buttons.map((button, index) => `\n  /${index + 1} ${button.label}`).join('')}\n`);
  } });
  chat.server.listen(Number(port), '127.0.0.1', () => { console.log(`Chat on http://127.0.0.1:${port}. Type a message, or /1, /2… for a button.`); });
  createInterface({ input: process.stdin }).on('line', (line) => {
    const pressed = /^\/(\d)$/.exec(line.trim());
    const button = pressed && buttons[Number(pressed[1]) - 1];
    if (button) chat.say({ kind: 'button', value: button.value });
    else if (line.trim()) chat.say({ text: line });
  });
}
