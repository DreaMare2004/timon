// src/client.tsx
import { installPackageStyles, registerCallControl, registerDefaultOccupant, scopedToPackage } from "@timon/system";

// timon:styles
var styles_default = ":where([data-timon-in-call]) .pointer-events-none, :where([data-timon-in-call]).pointer-events-none {\npointer-events: none\n}\n:where([data-timon-in-call]) .visible, :where([data-timon-in-call]).visible {\nvisibility: visible\n}\n:where([data-timon-in-call]) .static, :where([data-timon-in-call]).static {\nposition: static\n}\n:where([data-timon-in-call]) .fixed, :where([data-timon-in-call]).fixed {\nposition: fixed\n}\n:where([data-timon-in-call]) .absolute, :where([data-timon-in-call]).absolute {\nposition: absolute\n}\n:where([data-timon-in-call]) .-inset-\\[28\\%\\], :where([data-timon-in-call]).-inset-\\[28\\%\\] {\ninset: -28%\n}\n:where([data-timon-in-call]) .inset-0, :where([data-timon-in-call]).inset-0 {\ninset: 0px\n}\n:where([data-timon-in-call]) .mt-0\\.5, :where([data-timon-in-call]).mt-0\\.5 {\nmargin-top: 0.125rem\n}\n:where([data-timon-in-call]) .mt-2, :where([data-timon-in-call]).mt-2 {\nmargin-top: 0.5rem\n}\n:where([data-timon-in-call]) .\\!block, :where([data-timon-in-call]).\\!block {\ndisplay: block !important\n}\n:where([data-timon-in-call]) .block, :where([data-timon-in-call]).block {\ndisplay: block\n}\n:where([data-timon-in-call]) .flex, :where([data-timon-in-call]).flex {\ndisplay: flex\n}\n:where([data-timon-in-call]) .table, :where([data-timon-in-call]).table {\ndisplay: table\n}\n:where([data-timon-in-call]) .hidden, :where([data-timon-in-call]).hidden {\ndisplay: none\n}\n:where([data-timon-in-call]) .h-7, :where([data-timon-in-call]).h-7 {\nheight: 1.75rem\n}\n:where([data-timon-in-call]) .w-40, :where([data-timon-in-call]).w-40 {\nwidth: 10rem\n}\n:where([data-timon-in-call]) .min-w-0, :where([data-timon-in-call]).min-w-0 {\nmin-width: 0px\n}\n:where([data-timon-in-call]) .max-w-2xl, :where([data-timon-in-call]).max-w-2xl {\nmax-width: 42rem\n}\n:where([data-timon-in-call]) .max-w-\\[60\\%\\], :where([data-timon-in-call]).max-w-\\[60\\%\\] {\nmax-width: 60%\n}\n:where([data-timon-in-call]) .max-w-\\[calc\\(100vw-2rem\\)\\], :where([data-timon-in-call]).max-w-\\[calc\\(100vw-2rem\\)\\] {\nmax-width: calc(100vw - 2rem)\n}\n:where([data-timon-in-call]) .max-w-full, :where([data-timon-in-call]).max-w-full {\nmax-width: 100%\n}\n:where([data-timon-in-call]) .shrink-0, :where([data-timon-in-call]).shrink-0 {\nflex-shrink: 0\n}\n:where([data-timon-in-call]) .grow, :where([data-timon-in-call]).grow {\nflex-grow: 1\n}\n:where([data-timon-in-call]) .flex-wrap, :where([data-timon-in-call]).flex-wrap {\nflex-wrap: wrap\n}\n:where([data-timon-in-call]) .items-center, :where([data-timon-in-call]).items-center {\nalign-items: center\n}\n:where([data-timon-in-call]) .justify-between, :where([data-timon-in-call]).justify-between {\njustify-content: space-between\n}\n:where([data-timon-in-call]) .gap-3, :where([data-timon-in-call]).gap-3 {\ngap: 0.75rem\n}\n:where([data-timon-in-call]) :is(.space-y-4 > :not([hidden]) ~ :not([hidden])), :where([data-timon-in-call]):is(.space-y-4 > :not([hidden]) ~ :not([hidden])) {\n--tw-space-y-reverse: 0;\nmargin-top: calc(1rem * calc(1 - var(--tw-space-y-reverse)));\nmargin-bottom: calc(1rem * var(--tw-space-y-reverse))\n}\n:where([data-timon-in-call]) .break-words, :where([data-timon-in-call]).break-words {\noverflow-wrap: break-word\n}\n:where([data-timon-in-call]) .break-all, :where([data-timon-in-call]).break-all {\nword-break: break-all\n}\n:where([data-timon-in-call]) .rounded-xl, :where([data-timon-in-call]).rounded-xl {\nborder-radius: min(16px, calc(var(--radius) * 1.2))\n}\n:where([data-timon-in-call]) .bg-panel, :where([data-timon-in-call]).bg-panel {\n--tw-bg-opacity: 1;\nbackground-color: hsl(var(--panel, var(--muted)) / var(--panel-alpha, var(--tw-bg-opacity, 1)))\n}\n:where([data-timon-in-call]) .p-4, :where([data-timon-in-call]).p-4 {\npadding: 1rem\n}\n:where([data-timon-in-call]) .text-\\[12px\\], :where([data-timon-in-call]).text-\\[12px\\] {\nfont-size: 12px\n}\n:where([data-timon-in-call]) .text-\\[13px\\], :where([data-timon-in-call]).text-\\[13px\\] {\nfont-size: 13px\n}\n:where([data-timon-in-call]) .font-medium, :where([data-timon-in-call]).font-medium {\nfont-weight: 500\n}\n:where([data-timon-in-call]) .font-semibold, :where([data-timon-in-call]).font-semibold {\nfont-weight: 600\n}\n:where([data-timon-in-call]) .leading-snug, :where([data-timon-in-call]).leading-snug {\nline-height: 1.375\n}\n:where([data-timon-in-call]) .tracking-\\[-0\\.01em\\], :where([data-timon-in-call]).tracking-\\[-0\\.01em\\] {\nletter-spacing: -0.01em\n}\n:where([data-timon-in-call]) .text-muted-foreground, :where([data-timon-in-call]).text-muted-foreground {\ncolor: hsl(var(--muted-foreground))\n}\n:where([data-timon-in-call]) .opacity-75, :where([data-timon-in-call]).opacity-75 {\nopacity: 0.75\n}\n:where([data-timon-in-call]) .outline, :where([data-timon-in-call]).outline {\noutline-style: solid\n}\n:where([data-timon-in-call]) .ring, :where([data-timon-in-call]).ring {\n--tw-ring-offset-shadow: var(--tw-ring-inset) 0 0 0 var(--tw-ring-offset-width) var(--tw-ring-offset-color);\n--tw-ring-shadow: var(--tw-ring-inset) 0 0 0 calc(3px + var(--tw-ring-offset-width)) var(--tw-ring-color);\nbox-shadow: var(--tw-ring-offset-shadow), var(--tw-ring-shadow), var(--tw-shadow, 0 0 #0000)\n}\n:where([data-timon-in-call]) .filter, :where([data-timon-in-call]).filter {\nfilter: var(--tw-blur) var(--tw-brightness) var(--tw-contrast) var(--tw-grayscale) var(--tw-hue-rotate) var(--tw-invert) var(--tw-saturate) var(--tw-sepia) var(--tw-drop-shadow)\n}\n:where([data-timon-in-call]) .transition, :where([data-timon-in-call]).transition {\ntransition-property: color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter;\ntransition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);\ntransition-duration: 150ms\n}\n@keyframes enter {\nfrom {\nopacity: var(--tw-enter-opacity, 1);\ntransform: translate3d(var(--tw-enter-translate-x, 0), var(--tw-enter-translate-y, 0), 0) scale3d(var(--tw-enter-scale, 1), var(--tw-enter-scale, 1), var(--tw-enter-scale, 1)) rotate(var(--tw-enter-rotate, 0))\n}\n}\n@keyframes exit {\nto {\nopacity: var(--tw-exit-opacity, 1);\ntransform: translate3d(var(--tw-exit-translate-x, 0), var(--tw-exit-translate-y, 0), 0) scale3d(var(--tw-exit-scale, 1), var(--tw-exit-scale, 1), var(--tw-exit-scale, 1)) rotate(var(--tw-exit-rotate, 0))\n}\n}\n:where([data-timon-in-call]) .paused, :where([data-timon-in-call]).paused {\nanimation-play-state: paused\n}";

// src/client/bubble.tsx
import { createElement } from "react";
import { CallSphere } from "@timon/system";
import { useCallBubble } from "@timon/ui";
function CallBubble() {
  const { call: call2 } = useCallBubble();
  return /* @__PURE__ */ createElement("div", { className: "pointer-events-none absolute inset-0" }, /* @__PURE__ */ createElement(
    CallSphere,
    {
      working: call2.pendingRequests > 0,
      speaking: call2.activity === "speaking",
      className: "absolute -inset-[28%]"
    }
  ));
}

// src/client/control.ts
import {
  callHost as callHost2,
  consentRequest,
  currentAccount as currentAccount3,
  hangUpCall,
  openSettingsFromAnywhere,
  toast
} from "@timon/system";

// src/client/engine.ts
import { callEngines, chosenEngine, currentAccount, onAccountChange, subscribeCallEngines } from "@timon/system";

// src/client/noises.ts
var SOUNDS = [
  "sniff",
  "sniffs",
  "sniffles",
  "sniffing",
  "sigh",
  "sighs",
  "sighing",
  "cough",
  "coughs",
  "coughing",
  "laugh",
  "laughs",
  "laughing",
  "laughter",
  "chuckle",
  "chuckles",
  "chuckling",
  "giggle",
  "giggles",
  "breath",
  "breathes",
  "breathing",
  "inhale",
  "inhales",
  "exhale",
  "exhales",
  "gasp",
  "gasps",
  "clears throat",
  "clearing throat",
  "throat clearing",
  "sneeze",
  "sneezes",
  "yawn",
  "yawns",
  "hiccup",
  "burp",
  "lip smack",
  "smack",
  "tsk",
  "hum",
  "hums",
  "humming",
  "grunt",
  "grunts",
  "groan",
  "groans",
  "whistle",
  "whistling",
  "swallow",
  "swallows",
  "click",
  "clicks",
  "clicking",
  "typing",
  "knock",
  "knocking",
  "beep",
  "noise",
  "noises",
  "background noise",
  "static",
  "silence",
  "pause",
  "music",
  "applause",
  "unintelligible",
  "inaudible",
  "crosstalk",
  "blank_audio"
];
var SOUND = `(?:${SOUNDS.map((sound) => sound.replace(/ /g, "\\s+")).join("|")})`;
var CLOSED = new RegExp(`\\s*\\[\\s*${SOUND}\\s*\\]\\s*`, "gi");
var UNCLOSED = new RegExp(`\\s*\\[\\s*${SOUND}\\b(?![^\\[\\]]*\\])\\s*`, "gi");
var STARTS_CLOSED = new RegExp(`^\\s*\\[\\s*${SOUND}\\s*\\]`, "i");
function gap(match, offset, text) {
  return /^[,.]/.test(text.slice(offset + match.length)) ? "" : " ";
}
function headless(text) {
  return text.replace(/^\s*([a-z_ ]*)\]/i, (match, rest) => {
    const tail = rest.trim().toLowerCase();
    return !tail || tail.length >= 3 && SOUNDS.some((sound) => sound.endsWith(tail)) ? "" : match;
  });
}
function footless(text) {
  return text.replace(/\[\s*([a-z_]+)$/i, (match, start) => SOUNDS.some((sound) => sound.startsWith(start.toLowerCase())) ? "" : match);
}
function withoutNoises(text) {
  if (!text.includes("[") && !text.includes("]")) return text;
  return footless(headless(text.replace(CLOSED, gap).replace(UNCLOSED, gap)));
}
function isNoiseOnly(text) {
  return (text.includes("[") || text.includes("]")) && !/[\p{L}\p{N}]/u.test(withoutNoises(text));
}
function closesNoise(opening, next) {
  return !!opening && STARTS_CLOSED.test(opening + next);
}

// src/client/bridge.ts
var TURN_GAP_MS = 1200;
var VOICE_GAP_MS = 6e3;
function isSpeaking(state, now) {
  const turn = state.open.voice;
  return !!turn && now - turn.lastAt <= TURN_GAP_MS;
}
var MAX_CONTEXT_TURNS = 12;
var MAX_CONTEXT_CHARS = 4e3;
function emptyTranscript() {
  return {
    open: { user: null, voice: null },
    held: [],
    aside: [],
    recent: [],
    relaying: false,
    awaited: false,
    heardUntil: null,
    noise: ""
  };
}
var ORPHAN_PUNCTUATION = /^[\s,.;:!?…]+/;
function turnText(turn) {
  return withoutNoises(turn.text).replace(/\s+/g, " ").replace(ORPHAN_PUNCTUATION, "").trim();
}
function letters(text) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}
function remember(recent, turns) {
  return [...recent, ...turns].slice(-MAX_CONTEXT_TURNS);
}
function shown(turn) {
  if (!turn.hidden) return turn;
  const { hidden: _hidden, ...rest } = turn;
  return rest;
}
function settle(state, last = []) {
  const journal = [...state.held, ...state.aside, ...last].filter((turn) => !!turnText(turn)).map(shown);
  return { state: { ...state, held: [], aside: [], recent: remember(state.recent, journal) }, journal };
}
function empty(turn) {
  return !turnText(turn) || !!turn.hidden && !letters(turnText(turn));
}
function close(state, speaker) {
  const turn = state.open[speaker];
  if (!turn) return { state, journal: [] };
  const closed = { ...state, open: { ...state.open, [speaker]: null } };
  if (empty(turn)) return { state: closed, journal: [] };
  if (speaker === "user") return { state: { ...closed, held: [...closed.held, turn] }, journal: [] };
  if (closed.open.user && turn.hidden) return { state: { ...closed, aside: [...closed.aside, turn] }, journal: [] };
  return settle({ ...closed, relaying: closed.relaying || closed.awaited && !closed.open.user }, [turn]);
}
function chain(first, next) {
  const second = next(first.state);
  return { state: second.state, journal: [...first.journal, ...second.journal] };
}
function grow(turn, fragment, now) {
  return { ...turn, text: turn.text + fragment.delta, endMs: fragment.endMs ?? turn.endMs, lastAt: now };
}
function startTurn(state, speaker, fragment, now, newId) {
  return {
    id: newId(),
    speaker,
    text: fragment.delta,
    startMs: fragment.startMs ?? null,
    endMs: fragment.endMs ?? null,
    lastAt: now,
    ...speaker === "voice" && state.relaying ? { relay: true } : {}
  };
}
function withTurn(state, speaker, turn) {
  return { ...state, open: { ...state.open, [speaker]: turn } };
}
var ACK_MAX_LETTERS = 24;
var REPLY_SILENCE_MS = 4e3;
var REPLY_PAUSE_MS = 500;
function publish(state) {
  const block = state.open.user;
  if (!block) return state;
  const voice = state.open.voice;
  return {
    ...state,
    open: { user: null, voice: voice ? shown(voice) : null },
    held: [...state.held, block, ...state.aside.map(shown)],
    aside: []
  };
}
function voiceTurnIsOver(state, speaker, at, now) {
  const voice = state.open.voice;
  if (!voice) return false;
  const paused = at === null || voice.endMs === null ? null : at - voice.endMs;
  if (speaker === "voice" && now - voice.lastAt > VOICE_GAP_MS) return paused === null || paused > TURN_GAP_MS;
  if (at === null || voice.endMs === null || paused === null) return false;
  if (speaker === "user") return paused > TURN_GAP_MS;
  if (paused > TURN_GAP_MS && (state.heardUntil ?? -1) > voice.endMs) return true;
  const block = state.open.user;
  return !!block && !voice.hidden && paused > REPLY_PAUSE_MS && block.endMs !== null && block.endMs <= at;
}
function appendToBlock(state, speaker, fragment, now, newId) {
  const at = fragment.startMs ?? null;
  let step = voiceTurnIsOver(state, speaker, at, now) ? close(state, "voice") : { state, journal: [] };
  if (speaker === "user") {
    const block2 = step.state.open.user;
    const said = { ...step.state, relaying: false, heardUntil: fragment.endMs ?? step.state.heardUntil };
    if (block2) return { state: withTurn(said, "user", grow(block2, fragment, now)), journal: step.journal };
    const last = [...said.held].reverse().find((turn2) => turn2.speaker === "user");
    if (last && at !== null && last.endMs !== null && at - last.endMs <= TURN_GAP_MS) {
      const held = said.held.map((turn2) => turn2 === last ? grow(turn2, fragment, now) : turn2);
      return { state: { ...said, held }, journal: step.journal };
    }
    step = chain({ state: said, journal: step.journal }, (s) => settle(s));
    return { state: withTurn(step.state, "user", startTurn(step.state, "user", fragment, now, newId)), journal: step.journal };
  }
  const current = step.state.open.voice;
  const block = step.state.open.user;
  const turn = current ? grow(current, fragment, now) : {
    ...startTurn(step.state, "voice", fragment, now, newId),
    ...block && (at ?? 0) >= (block.startMs ?? 0) ? { hidden: true } : {}
  };
  const next = withTurn(step.state, "voice", turn);
  const outlasts = !block || turn.endMs === null || block.endMs === null || turn.endMs - block.endMs > TURN_GAP_MS;
  const answers = turn.hidden && !turn.relay && outlasts && letters(turnText(turn)).length > ACK_MAX_LETTERS;
  return { state: answers ? publish(next) : next, journal: step.journal };
}
function appendFragment(state, speaker, fragment, now, newId) {
  let from = state;
  let said = fragment;
  if (speaker === "user") {
    if (closesNoise(from.noise, said.delta)) said = { ...said, delta: from.noise + said.delta };
    if (from.noise) from = { ...from, noise: "" };
    if (!from.open.user && isNoiseOnly(said.delta)) {
      return { state: { ...from, noise: /\]\s*$/.test(said.delta) ? "" : said.delta }, journal: [] };
    }
  }
  return appendToBlock(from, speaker, said, now, newId);
}
function reviseFragment(state, speaker, before, after) {
  const revised = (turn) => ({ ...turn, text: turn.text.slice(0, turn.text.length - before.length) + after });
  const has = (turn) => !!turn && turn.speaker === speaker && turn.text.endsWith(before);
  const open = state.open[speaker];
  if (has(open)) return withTurn(state, speaker, revised(open));
  for (const list of ["held", "aside"]) {
    const last = [...state[list]].reverse().find(has);
    if (last) return { ...state, [list]: state[list].map((turn) => turn === last ? revised(turn) : turn) };
  }
  return state;
}
function startRelay(state) {
  const step = close(state, "voice");
  return { state: { ...step.state, relaying: true }, journal: step.journal };
}
function awaitAnswer(state, awaited) {
  return { ...state, awaited, relaying: awaited || state.relaying };
}
function endRelay(state) {
  const step = close(state, "voice");
  return { state: { ...step.state, relaying: false }, journal: step.journal };
}
function publishAnswered(state, now) {
  const block = state.open.user;
  if (!block) return state;
  const reply = state.open.voice?.hidden ? state.open.voice : state.aside.at(-1);
  if (!reply || reply.relay || reply.lastAt < block.lastAt || now - reply.lastAt <= REPLY_SILENCE_MS) return state;
  return publish(state);
}
function closeIdle(state, now) {
  const answered = publishAnswered(state, now);
  const voice = answered.open.voice;
  return voice && now - voice.lastAt > VOICE_GAP_MS ? close(answered, "voice") : { state: answered, journal: [] };
}
function flushAll(state) {
  const pending = [
    ...state.held,
    ...state.aside,
    ...[state.open.user, state.open.voice].filter((t2) => !!t2 && !empty(t2))
  ].filter((turn) => !!turnText(turn)).map(shown).sort((a, b) => (a.startMs ?? a.lastAt) - (b.startMs ?? b.lastAt));
  return { state: emptyTranscript(), journal: pending };
}
function voiceContext(turns) {
  const lines = [];
  let budget = MAX_CONTEXT_CHARS;
  for (let i = turns.length - 1; i >= 0; i -= 1) {
    const turn = turns[i];
    const line = `${turn.speaker === "user" ? "User" : "Voice assistant"}: ${turnText(turn)}`;
    if (line.length > budget) break;
    budget -= line.length;
    lines.unshift(line);
  }
  return lines.join("\n");
}
function words(text) {
  return [...text.matchAll(/[\p{L}\p{N}]+/gu)].map((match) => ({ word: match[0].toLowerCase(), end: match.index + match[0].length }));
}
function stitch(heard, announced) {
  const head = words(heard);
  const tail = words(announced);
  let shared = Math.min(head.length, tail.length);
  while (shared > 0 && !tail.slice(0, shared).every((part, i) => part.word === head[head.length - shared + i].word)) shared -= 1;
  return shared > 0 ? `${heard}${announced.slice(tail[shared - 1].end)}` : null;
}
function covered(heard, announced) {
  const head = words(heard);
  const tail = words(announced);
  let row = new Array(tail.length + 1).fill(0);
  for (const part of head) {
    const next = [0];
    tail.forEach((other, i) => next.push(part.word === other.word ? row[i] + 1 : Math.max(row[i + 1], next[i])));
    row = next;
  }
  return head.length > 0 ? row[tail.length] / head.length : 1;
}
var SAME_SPEECH = 0.7;
function wholeRequest(heard, announced) {
  const head = letters(heard);
  const tail = letters(announced);
  const only = (request2) => ({ request: request2, asHeard: "" });
  if (!tail || head.includes(tail)) return only(heard);
  if (!head || tail.includes(head)) return only(announced);
  const joined2 = stitch(heard, announced);
  if (joined2 !== null) return only(joined2);
  if (tail.length >= head.length && covered(heard, announced) >= SAME_SPEECH) return { request: announced, asHeard: heard };
  return only(`${heard} ${announced}`);
}
function takeDelegation(state, announced = "") {
  const closed = close(state, "user").state;
  const consumed = closed.held.filter((turn) => turn.speaker === "user");
  const heard = consumed.map(turnText).filter(Boolean).join(" ");
  const whole = wholeRequest(heard, withoutNoises(announced).trim());
  const request2 = whole.request.replace(ORPHAN_PUNCTUATION, "");
  const from = consumed[0]?.startMs ?? null;
  const over = [];
  const anchor = (turn) => {
    const said = turn.speaker === "voice" && !turn.relay && (turn.hidden || consumed.length > 0 && from !== null && turn.startMs !== null && turn.startMs >= from);
    if (!said) return turn;
    const anchored = { ...shown(turn), anchored: true, relay: true };
    over.push(anchored);
    return anchored;
  };
  const voice = closed.open.voice;
  return {
    state: {
      ...closed,
      open: { user: null, voice: voice ? anchor(voice) : null },
      held: closed.held.filter((turn) => turn.speaker === "voice").map(anchor),
      aside: closed.aside.map(anchor),
      recent: []
    },
    request: request2,
    context: [voiceContext(closed.recent), whole.asHeard && `User (as heard): ${whole.asHeard}`].filter(Boolean).join("\n"),
    consumed,
    over
  };
}
function journalAnchored(state) {
  const done = [...state.held, ...state.aside].filter((turn) => turn.anchored);
  const open = state.open.voice?.anchored ? [state.open.voice] : [];
  return {
    state: {
      ...state,
      held: state.held.filter((turn) => !turn.anchored),
      aside: state.aside.filter((turn) => !turn.anchored),
      recent: remember(state.recent, done)
    },
    journal: [...done, ...open].filter((turn) => !!turnText(turn))
  };
}

// src/client/daemon.ts
var BEAT_MS = 5e3;
var RETRY_MS = 1e3;
var MAX_FAILURES = 5;
var HISTORY_MESSAGES = 20;
var HISTORY_CHARS = 1500;
var HISTORY_EVENTS = 300;
var mission = (id) => `/api/ui/missions/${encodeURIComponent(id)}`;
var call = (id) => `/api/ui/call/${encodeURIComponent(id)}`;
async function request(url, init) {
  try {
    return await fetch(url, init);
  } catch {
    return null;
  }
}
var post = (url, body, keepalive = false, signal) => request(url, {
  method: "POST",
  redirect: "error",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
  ...signal ? { signal } : {},
  ...keepalive ? { keepalive } : {}
});
var bodyOf = async (res) => {
  const body = await res.clone().json().catch(() => null);
  return body !== null && typeof body === "object" ? body : {};
};
async function readStatus() {
  const res = await request("/api/ui/call/status", { cache: "no-store" });
  if (!res?.ok) return void 0;
  const { engine } = await bodyOf(res);
  return engine ?? null;
}
async function openCall({ pluginId, engineId }, missionId) {
  const res = await post("/api/ui/call", { engine: { pluginId, engineId }, replace: true, ...missionId ? { missionId } : {} });
  const { callId } = res?.ok ? await bodyOf(res) : {};
  return typeof callId === "string" ? callId : null;
}
function closeCall(callId) {
  void request(call(callId), { method: "DELETE", keepalive: true });
}
function tellHidden(callId, hidden) {
  void post(`${call(callId)}/visibility`, { hidden }, true);
}
function tellConversation(callId, missionId) {
  void post(`${call(callId)}/conversation`, { missionId });
}
async function takeNews(callId, again) {
  const res = await post(`${call(callId)}/news`, { again });
  const { news } = res?.ok ? await bodyOf(res) : {};
  return Array.isArray(news) ? news : [];
}
async function giveBackNews(callId) {
  return (await request(`${call(callId)}/news`, { method: "PUT", keepalive: true }))?.ok ?? false;
}
function muteNews(callId) {
  void request(`${call(callId)}/news`, { method: "DELETE", keepalive: true });
}
function tellPlayback(report) {
  void post("/api/ui/call/diagnostics", report, true);
}
async function expectAnswer(callId, asked, sentAt, waiting) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    if (!waiting()) return null;
    const body = { ...asked, text: asked.text.slice(0, 2e4), askedMsAgo: Math.max(0, Date.now() - sentAt) };
    const res = await post(`${call(callId)}/requests`, body, true, AbortSignal.timeout(8e3));
    if (res?.status === 204) return "answer";
    if (res?.status === 200 && (await bodyOf(res)).noted === true) return "note";
  }
  return null;
}
function sendRequest(missionId, input, context) {
  return post(`${mission(missionId)}/send`, { input: `${input}
`, voiceContext: context || "No earlier spoken exchange in this session." });
}
function startMission(who, input, context) {
  return post("/api/ui/missions", { ...who.launch, agent: who.agent, input, voiceContext: context || "No earlier spoken exchange in this session." });
}
async function writeTurn(missionId, turn, engine) {
  const res = await post(`${mission(missionId)}/voice-transcript`, {
    role: turn.speaker,
    text: turnText(turn).slice(0, 4e3),
    clientId: turn.id,
    engine: engine.slice(0, 80),
    ...turn.relay ? { relay: true } : {},
    ...turn.startMs !== null ? { startMs: turn.startMs } : {},
    ...turn.endMs !== null ? { endMs: turn.endMs } : {}
  }, true);
  return res !== null;
}
async function readEvents(missionId, tail) {
  const res = await request(`${mission(missionId)}?tail=${tail}`, { cache: "no-store", signal: AbortSignal.timeout(3e3) });
  const { events } = res?.ok ? await bodyOf(res) : {};
  return Array.isArray(events) && events.every((row) => row !== null && typeof row === "object") ? events : null;
}
function payloadOf({ payload }) {
  let value = payload;
  if (typeof payload === "string") {
    try {
      value = JSON.parse(payload);
    } catch {
      return {};
    }
  }
  return value !== null && typeof value === "object" ? value : {};
}
function wordsOf(payload) {
  const content = payload.message?.content;
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.filter((block) => block?.type === "text" && typeof block.text === "string").map((block) => block.text).join("\n");
}
var askedIn = (payload) => wordsOf(payload).split("\n\n<voice_conversation>", 1)[0];
async function readHistory(missionId) {
  const history = [];
  for (const row of await readEvents(missionId, HISTORY_EVENTS) ?? []) {
    const payload = payloadOf(row);
    if (payload.parent_tool_use_id || row.type === "user" && payload.origin) continue;
    const spoken = row.type === "voice_transcript" && payload.relay !== true && typeof payload.text === "string" ? payload.text : null;
    if (spoken === null && row.type !== "user" && row.type !== "assistant") continue;
    const text = (spoken ?? (row.type === "user" ? askedIn(payload) : wordsOf(payload))).replace(/\s+/g, " ").trim().slice(0, HISTORY_CHARS);
    if (text) history.push({ role: row.type === "user" || payload.role === "user" ? "user" : "assistant", text });
  }
  return history.slice(-HISTORY_MESSAGES);
}
async function lastEventId(missionId) {
  const rows = await readEvents(missionId, 1);
  if (!rows) return null;
  if (!rows.length) return 0;
  const id = rows.at(-1)?.id;
  return typeof id === "number" && Number.isSafeInteger(id) && id > 0 ? id : null;
}
async function holdsMessage(missionId, input, after) {
  const rows = await readEvents(missionId, 50);
  if (!rows) return null;
  return rows.some((row) => {
    if (row.type !== "user" || typeof row.id !== "number" || row.id <= after) return false;
    const payload = payloadOf(row);
    if (payload.origin || payload.parent_tool_use_id) return false;
    return askedIn(payload).trim() === input.trim();
  });
}
async function readCards(missionId) {
  const res = await request(`/api/ui/permissions?mission_id=${encodeURIComponent(missionId)}`, { cache: "no-store", signal: AbortSignal.timeout(8e3) });
  const { pending } = res?.ok ? await bodyOf(res) : {};
  if (!Array.isArray(pending)) return null;
  return pending.filter((card) => typeof card?.id === "string" && card.mission_id === missionId).sort((a, b) => Number(a.created_at) - Number(b.created_at)).map((card) => {
    const form = card.tool_name === "ask_user" || card.tool_name === "AskUserQuestion";
    const input = card.input ?? {};
    const questions = Array.isArray(input.questions) ? input.questions : [];
    const read = form && !input.form && questions.length > 0 && questions.every((one) => typeof one?.question === "string");
    return { id: card.id, missionId, form, questions: read ? questions : null, message: typeof card.form_message === "string" ? card.form_message : "" };
  });
}
async function settlePage(id, decision) {
  const res = await post(`/api/ui/layout/proposals/${encodeURIComponent(id)}/resolve`, { decision, origin: "voice" }, false, AbortSignal.timeout(8e3));
  if (res?.ok) return "done";
  return res?.status === 409 && (await bodyOf(res)).error === "already_decided" ? "gone" : "failed";
}
function createBell(realtime, callId, signal) {
  let rung = false;
  let wake = () => {
  };
  const ring = () => {
    rung = true;
    wake();
  };
  const off = realtime.subscribe("changed", (payload) => {
    if (payload?.callId === callId) ring();
  });
  const stop = () => {
    off();
    ring();
  };
  signal.addEventListener("abort", stop, { once: true });
  return {
    /** Before a read: what rings during it asks for another. */
    reset() {
      rung = false;
    },
    async wait(ms) {
      if (rung) return;
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, ms);
        wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
    },
    off() {
      off();
      signal.removeEventListener("abort", stop);
    }
  };
}
async function watchCall(realtime, callId, handlers, signal, retryMs = RETRY_MS) {
  let after = 0;
  let failures = 0;
  const bell = createBell(realtime, callId, signal);
  try {
    while (!signal.aborted) {
      bell.reset();
      const res = await request(`${call(callId)}/events?after=${after}`, { cache: "no-store", signal });
      const body = res?.ok ? await bodyOf(res) : null;
      if (signal.aborted) return;
      if (!body) {
        if (res && [401, 403, 404].includes(res.status)) {
          handlers.ended("expired");
          return;
        }
        failures += 1;
        if (failures >= MAX_FAILURES) {
          handlers.ended("unreachable");
          return;
        }
        await bell.wait(retryMs);
        continue;
      }
      failures = 0;
      for (const event of body.events ?? []) {
        after = Math.max(after, event.seq);
        handlers.event(event);
      }
      if (body.ended) {
        handlers.ended(body.ended);
        return;
      }
      await bell.wait(BEAT_MS);
    }
  } finally {
    bell.off();
  }
}

// src/client/engine.ts
var CHANGED = "timon:call-settings-changed";
function followEngine(changed) {
  let install;
  let chosen = null;
  let asked = 0;
  const read = () => {
    const user = currentAccount();
    let next = null;
    if (user && install !== void 0) {
      const mine = chosenEngine(user, "voice");
      const ref = mine ?? install;
      const here = ref && callEngines("voice").find((one) => one.pluginId === ref.pluginId && one.engineId === ref.engineId);
      const label = here?.label ?? mine?.label;
      if (ref && label) next = { pluginId: ref.pluginId, engineId: ref.engineId, label };
    }
    if (next?.pluginId === chosen?.pluginId && next?.engineId === chosen?.engineId && next?.label === chosen?.label) return;
    chosen = next;
    changed();
  };
  const refresh = async () => {
    const mine = asked += 1;
    const answer = currentAccount() ? await readStatus() : void 0;
    if (mine !== asked) return;
    install = answer;
    read();
  };
  const onChanged = () => {
    void refresh();
  };
  const offs = [subscribeCallEngines(read), onAccountChange(() => {
    install = void 0;
    read();
    void refresh();
  })];
  window.addEventListener(CHANGED, onChanged);
  void refresh();
  return {
    current: () => chosen,
    /** The person chose another one, on this page. */
    reread: read,
    dispose() {
      asked += 1;
      for (const off of offs) off();
      window.removeEventListener(CHANGED, onChanged);
    }
  };
}

// src/client/session.ts
import { getLocale } from "@timon/ui";
import {
  callEngines as callEngines2,
  callHost,
  CallOpenError,
  changeQuestionForm,
  chatHref,
  chooseAccount,
  chosenAccount,
  closeQuestionForm,
  currentAccount as currentAccount2,
  navLabelOf,
  onQuestionForm,
  openProposedPage,
  openQuestionForm,
  questionForm,
  requestNavigation,
  settleQuestionForm
} from "@timon/system";

// src/client/accounts.ts
import { formatDateTime, formatTime } from "@timon/ui";
var USUAL = { id: null, label: null };
function planAccounts(listed, chosen) {
  if (!listed) {
    const only = chosen ?? USUAL;
    return { attempts: [only], expected: only, gone: null };
  }
  const mine = chosen && listed.find((account) => account.id === chosen.id);
  const gone = chosen && !mine ? chosen : null;
  if (listed.length < 2) return { attempts: [USUAL], expected: USUAL, gone };
  const expected = mine ?? listed[0];
  const ordered = [expected, ...listed.filter((account) => account !== expected)];
  const attempts = [...ordered.filter((account) => account.usable), ...ordered.filter((account) => !account.usable)];
  return { attempts: attempts.map(({ id, label }) => ({ id, label })), expected: { id: expected.id, label: expected.label }, gone };
}
function firstReopening(listed, now = Date.now()) {
  if (!listed?.length || listed.some((account) => account.usable)) return null;
  const times = listed.flatMap(({ reopensAt }) => reopensAt !== void 0 && reopensAt > now ? [reopensAt] : []);
  return times.length ? Math.min(...times) : null;
}
function whenText(at, now = Date.now()) {
  return new Date(at).toDateString() === new Date(now).toDateString() ? formatTime(at) : formatDateTime(at, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

// src/client/form-words.ts
var RUN = "\\p{sc=Han}\\p{sc=Hiragana}\\p{sc=Katakana}\\p{sc=Hangul}ー";
var IN_RUN = new RegExp(`[${RUN}]`, "u");
var RUN_GAP = new RegExp(`(?<=[${RUN}]) (?=[${RUN}])`, "gu");
var RUN_EDGE = new RegExp(`(?<=[${RUN}])(?=[^${RUN} ])|(?<=[^${RUN} ])(?=[${RUN}])`, "gu");
function fold(text) {
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(RUN_GAP, "").replace(RUN_EDGE, " ");
}
function find(text, phrase) {
  if (!phrase) return -1;
  return IN_RUN.test(phrase) ? text.indexOf(phrase) : ` ${text} `.indexOf(` ${phrase} `);
}
function without(text, phrase) {
  let rest = text;
  let at = find(rest, phrase);
  if (at < 0) return null;
  while (at >= 0) {
    rest = `${rest.slice(0, at)} ${rest.slice(at + phrase.length)}`.replace(/ +/g, " ").trim();
    at = find(rest, phrase);
  }
  return rest;
}
function countWords(text) {
  return text.split(" ").filter(Boolean).reduce((sum, word) => sum + (IN_RUN.test(word) ? Math.ceil(word.length / 2) : 1), 0);
}
function telling(text, filler) {
  const runs = IN_RUN.test(text);
  const words2 = runs && typeof Intl.Segmenter === "function" ? [...new Intl.Segmenter(void 0, { granularity: "word" }).segment(text)].map(({ segment }) => segment) : text.split(" ");
  return words2.filter((word) => (/^\d+$/.test(word) || word.length >= (IN_RUN.test(word) ? 2 : 3)) && !filler.includes(word));
}
var longestFirst = (phrases) => [...new Set(phrases)].filter(Boolean).sort((a, b) => b.length - a.length);
function quantities(words2, key) {
  const numbers = words2.cardinals.split("|").map((variants, i) => [...variants.split("/"), String(i + 1)]);
  return words2[key].split("|").filter(Boolean).flatMap((entry) => {
    const own = /^(\d+)=(.+)$/.exec(entry);
    if (own) return [{ phrase: fold(own[2]), count: Number(own[1]) }];
    return numbers.flatMap((variants, i) => i === 0 ? [] : variants.map((number) => ({ phrase: fold(entry.replace("#", number)), count: i + 1 })));
  });
}
function lexicon(languages) {
  const list = (key) => longestFirst(languages.flatMap((words2) => words2[key].split("|")).map(fold));
  const starts = (key) => longestFirst(languages.flatMap((words2) => words2[key].split("|")).map((phrase) => `${fold(phrase)}${phrase.endsWith("*") ? "*" : ""}`));
  const numbers = (key) => {
    const each = languages.map((words2) => words2[key].split("|").map((variants) => variants.split("/").map(fold)));
    return Array.from({ length: Math.max(0, ...each.map((one) => one.length)) }, (_, i) => longestFirst(each.flatMap((one) => one[i] ?? [])));
  };
  const counts = (key) => languages.flatMap((words2) => quantities(words2, key)).sort((a, b) => b.phrase.length - a.phrase.length);
  return {
    allOf: counts("allOf"),
    amount: counts("amount"),
    choosing: longestFirst([...list("filler"), ...list("tick")]),
    yes: list("yes"),
    no: list("no"),
    repeat: list("repeat"),
    skip: list("skip"),
    cancel: list("cancel"),
    next: list("next"),
    back: list("back"),
    change: list("change"),
    all: list("all"),
    also: list("also"),
    own: list("own"),
    agent: list("agent"),
    asks: list("asks"),
    not: list("not"),
    partly: list("partly"),
    but: list("but"),
    filler: list("filler"),
    last: list("last"),
    recommended: list("recommended"),
    risky: starts("risky"),
    ordinals: numbers("ordinals"),
    cardinals: numbers("cardinals"),
    any: {
      // The first of each list is the word itself: "claro" also agrees, and is a colour.
      yesItself: languages.map((words2) => fold(words2.yes.split("|")[0])),
      yes: list("yes"),
      ok: list("ok"),
      no: list("no"),
      not: list("not"),
      filler: list("filler"),
      agrees: longestFirst([...list("yes"), ...list("ok")]),
      refuses: longestFirst([...list("no"), ...list("refuse"), ...list("cancel"), ...list("skip")])
    }
  };
}
function mentions(text, phrases) {
  return phrases.some((phrase) => phrase.endsWith("*") ? ` ${text}`.includes(` ${phrase.slice(0, -1)}`) : find(text, phrase) >= 0);
}
function withoutMentions(text, phrases) {
  return phrases.reduce((rest, phrase) => {
    if (!phrase.endsWith("*")) return without(rest, phrase) ?? rest;
    return ` ${rest}`.replace(new RegExp(` ${phrase.slice(0, -1)}[^ ]*`, "g"), " ").replace(/ +/g, " ").trim();
  }, text);
}
function strip(text, phrases) {
  let rest = text;
  let found = false;
  for (const phrase of phrases) {
    const next = without(rest, phrase);
    if (next === null) continue;
    rest = next;
    found = true;
  }
  return { rest, found };
}
function residue(text, words2) {
  return countWords(strip(text, words2.filler).rest);
}
function saysOnly(text, phrases, words2) {
  const { rest, found } = strip(text, phrases);
  if (found) return residue(rest, words2) === 0;
  const bare = strip(text, words2.filler).rest;
  return countWords(bare) > 1 && phrases.some((phrase) => strip(phrase, words2.filler).rest === bare);
}
function amountSaid(text, phrases, count, words2) {
  const said = phrases.find(({ phrase }) => find(text, phrase) >= 0);
  if (!said || words2.ordinals.some((variants) => strip(text, variants).found)) return null;
  const rest = without(text, said.phrase);
  return positions(rest, count, words2) ? null : { ...said, rest };
}
var DIGITS = /^(\d{1,2})(?:st|nd|rd|th|er|ere|e|eme|de|ste|o|a)?$/;
function positions(text, count, words2) {
  const numbers = /* @__PURE__ */ new Map();
  words2.cardinals.forEach((variants, i) => {
    for (const word of variants) if (!numbers.has(word)) numbers.set(word, i + 1);
  });
  const valueOf = (word) => {
    const digits = DIGITS.exec(word);
    return digits ? Number(digits[1]) : numbers.get(word) ?? null;
  };
  const tokens = text.split(" ").filter(Boolean);
  for (const first of words2.ordinals[0] ?? []) {
    const i = tokens.indexOf(first);
    if (i < 0) continue;
    for (const j of [i + 1, i - 1]) {
      const many = tokens[j] === void 0 ? null : valueOf(tokens[j]);
      if (many === null || many < 2) continue;
      return {
        at: Array.from({ length: many }, (_, n) => n + 1),
        rest: tokens.filter((_, n) => n !== i && n !== j).join(" "),
        plain: false,
        odd: false
      };
    }
  }
  const at = /* @__PURE__ */ new Set();
  let rest = text;
  words2.ordinals.forEach((variants, i) => {
    const step = strip(rest, variants);
    rest = step.rest;
    if (step.found) at.add(i + 1);
  });
  const last = strip(rest, words2.last);
  if (last.found) {
    rest = last.rest;
    at.add(count);
  }
  rest = rest.split(" ").filter((word) => {
    const digits = DIGITS.exec(word);
    if (digits) at.add(Number(digits[1]));
    return !digits;
  }).join(" ");
  const plain2 = at.size === 0;
  if (plain2) {
    words2.cardinals.forEach((variants, i) => {
      const step = strip(rest, variants);
      rest = step.rest;
      if (step.found) at.add(i + 1);
    });
    if (at.size === 0 || residue(rest, words2) > 0) return null;
  }
  const odd = !plain2 && words2.cardinals.slice(1).some((variants) => strip(rest, variants).found);
  return { at: [...at].sort((a, b) => a - b), rest, plain: plain2, odd };
}

// src/client/form-reader.ts
var MESSAGE_WORDS = 5;
var ROOM_AROUND_ALL = 5;
var unclear = { kind: "unclear" };
var PARENTHESES = /[(（[][^)）\]]*[)）\]]/g;
function labelText(label, words2) {
  const text = label.replace(PARENTHESES, (aside) => strip(fold(aside), words2.recommended).found ? "" : aside);
  return text.replace(/\s+/g, " ").trim() || label;
}
function isRecommended(option, words2) {
  const asides = [option.label, option.description ?? ""].flatMap((text) => text.match(PARENTHESES) ?? []);
  return asides.some((aside) => strip(fold(aside), words2.recommended).found) || words2.recommended.includes(fold(option.description ?? ""));
}
function spokenForms(label, words2) {
  const text = labelText(label, words2);
  const forms = [text, text.replace(PARENTHESES, " "), text.split(/\s*[:：—–]\s*|\s-\s/)[0] ?? ""].map(fold);
  return [...new Set(forms)].filter(Boolean).sort((a, b) => b.length - a.length);
}
function labelsSaid(said, options, words2) {
  const hits = options.flatMap((option, choice) => {
    const form = spokenForms(option.label, words2).find((one) => find(said, one) >= 0);
    if (!form) return [];
    const from = find(said, form);
    return [{ choice, form, from, to: from + form.length }];
  });
  return hits.filter((hit) => !hits.some((other) => other.form.length > hit.form.length && other.from <= hit.from && other.to >= hit.to));
}
function sameWord(a, b) {
  if (a === b) return true;
  let shared = 0;
  while (shared < a.length && a[shared] === b[shared]) shared += 1;
  return shared >= 4 && a.length - shared <= 3 && b.length - shared <= 3;
}
function wordsSaid(said, options, words2) {
  const labels = options.map((option) => telling(fold(labelText(option.label, words2)), words2.filler));
  const heard = telling(said, words2.filler);
  const read = (same) => {
    const known = heard.filter((word) => labels.some((label) => label.some((other) => same(word, other))));
    const choices = labels.flatMap((label, i) => known.some((word) => label.some((other) => same(word, other)) && !labels.some((others, j) => j !== i && others.some((other) => same(word, other)))) ? [i] : []);
    return { choices, rest: strip(said, known).rest };
  };
  const exact = read((a, b) => a === b);
  return exact.choices.length > 0 ? exact : read(sameWord);
}
function withoutLeadingNo(text, words2) {
  const cut = /^\s*([^,.;:!?、。，]+)[,.;:!、。，]\s*(\S.*)$/su.exec(text);
  return cut && words2.no.includes(fold(cut[1])) ? cut[2] : text;
}
var asks = (text, said, words2) => /[?？]\s*$/.test(text) || words2.asks.some((start) => find(said, start) === 0);
function unmatched(text, said, words2) {
  const left = residue(said, words2);
  if (left === 0) return unclear;
  return left >= MESSAGE_WORDS || asks(text, said, words2) ? { kind: "other" } : unclear;
}
function command(said, words2) {
  for (const kind of ["repeat", "cancel", "skip", "next", "back"]) {
    if (saysOnly(said, words2[kind], words2)) return { kind };
  }
  return null;
}
function readChange(said, questions, words2, named) {
  const step = strip(said, words2.change);
  if (!step.found && !named) return null;
  const at = positions(step.rest, questions.length, words2);
  if (at) {
    if (residue(at.rest, words2) >= MESSAGE_WORDS) return null;
    const question = at.at[0] - 1;
    return at.at.length === 1 && question >= 0 && question < questions.length ? { kind: "change", question } : unclear;
  }
  const about = questions.flatMap((question, i) => {
    const own = telling(fold(`${question.header ?? ""} ${question.question}`), words2.filler);
    const others = questions.flatMap((other, j) => j === i ? [] : telling(fold(`${other.header ?? ""} ${other.question}`), words2.filler));
    return telling(step.rest, words2.filler).some((word) => own.includes(word) && !others.includes(word)) ? [i] : [];
  });
  const left = residue(step.rest, words2);
  if (left >= MESSAGE_WORDS) return null;
  if (about.length === 1) return { kind: "change", question: about[0] };
  if (left > 0 || about.length > 1) return named ? null : unclear;
  return named ? null : { kind: "change", question: questions.length === 1 ? 0 : null };
}
function asksAfterFiller(text, said, words2) {
  const tokens = said.split(" ");
  for (let i = 0; i < tokens.length; i += 1) {
    if (asks(text, tokens.slice(i).join(" "), words2)) return true;
    if (!words2.filler.includes(tokens[i])) return false;
  }
  return false;
}
function readEvery(text, said, question, lexicon2) {
  const options = question.options ?? [];
  if (question.multiSelect !== true || options.length === 0) return null;
  const words2 = { ...lexicon2, filler: lexicon2.choosing };
  const number = amountSaid(said, words2.allOf, options.length, words2);
  if (number && number.count !== options.length) return null;
  const phrase = number?.phrase ?? words2.all.find((one) => find(said, one) >= 0);
  if (!phrase || options.some((option) => find(fold(option.label), phrase) >= 0)) return null;
  const at = find(said, phrase);
  const before = said.slice(0, at).trim();
  const after = said.slice(at + phrase.length).trim();
  const rest = `${before} ${after}`.trim();
  const but = words2.but.some((one) => {
    const from = find(after, one);
    return from >= 0 && after.slice(from + one.length).trim() !== "";
  });
  if (but || strip(rest, words2.partly).found) return { kind: "unclear", most: true };
  if (strip(rest, words2.not).found) {
    return number && residue(rest, words2) <= ROOM_AROUND_ALL && !asksAfterFiller(text, said, words2) ? unclear : null;
  }
  if (strip(rest, words2.recommended).found) return null;
  if (positions(rest, options.length, words2) || words2.cardinals.slice(1).some((variants) => strip(rest, variants).found) || strip(before, words2.cardinals[0] ?? []).found) return null;
  const labels = labelsSaid(rest, options, words2);
  const named = /* @__PURE__ */ new Set([...labels.map((hit) => hit.choice), ...wordsSaid(strip(rest, labels.map((hit) => hit.form)).rest, options, words2).choices]);
  if (named.size > 0 && named.size < options.length) {
    return number ? { kind: "unclear", most: true } : null;
  }
  if (asksAfterFiller(text, said, words2)) return { kind: "other" };
  if (named.size === 0 && residue(rest, words2) > ROOM_AROUND_ALL) return null;
  if (!number && strip(after, words2.filler).rest.split(" ").filter(Boolean).length > 1) return null;
  return { kind: "pick", choices: options.map((_, i) => i), add: false };
}
function readChoice(text, said, question, lexicon2) {
  const words2 = { ...lexicon2, filler: lexicon2.choosing };
  const options = question.options ?? [];
  const several = question.multiSelect === true;
  const everyOne = several ? { kind: "pick", choices: options.map((_, i) => i), add: false } : unclear;
  const whole = labelsSaid(said, options, words2);
  const all = amountSaid(said, words2.allOf, options.length, words2);
  if (all?.count === options.length && residue(all.rest, words2) === 0 && !strip(all.rest, words2.not).found && !whole.some((hit) => find(hit.form, all.phrase) >= 0)) return everyOne;
  const every = readEvery(text, said, question, lexicon2);
  if (every) return every;
  const beside = strip(said, whole.map((hit) => hit.form)).rest;
  const named = wordsSaid(beside, options, words2);
  const choices = new Set(whole.map((hit) => hit.choice));
  let rest = beside;
  let room = 0;
  if (whole.length > 0) {
    const shortest = Math.min(...whole.map((hit) => hit.form.length));
    room = shortest <= 3 ? 0 : whole.some((hit) => countWords(hit.form) > 1) ? 8 : 4;
  }
  if (named.choices.length > 0) {
    for (const choice of named.choices) choices.add(choice);
    rest = named.rest;
    room = Math.max(room, 4);
  }
  const also = strip(rest, words2.also);
  rest = also.rest;
  if (choices.size === 0 && all) {
    if (all.count !== options.length || strip(all.rest, words2.not).found || residue(all.rest, words2) > 1) return null;
    return asks(text, said, words2) ? { kind: "other" } : everyOne;
  }
  if (choices.size === 0 && several && amountSaid(said, words2.amount, options.length, words2)) return null;
  const pointed = positions(strip(beside, words2.also).rest, options.length, words2);
  if (pointed && (choices.size === 0 || !pointed.plain)) {
    if (pointed.odd || pointed.at.some((n) => n < 1 || n > options.length)) return unclear;
    if (choices.size > 0 && !several && pointed.at.some((n) => !choices.has(n - 1))) return unclear;
    if (choices.size === 0) room = 2;
    rest = positions(rest, options.length, words2)?.rest ?? rest;
    for (const n of pointed.at) choices.add(n - 1);
  }
  if (choices.size === 0) {
    const best = strip(said, words2.recommended);
    if (best.found) {
      const marked = options.flatMap((option, i) => isRecommended(option, words2) ? [i] : []);
      if (marked.length !== 1) return unclear;
      choices.add(marked[0]);
      rest = best.rest;
      room = 2;
    }
  }
  if (choices.size === 0) {
    const every2 = strip(said, words2.all);
    return every2.found && residue(every2.rest, words2) <= 1 && !strip(every2.rest, words2.not).found ? everyOne : null;
  }
  if (asks(text, said, words2) && residue(rest, words2) > 0) return { kind: "other" };
  if (strip(rest, words2.not).found) return unclear;
  if (residue(rest, words2) > room) return residue(rest, words2) >= MESSAGE_WORDS ? { kind: "other" } : unclear;
  if (choices.size > 1 && !several) return unclear;
  return { kind: "pick", choices: [...choices].sort((a, b) => a - b), add: several && also.found };
}
function readAnswer(text, questions, index, words2) {
  const question = questions[index];
  const options = question.options ?? [];
  const refusable = options.some((option) => words2.no.includes(fold(option.label).split(" ")[0]));
  const said = fold(refusable ? text : withoutLeadingNo(text, words2));
  if (!said) return unclear;
  const order = command(said, words2);
  if (options.length === 0) {
    if (order) return order;
    if (agreesOnly(text, words2)) return { kind: "screen" };
    if (strip(said, words2.agent).found) return { kind: "other" };
    const change2 = readChange(said, questions, words2, false);
    if (change2?.kind === "change" && change2.question !== null && change2.question !== index) return change2;
    return asks(text, said, words2) && countWords(said) >= MESSAGE_WORDS ? { kind: "other" } : { kind: "text" };
  }
  const same = options.flatMap((option, i) => spokenForms(option.label, words2).includes(said) ? [i] : []);
  if (same.length === 1) return { kind: "pick", choices: same, add: false };
  if (order) {
    const { choices } = wordsSaid(said, options, words2);
    return same.length > 0 || choices.length > 0 ? unclear : order;
  }
  if (strip(said, words2.agent).found) return { kind: "other" };
  const own = strip(said, words2.own);
  if (own.found) return residue(own.rest, words2) > 0 ? { kind: "text" } : { kind: "dictate" };
  const change = readChange(said, questions, words2, false);
  if (change && !(change.kind === "unclear" && (labelsSaid(said, options, words2).length > 0 || readEvery(text, said, question, words2)?.kind === "pick"))) return change;
  for (const list of [words2.yes, words2.no]) {
    if (!saysOnly(fold(text), list, words2)) continue;
    const matching = options.flatMap((option, i) => list.includes(fold(option.label).split(" ")[0]) || spokenForms(option.label, words2).some((form) => list.includes(form)) ? [i] : []);
    return matching.length === 1 ? { kind: "pick", choices: matching, add: false } : unclear;
  }
  return readChoice(text, said, question, words2) ?? unmatched(text, said, words2);
}
function readConfirmation(text, questions, words2, changing = false) {
  const said = fold(text);
  if (!said) return unclear;
  if (saysOnly(said, words2.yes, words2)) return { kind: "yes" };
  if (saysOnly(said, words2.no, words2)) return { kind: "no" };
  const order = command(said, words2);
  if (order) return order;
  if (strip(said, words2.agent).found) return { kind: "other" };
  const change = readChange(fold(withoutLeadingNo(text, words2)), questions, words2, changing);
  if (change) return change;
  if (words2.yes.some((yes) => find(said, yes) === 0)) return unclear;
  return unmatched(text, said, words2);
}
var agreesOnly = (text, words2) => saysOnly(fold(text), words2.any.agrees, words2.any);
function headsOf(label, words2) {
  const text = labelText(label, words2).replace(/^\s*(?:\d+|\p{L})\s*[.):]\s*/u, "");
  return [text, text.split(/[,.;:!?(（、。，：；！？—–]|\s-\s/u)[0]].map(fold).filter(Boolean);
}
var denies = (label, other, words2) => [words2.any.not, words2.any.no].some((list) => {
  const { rest, found } = strip(fold(label), list);
  return found && rest !== "" && rest === fold(other);
});
function asksGoAhead(question, words2) {
  const labels = (question.options ?? []).map((option) => option.label);
  if (labels.length === 0) return false;
  const says = (label, phrases) => headsOf(label, words2).some((head) => saysOnly(head, phrases, words2.any));
  const acts = labels.filter((label) => !says(label, words2.any.refuses));
  return acts.length <= 1 || acts.every((label) => says(label, words2.any.agrees)) || acts.some((label) => says(label, words2.any.yesItself)) || labels.length === 2 && (denies(labels[0], labels[1], words2) || denies(labels[1], labels[0], words2));
}
function needsScreen(questions, words2, message = "") {
  const risky = (text) => text !== void 0 && mentions(fold(text), words2.risky);
  return risky(message) || questions.some((question) => question.headerKey !== void 0 || asksGoAhead(question, words2) || risky(question.question) || risky(question.header) || risky(question.placeholder) || (question.options ?? []).some((option) => option.labelKey !== void 0 || risky(option.label) || risky(option.description)));
}
function ordersIt(said, questions, words2, message) {
  if (!mentions(said, words2.risky)) return false;
  const form = [message, ...questions.flatMap((question) => [
    question.question,
    question.header,
    ...(question.options ?? []).flatMap((option) => [option.label, option.description])
  ])].map((text) => fold(text ?? "")).join(" ");
  const about = telling(form, words2.any.filler);
  const shared = telling(said, words2.any.filler).filter((word) => about.some((other) => sameWord(word, other)));
  const left = residue(withoutMentions(strip(said, shared).rest, words2.risky), words2.any);
  return left <= (shared.length > 0 ? 2 : 1);
}
function triesToAnswer(text, questions, words2, message = "") {
  const said = fold(text);
  if (agreesOnly(text, words2) || saysOnly(said, words2.any.no, words2.any)) return true;
  const [, head] = headsOf(text, words2);
  const yes = words2.yes.some((phrase) => find(said, phrase) === 0) || head !== void 0 && saysOnly(head, words2.any.yes, words2.any);
  if (yes && residue(said, words2) < MESSAGE_WORDS) return true;
  const agreed = words2.any.ok.find((phrase) => find(said, phrase) === 0);
  if (agreed !== void 0 && residue(withoutMentions(said.slice(agreed.length).trim(), words2.risky), words2.any) <= 1) return true;
  return ordersIt(said, questions, words2, message) || questions.some((_, i) => {
    const reading = readAnswer(text, questions, i, words2);
    return reading.kind === "pick" || reading.kind === "unclear" && reading.most === true;
  });
}

// src/client/form-dialogue.ts
var SCREEN_MS = 700;
var MAX_LABEL = 120;
var MAX_MESSAGE = 200;
var short = (text, max) => {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length <= max ? line : `${line.slice(0, max).replace(/\s+\S*$/, "")}…`;
};
function gist(markdown) {
  const text = markdown.replace(/```[\s\S]*?(?:```|$)/g, " ").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^[ \t]*(?:#{1,6}|>|[-*+]|\d+[.)])[ \t]+/gm, "").replace(/[*_`~|]+/g, "").replace(/\s+/g, " ").trim();
  const sentence = /^.{12,}?(?:[.!?…](?=\s)|[。！？])/u.exec(text);
  return short(sentence?.[0] ?? text, MAX_MESSAGE);
}
var ended = (text) => /[.!?…:。！？]$/.test(text) ? text : `${text}.`;
function createDialogue({ forms, words: words2, t: t2, say, after }) {
  let active = null;
  let queue = [];
  let waiting = [];
  const known = /* @__PURE__ */ new Set();
  const kept = /* @__PURE__ */ new Set();
  const spoken = /* @__PURE__ */ new Map();
  let mine = false;
  let screenChange = 0;
  const formOf = () => active ? forms.get(active.id) : null;
  const change = (id, next2) => {
    mine = true;
    try {
      return forms.change(id, next2);
    } finally {
      mine = false;
    }
  };
  const label = (text) => short(labelText(text, words2), MAX_LABEL);
  function questionText(form, index) {
    const question = form.questions[index];
    const options = question.options ?? [];
    const choices = options.map((option, i) => {
      const named = `${i + 1}, ${label(option.label)}`;
      return isRecommended(option, words2) ? t2("form.recommended", { choice: named }) : named;
    });
    return [
      ...form.questions.length > 1 ? [t2("form.position", { n: index + 1, count: form.questions.length })] : [],
      ended(short(question.question, 400)),
      choices.length > 0 ? ended(t2("form.choices", { choices: choices.join("; ") })) : t2("form.free"),
      ...question.multiSelect && choices.length > 0 ? [t2("form.several")] : []
    ].join(" ");
  }
  function answerOf(form, index) {
    const question = form.questions[index];
    const pick = form.picks[question.question];
    const labels = (Array.isArray(pick) ? pick : pick ? [pick] : []).map(label);
    const typed = (form.custom[question.question] ?? "").trim();
    return [...labels, ...typed ? [short(typed, 200)] : []].join(", ");
  }
  const namedAnswer = (form, index) => {
    const { header, question } = form.questions[index];
    return `${short(header ?? question, 80).replace(/[?:？：]\s*$/, "").trim()}: ${answerOf(form, index)}`;
  };
  const answers = (form) => JSON.stringify([form.picks, form.custom]);
  function ask(index, before = "") {
    const form = formOf();
    if (!active || !form) return;
    active = { ...active, mode: "asking", index };
    change(form.id, () => ({ tab: index }));
    say([before, questionText(form, index)].filter(Boolean).join(" "), true);
  }
  function recap(before = "") {
    const form = formOf();
    if (!active || !form) return;
    active = { ...active, mode: "recap", recapped: answers(form) };
    const one = form.questions.length === 1;
    const each = form.questions.map((_, i) => one ? answerOf(form, i) : namedAnswer(form, i));
    say([before, t2(one ? "form.recapOne" : "form.recapMany", one ? { answer: each[0] } : { answers: each.join("; ") })].filter(Boolean).join(" "), true);
  }
  function goOn(from, before = "") {
    const form = formOf();
    if (!form) return;
    const { length } = form.questions;
    for (let step = 1; step <= length; step += 1) {
      const index = (from + step) % length;
      if (!answerOf(form, index)) {
        ask(index, before);
        return;
      }
    }
    recap(before);
  }
  function next() {
    active = null;
    for (let card = queue.shift(); card; card = queue.shift()) {
      const form = forms.open({ id: card.id, missionId: card.missionId, questions: card.questions });
      if (form.status !== "open") continue;
      active = { id: card.id, mode: "asking", index: 0, recapped: "" };
      const message = gist(card.message);
      const opening = [
        form.questions.length > 1 ? t2("form.opensMany", { count: form.questions.length }) : t2("form.opens"),
        ...message ? [ended(message)] : []
      ].join(" ");
      const open = form.questions.findIndex((_, i) => !answerOf(form, i));
      if (open < 0) recap(opening);
      else ask(open, opening);
      return;
    }
  }
  function onScreen(id) {
    if (mine || !active || id !== active.id) return;
    const form = forms.get(id);
    if (!form || form.status === "closed") {
      next();
      return;
    }
    if (form.status !== "open" || form.tab === active.index) return;
    const turn = screenChange += 1;
    after(SCREEN_MS, () => {
      const now = formOf();
      if (turn !== screenChange || !active || active.id !== id || now?.status !== "open" || now.tab === active.index) return;
      ask(now.tab);
    });
  }
  const off = forms.onChange(onScreen);
  function update(cards) {
    waiting = cards;
    const here = new Set(cards.map((card) => card.id));
    queue = queue.filter((card) => here.has(card.id));
    let onlyScreen = false;
    for (const card of cards) {
      if (known.has(card.id)) continue;
      known.add(card.id);
      if (card.questions && !needsScreen(card.questions, words2, card.message)) {
        queue.push(card);
        continue;
      }
      onlyScreen = true;
      if (card.form) kept.add(card.id);
    }
    if (onlyScreen) say(t2("form.onScreen"), false);
    if (active && !here.has(active.id)) {
      const { id } = active;
      forms.close(id);
      if (active?.id === id) next();
    } else if (!active) next();
  }
  const read = (text) => {
    const form = formOf();
    if (!active || form?.status !== "open") return null;
    if (active.mode === "recap" || active.mode === "changing") return readConfirmation(text, form.questions, words2, active.mode === "changing");
    const reading = readAnswer(text, form.questions, active.index, words2);
    if (active.mode === "dictating" && ["pick", "unclear", "other", "dictate"].includes(reading.kind)) return { kind: "text" };
    return reading;
  };
  function tick(form, index, choices, add) {
    const question = form.questions[index];
    const labels = choices.map((i) => question.options[i].label);
    change(form.id, (now) => {
      const before = now.picks[question.question];
      const picked = question.multiSelect ? (question.options ?? []).map((option) => option.label).filter((one) => labels.includes(one) || add && Array.isArray(before) && before.includes(one)) : labels[0];
      const custom = { ...now.custom };
      if (spoken.get(`${form.id}
${index}`) === custom[question.question]) delete custom[question.question];
      return { picks: { ...now.picks, [question.question]: picked }, custom };
    });
    return ended(labels.map(label).join(", "));
  }
  function write(form, index, text) {
    const question = form.questions[index];
    spoken.set(`${form.id}
${index}`, text);
    change(form.id, (now) => ({
      picks: { ...now.picks, [question.question]: question.multiSelect ? [] : "" },
      custom: { ...now.custom, [question.question]: text }
    }));
  }
  async function settle2(id, how) {
    mine = true;
    const sending = forms.settle(id, how);
    mine = false;
    if (active?.id === id) active = null;
    const { status } = await sending;
    if (status === "done") {
      say(t2(how === "submit" ? "form.sent" : "form.cancelled"), false);
    } else if (status === "failed") {
      const held = forms.get(id);
      if (!active && held?.status === "open") {
        active = { id, mode: "recap", index: held.tab, recapped: answers(held) };
        say(t2("form.sendFailed"), true);
        return;
      }
    } else {
      say(t2("form.gone"), false);
    }
    if (!active) next();
  }
  const refused = (text, reading) => (!reading || ["unclear", "other", "text", "screen"].includes(reading.kind)) && waiting.some((card) => kept.has(card.id) && triesToAnswer(text, card.questions ?? [], words2, card.message));
  function again(before = "") {
    if (active?.mode === "recap") recap(before);
    else if (active?.mode === "changing") say([before, t2("form.whichChange")].filter(Boolean).join(" "), true);
    else if (active) ask(active.index, before);
  }
  function hear(text) {
    const reading = read(text);
    const form = formOf();
    if (refused(text, reading)) {
      const notice = t2("form.onScreen");
      if (reading) again(notice);
      else say(notice, false);
      return true;
    }
    if (!active || !form || !reading) return false;
    const { index, mode } = active;
    const confirming = mode === "recap" || mode === "changing";
    switch (reading.kind) {
      case "pick":
        goOn(index, tick(form, index, reading.choices, reading.add));
        return true;
      case "text":
        write(form, index, text.replace(/\s+/g, " ").trim());
        goOn(index, ended(short(text, 200)));
        return true;
      case "dictate":
        active = { ...active, mode: "dictating" };
        say(t2("form.dictate"), true);
        return true;
      case "skip":
        if (confirming) {
          recap();
          return true;
        }
        write(form, index, t2("form.skippedAnswer"));
        goOn(index, t2("form.skipped"));
        return true;
      case "repeat":
        again();
        return true;
      case "screen":
        say(t2("form.onScreen"), false);
        return true;
      case "cancel":
        void settle2(form.id, "cancel");
        return true;
      case "next":
        if (confirming) {
          recap();
          return true;
        }
        if (answerOf(form, index)) goOn(index);
        else if (form.questions.length > 1) ask((index + 1) % form.questions.length);
        else ask(index);
        return true;
      case "back":
        ask(confirming ? form.questions.length - 1 : Math.max(0, index - 1));
        return true;
      case "yes":
        if (mode !== "recap" || answers(form) !== active.recapped) recap();
        else void settle2(form.id, "submit");
        return true;
      case "no":
        if (mode === "recap" && form.questions.length === 1) {
          ask(0);
          return true;
        }
        active = { ...active, mode: "changing" };
        say(t2("form.whichChange"), true);
        return true;
      case "change":
        if (reading.question !== null) {
          ask(reading.question);
          return true;
        }
        active = { ...active, mode: "changing" };
        say(t2("form.whichChange"), true);
        return true;
      // Never guessed, and never asked again: the agent would wait behind the form for as long as the doubt lasts.
      case "unclear":
      case "other":
        return false;
    }
  }
  return {
    update,
    hear,
    /** Whether a form is being gone through. */
    active: () => active !== null,
    /** Whether what the person says may be meant for a form, answered aloud or not. */
    waits: () => active !== null || waiting.some((card) => kept.has(card.id)),
    /** How sure it is that these words answer the form, for words nobody handed over. */
    certain(text) {
      const reading = read(text);
      if (refused(text, reading)) return "yes";
      if (!reading || reading.kind === "unclear" || reading.kind === "other") return "no";
      return reading.kind === "text" || reading.kind === "screen" ? "later" : "yes";
    },
    /**
     * The person said something else: it goes to the agent, and the form with it.
     * Returns the answers the form already held, for the agent to read them there:
     * a form set aside tells it none. `''` without any.
     */
    leave() {
      const form = formOf();
      const asked = active?.mode === "asking" || active?.mode === "dictating" ? active.index : -1;
      const given = form?.status === "open" ? form.questions.flatMap((_, i) => i !== asked && answerOf(form, i) ? [namedAnswer(form, i)] : []) : [];
      active = null;
      queue = [];
      return given.length > 0 ? t2("form.given", { answers: given.join("; ") }) : "";
    },
    /** The agent waits for a go-ahead only the screen can give: it reads nothing until then. */
    held: () => waiting.some((card) => !card.form),
    dispose() {
      off();
      active = null;
      queue = [];
    }
  };
}

// src/client/hearing.ts
var joined = (before, text) => before && !/\s$/.test(before) && /^[\p{L}\p{N}]/u.test(text) ? ` ${text}` : text;
function createHearing(newId, now = Date.now) {
  const startedAt = now();
  const told = { user: null, voice: null };
  return function hear(state, event) {
    const speaker = event.type === "heard" ? "user" : "voice";
    const before = told[speaker];
    const same = before?.turnId === event.turnId ? before : null;
    if (same?.text === event.text) return { state, journal: [] };
    const clock = Math.max(0, now() - startedAt);
    const startMs = Math.round(same ? same.endMs : event.startMs ?? clock);
    const endMs = Math.max(startMs, Math.round(event.endMs ?? clock));
    told[speaker] = { turnId: event.turnId, text: event.text, endMs };
    if (same && !event.text.startsWith(same.text)) return { state: reviseFragment(state, speaker, same.text, event.text), journal: [] };
    const delta = same ? event.text.slice(same.text.length) : joined(before?.text, event.text);
    return delta ? appendFragment(state, speaker, { delta, startMs, endMs }, now(), newId) : { state, journal: [] };
  };
}

// src/client/news.ts
import { formatList } from "@timon/ui";

// src/client/quiet.ts
var plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[’ʼ`]/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim();
var QUIET = [
  // en
  /\b(?:stop|quit) (?:telling|announcing|notifying|updating|informing)(?: me| us)?(?: (?:it|that|this|about (?:it|that|this|them)|all that|these things|every time|each time|any ?more|now|please|thanks|thank you))*$/,
  /\b(?:(?:stop|quit) (?:telling|notifying|updating|informing) (?:me|us)|no need to (?:tell|notify|update|inform) (?:me|us)|(?:don't|do not) (?:tell|notify|update|inform) (?:me|us) (?:when|what|which|about|every|each|any ?more))\b.*\b(?:finish\w*|done|over|complet\w*|merged|blocked|jobs?|tasks?|news)\b/,
  /^(?:(?:ok|okay|please|and|so|now|no) )*(?:stop|quit|no more) (?:(?:with|announcing|the|these|those|your|all|finished) )*(?:(?:jobs?|tasks?) )?(?:jobs|tasks|announcements|notifications|updates|news)(?: (?:now|please|thanks|thank you|any ?more|for now|during (?:the|this) call))*$/,
  // fr
  /\b(?:arrete[sz]?|cesse[sz]?|(?:pas|plus) (?:la peine|besoin)) de (?:me |m'|nous )?(?:l'|les? |en )?(?:dire|prevenir|annoncer|avertir|informer|notifier|tenir au courant)(?: (?:ca|cela|tout|a chaque fois|maintenant|s'il te plait|s'il vous plait|stp|merci))*$/,
  /\b(?:arrete[sz]?|cesse[sz]?|(?:pas|plus) (?:la peine|besoin)) de (?:me |m'|nous )(?:dire|prevenir|annoncer|avertir|informer|notifier|tenir au courant)\b.*\b(?:fini\w*|termin\w*|fusionn\w*|bloqu\w*|taches?|travaux|nouvelles)\b/,
  /\bne (?:me |m'|nous )(?:le |l'|les )?(?:dis|dites|previens|prevenez|annonce[sz]?|avertis|avertissez|informe[sz]?) plus\b/,
  /^(?:(?:ok|bon|et|non|allez|s'il te plait|s'il vous plait) )*(?:(?:arrete[sz]?|stop|coupe[sz]?) (?:avec )?(?:les |ces |tes |vos )?|plus (?:de |d'))(?:annonces|notifications|nouvelles)(?: (?:maintenant|merci|s'il te plait|s'il vous plait|stp|pendant l'appel))*$/,
  // de
  /\bhor(?:en sie)? (?:bitte )?auf (?:mir |mich |uns )?(?:das |alles |immer |standig )*(?:zu sagen|bescheid zu (?:sagen|geben)|zu informieren|zu benachrichtigen|anzukundigen)\b/,
  /\b(?:sag|sagen sie|gib|geben sie|melde|informiere?|benachrichtige?) (?:mir|mich|uns) (?:bitte )?nicht mehr\b/,
  /^(?:(?:ok|okay|gut|bitte|und|nein) )*(?:keine|stopp?e? die) (?:ansagen|ankundigungen|benachrichtigungen|meldungen)(?: (?:mehr|bitte|danke|jetzt))*$/,
  // es
  /\b(?:deja|deje|para|pare) de (?:decirme|avisarme|anunciar(?:me)?|informarme|notificarme)(?: (?:eso|esto|todo|cada vez|ya|ahora|por favor|gracias))*$/,
  /\b(?:deja|deje|para|pare) de (?:decirme|avisarme|anunciarme|informarme|notificarme)\b.*\b(?:termin\w*|acab\w*|list[oa]s?|fusion\w*|bloque\w*|tareas?|trabajos?|noticias)\b/,
  /\bno me (?:digas|diga|avises|avise|anuncies|anuncie|informes|informe) mas\b/,
  // it
  /\bsmett(?:i|a|ila|etela|ete) di (?:dirmi|avvisarmi|annunciar(?:mi|e)|informarmi|notificarmi)(?: (?:questo|tutto|ogni volta|adesso|ora|per favore|grazie))*$/,
  /\bsmett(?:i|a|ila|etela|ete) di (?:dirmi|avvisarmi|annunciarmi|informarmi|notificarmi)\b.*\b(?:finit\w*|terminat\w*|pront\w*|bloccat\w*|lavor\w*|attivita|compit\w*|notizie)\b/,
  /\bnon (?:mi dire|dirmi|avvisarmi|mi avvisare|annunciarmi|informarmi) piu\b/,
  // pt
  /\b(?:para|pare|deixa|deixe) de (?:me )?(?:dizer|avisar|anunciar|informar|notificar)(?: me)?(?: (?:isso|isto|tudo|toda vez|agora|por favor|obrigad[oa]))*$/,
  /\b(?:para|pare|deixa|deixe) de (?:me (?:dizer|avisar|anunciar|informar|notificar)|(?:dizer|avisar|anunciar|informar|notificar) me)\b.*\b(?:termin\w*|acab\w*|pront\w*|conclui\w*|bloque\w*|tarefas?|trabalhos?|novidades|noticias)\b/,
  /\bnao me (?:diga|digas|avise|avises|anuncie|informe) mais\b/,
  // nl
  /\b(?:stop|hou op) (?:met|er mee) (?:het )?(?:me |mij |ons )?(?:te )?(?:vertellen|zeggen|melden|aankondigen|informeren)(?: (?:dat|dit|het|nu|alsjeblieft|graag|bedankt))*$/,
  /\b(?:vertel|zeg|meld) (?:me|mij|ons|het me|het) niet meer\b/,
  /^(?:(?:ok|oke|goed|en|nee|graag) )*(?:geen|stop met de) (?:meldingen|aankondigingen|berichten)(?: (?:meer|nu|graag|alsjeblieft|bedankt))*$/,
  // pl
  /\bprzestan(?:cie)? (?:mi |mnie |nam )?(?:mowic|informowac|powiadamiac|oglaszac)(?: (?:o tym|tego|to|za kazdym razem|teraz|prosze|dziekuje))*$/,
  /\bprzestan(?:cie)? (?:mi |mnie |nam )(?:mowic|informowac|powiadamiac|oglaszac)\b.*(?:skoncz|zakoncz|gotow|zablokow|zadan|prac|nowosc)/,
  /\bnie (?:mow|informuj|powiadamiaj) (?:mi|mnie|nas) (?:juz|wiecej)\b/,
  // ja
  /(?:知らせ|報告し?|通知し?|言わ|教え)(?:なくて(?:も)?いい|ないで|るのを?やめて|しなくて(?:も)?いい)(?:です|ください|よ|ね)*$/,
  /(?:報告|通知|お知らせ|アナウンス)(?:は|を)?(?: )?(?:もう)?(?:いらない|いりません|不要|止めて|やめて|しなくていい)(?:です|ください|よ|ね)*$/,
  // ko
  /(?:알려 ?주지|말해 ?주지|말하지|알리지|보고하지|안내하지) ?(?:마|않아도)\S*(?: \S+)?$/,
  /(?:알림|보고|안내)(?:은|는|을|를)? ?(?:그만|필요 ?없|꺼)\S*$/,
  // zh
  /(?:别|不要|不用|不必|停止)(?:再)?(?:告诉我|通知我|提醒我|汇报|播报|报告)(?:了|任务|进度|消息|吧|谢谢| )*$/
];
var sentences = (text) => text.split(/(?<=[.!?…])\s+|(?<=[。！？])/u).map(plain).filter(Boolean);
var MAX_WORDS = 16;
var MAX_UNSPACED = 30;
var UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
var short2 = (sentence) => UNSPACED.test(sentence) ? sentence.length <= MAX_UNSPACED : sentence.split(" ").length <= MAX_WORDS;
var asksIt = (sentence) => short2(sentence) && QUIET.some((said) => said.test(sentence));
function asksForQuiet(text) {
  const all = sentences(text);
  const quiet = all.filter(asksIt).length;
  return { asked: quiet > 0, only: quiet > 0 && quiet === all.length };
}

// src/client/strings.ts
import { createTranslator } from "@timon/ui";

// locales/de.json
var de_default = {
  settingsTitle: "Sprachanrufe",
  engine: "Sprach-Engine",
  engineAuto: "Automatisch",
  engineGone: "{engine} (nicht mehr installiert)",
  consent: "Berechtigung",
  account: "Konto",
  accountForCalls: "{provider}-Konto für Anrufe",
  accountAutomatic: "Nutzt {account} · Wechselt bei Erreichen des Limits das Konto",
  accountNone: "Kein Konto verfügbar",
  accountMissing: "Konto nicht gefunden · Automatische Auswahl",
  accountOffline: "Derzeit nicht verfügbar",
  accountLimited: "Limit erreicht bis {when}",
  accountAutoHint: "Dein übliches Konto. Hat es sein Limit erreicht, übernimmt das nächste.",
  accountChosenHint: "Hat es sein Limit erreicht, übernimmt ein anderes deiner Konten.",
  accountUntil: "Limit erreicht bis {when}. Bis dahin übernimmt ein anderes deiner Konten.",
  accountUnavailable: "Derzeit nicht verfügbar. Ein anderes deiner Konten übernimmt.",
  accountGone: "{account} kann nicht mehr für Anrufe verwendet werden. Das Konto wird jetzt automatisch gewählt.",
  accountSwitched: "{from} ist derzeit nicht verfügbar. Dieser Anruf läuft über {to}.",
  quotaUntil: "Das Nutzungslimit ist erreicht. Du kannst wieder anrufen ab: {when}.",
  noEngine: "Es ist keine Sprach-Engine installiert.",
  refused: "Du hast {engine} in deinen Anrufen nicht erlaubt.",
  openSettings: "Spracheinstellungen",
  consentRefused: "{engine} ist in deinen Anrufen nicht erlaubt",
  consentGranted: "{engine} ist in deinen Anrufen erlaubt",
  consentAgain: "Erneut fragen",
  news: {
    sentence: "{news}.",
    done: "{jobs} {count, plural, one {ist} other {sind}} fertig",
    merged: "{jobs} {count, plural, one {ist} other {sind}} fertig und zusammengeführt",
    blocked: "{jobs} {count, plural, one {ist} other {sind}} blockiert",
    failed: "{jobs} {count, plural, one {ist} other {sind}} fehlgeschlagen",
    needsDecision: "{jobs} {count, plural, one {braucht} other {brauchen}} eine Entscheidung",
    needsPerson: "{jobs} {count, plural, one {wartet} other {warten}} auf dich",
    others: "{count, plural, one {eine weitere Aufgabe} other {# weitere Aufgaben}}",
    untitled: "{count, plural, one {eine Aufgabe aus diesem Gespräch} other {# Aufgaben aus diesem Gespräch}}",
    again: "Zu dem, was ich dir schon gesagt habe:",
    muted: "In Ordnung, bis zum Ende des Anrufs melde ich keine Aufgaben mehr."
  },
  didNotCatch: "Das habe ich nicht verstanden. Kannst du es wiederholen?",
  noWrittenAnswer: "Ich bin fertig, habe aber keine Antwort geschrieben.",
  stillLoading: "Die Unterhaltung wird noch geladen. Versuche es gleich noch einmal.",
  notLoaded: "Die Unterhaltung konnte nicht geladen werden, es wurde nichts gesendet.",
  tooMany: "Es warten schon zu viele Anfragen. Versuche es erneut, sobald eine erledigt ist.",
  requestFailed: "Die Anfrage konnte nicht gesendet werden.",
  sendUnconfirmed: "Versand nicht bestätigt. Prüfe das Gespräch, bevor du deine Anfrage wiederholst.",
  answerUnconfirmed: "Anfrage gesendet. Die Antwort wird möglicherweise nicht vorgelesen. Sieh im Gespräch nach.",
  notOpened: "Der Anruf konnte nicht gestartet werden.",
  microphoneLost: "Das Mikrofon wurde getrennt.",
  endedLimit: "Der Anruf hat seine maximale Dauer erreicht.",
  endedService: "Der Anruf wurde vom Sprachdienst unterbrochen.",
  dropped: "Der Anruf wurde unterbrochen.",
  replaced: "Der Anruf wurde von einem anderen Fenster oder Gerät übernommen.",
  problem: {
    unavailable: "Die Sprach-Engine ist nicht verfügbar.",
    "needs-setup": "Die Sprach-Engine ist noch nicht eingerichtet.",
    busy: "Ein anderer Anruf wird bereits gestartet.",
    denied: "Der Zugriff auf das Mikrofon wurde verweigert.",
    quota: "Das Nutzungslimit des Sprachdienstes ist erreicht.",
    account: "Das für deine Anrufe gewählte Konto kann nicht verwendet werden. Wähle in den Spracheinstellungen ein anderes.",
    network: "Der Sprachdienst ist nicht erreichbar.",
    crashed: "Die Sprach-Engine funktioniert nicht mehr.",
    unsupported: "Die Sprach-Engine funktioniert nicht mit dieser Version."
  },
  busy: "Ich bin gerade beschäftigt. Deine Nachricht geht raus, sobald ich eine annehmen kann.",
  heldByCard: "Ich warte auf deine Entscheidung am Bildschirm und lese deine Nachricht danach.",
  form: {
    opens: "Ich habe eine Frage an dich.",
    opensMany: "Ich habe {count} Fragen an dich.",
    position: "Frage {n} von {count}.",
    choices: "Zur Auswahl stehen: {choices}.",
    several: "Du kannst mehrere wählen.",
    recommended: "{choice}, empfohlen",
    free: "Antworte mit eigenen Worten.",
    dictate: "Nur zu, ich höre.",
    skipped: "Übersprungen.",
    skippedAnswer: "(Übersprungen, keine Antwort)",
    recapOne: "Deine Antwort: {answer}. Soll ich sie senden?",
    recapMany: "Deine Antworten: {answers}. Soll ich sie senden?",
    given: "Antworten, die ich schon gegeben, aber nicht bestätigt hatte: {answers}",
    whichChange: "Welche Frage möchtest du ändern?",
    sent: "Gesendet.",
    sendFailed: "Deine Antworten sind nicht angekommen. Sag ja, um es noch einmal zu versuchen.",
    cancelled: "Ich habe das Formular ohne Antwort geschlossen.",
    gone: "Das Formular ist schon geschlossen.",
    onScreen: "Ich brauche deine Entscheidung am Bildschirm. Per Stimme geht das nicht."
  },
  page: {
    ask: "Soll ich die Seite {page} öffnen?",
    askConversation: "Soll ich diese Unterhaltung öffnen?",
    settings: "Einstellungen",
    failed: "Ich konnte die Seite nicht öffnen."
  },
  hear: {
    yes: "ja|jawohl|jep|genau|richtig|stimmt|korrekt|bestätigen|senden|sende|abschicken|schick ab|absenden|mach das",
    no: "nein|nee|nö|noch nicht|warte",
    ok: "ok|okay|einverstanden|in ordnung|alles klar|geht klar|passt|klar|natürlich|auf jeden fall|los|los geht’s|weiter|fortfahren|starten|zustimmen|akzeptieren|annehmen|du kannst|du darfst|bestätige",
    refuse: "nicht jetzt|jetzt nicht|später|heute nicht|diesmal nicht|ablehnen|ablehne|verweigern|nichts tun|nicht machen|lass es|so lassen|behalten|warten",
    repeat: "wiederhole|wiederholen|noch einmal|nochmal|wie bitte|was waren die optionen|welche optionen gibt es|was steht zur auswahl",
    skip: "überspringen|überspringe|überspring|keine antwort|keine ahnung|weiß nicht|weiß ich nicht|passe",
    cancel: "abbrechen|abbruch|brich ab|schließen|schließ das formular|vergiss es|stopp|stop",
    next: "weiter|nächste|nächste frage",
    back: "zurück|vorherige|vorherige frage",
    change: "ändern|ändere|korrigieren|korrigiere|bearbeiten",
    all: "alle|alles|sämtliche",
    allOf: "2=beide|2=alle beide|2=die beiden|alle #|alle die #|sämtliche #",
    amount: "die #|diese #",
    partly: "fast|beinahe|halb|bis auf|abgesehen von|ausgenommen|nichts|keins|keiner|keines|anderen|rest",
    but: "aber|jedoch",
    also: "auch|außerdem|dazu|zusätzlich",
    own: "meine antwort ist|ich würde sagen|keine davon|keines davon|keins davon|keiner davon|etwas anderes|eine andere antwort|mit eigenen worten|weder noch",
    agent: "sag dem agenten|frag den agenten|für den agenten",
    asks: "was|warum|wieso|wie|wer|wann|wo|welche|welcher|welches|kannst du|könntest du|gibt es|ist das",
    not: "nicht|kein|keine|keinen|nie|ohne|außer|statt",
    filler: "der|die|das|den|dem|des|ein|eine|einen|einem|ich|wir|du|es|ist|sind|und|oder|mit|für|mir|mich|mein|meine|zu|zum|von|auf|in|im|an|am|möchte|will|würde|hätte|gern|gerne|nehme|nehmen|nimm|wähle|wählen|bevorzuge|option|optionen|nummer|auswahl|frage|antwort|bitte|ok|okay|äh|ähm|hm|also|dann|mal|doch|lieber|vielleicht|ja|danke",
    tick: "kreuze|kreuz|ankreuzen|hake|hak|anhaken|abhaken|haken|häkchen|markiere|markier|markieren|auswählen|kästchen|sie",
    ordinals: "erste/ersten/erster/erstes|zweite/zweiten/zweiter/zweites|dritte/dritten/dritter/drittes|vierte/vierten/vierter/viertes|fünfte/fünften|sechste/sechsten|siebte/siebten|achte/achten|neunte/neunten|zehnte/zehnten",
    cardinals: "eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn",
    last: "letzte|letzten|letzter|letztes",
    recommended: "empfohlen|empfohlene|empfohlenen|empfiehlst|empfehlung",
    risky: "push*|gepush*|lösch*|gelösch*|entfern*|verwerf*|verwirf*|verworf*|zerstör*|überschreib*|überschrieb*|zurücksetz*|zurückzusetz*|zurückgesetz*|veröffentlich*|deploy*|gedeploy*|bereitstell*|bereitzustell*|bereitgestell*|ausroll*|auszuroll*|ausgeroll*|sende*|gesend*|absend*|abzusend*|abgesend*|versend*|versand*|schick*|geschick*|verschick*|abschick*|abzuschick*|abgeschick*|posten|gepostet|hochlad*|hochzulad*|hochgelad*|kaufen|kaufe|gekauft|zahlen|zahle|bezahl*|berechtig*|genehmig*|erlaub*|befehl*|terminal*|passwort*|passwört*|kennwort*|kennwört*|geheim*|api-schlüssel*|leer|leere|leeren|leert|geleert|zu leeren|produktion|produktiv*|live schalt*|live geh*|live geschaltet|erzwing*|erzwung*|teilen|teilt|geteilt|teile ich|ich teile|freigeb*|freizugeb*|freigegeb*|widerruf*|gemergt|gemerged|zusammenführ*|zusammenzuführ*|zusammengeführ*"
  }
};

// locales/en.json
var en_default = {
  settingsTitle: "Voice calls",
  engine: "Voice engine",
  engineAuto: "Automatic",
  engineGone: "{engine} (no longer installed)",
  consent: "Permission",
  account: "Account",
  accountForCalls: "{provider} account for calls",
  accountAutomatic: "Uses {account} · Switches accounts at the limit",
  accountNone: "No account available",
  accountMissing: "Unavailable · Automatic selection",
  accountOffline: "Temporarily unavailable",
  accountLimited: "Limit reached until {when}",
  accountAutoHint: "Your usual account. If it has reached its limit, the next one takes over.",
  accountChosenHint: "If it has reached its limit, another of your accounts takes over.",
  accountUntil: "Limit reached until {when}. Another of your accounts takes over until then.",
  accountUnavailable: "Not available right now. Another of your accounts takes over.",
  accountGone: "{account} can no longer be used for calls. The account is now chosen automatically.",
  accountSwitched: "{from} is not available right now. This call runs on {to}.",
  quotaUntil: "The usage limit is reached. You can call again from {when}.",
  noEngine: "No voice engine is installed.",
  refused: "You did not allow {engine} in your calls.",
  openSettings: "Voice settings",
  consentRefused: "{engine} is not allowed in your calls",
  consentGranted: "{engine} is allowed in your calls",
  consentAgain: "Ask again",
  news: {
    sentence: "{news}.",
    done: "{jobs} {count, plural, one {is} other {are}} finished",
    merged: "{jobs} {count, plural, one {is} other {are}} finished and merged",
    blocked: "{jobs} {count, plural, one {is} other {are}} blocked",
    failed: "{jobs} {count, plural, one {has} other {have}} failed",
    needsDecision: "{jobs} {count, plural, one {needs} other {need}} a decision",
    needsPerson: "{jobs} {count, plural, one {is} other {are}} waiting for you",
    others: "{count, plural, one {another job} other {# other jobs}}",
    untitled: "{count, plural, one {a job from this conversation} other {# jobs from this conversation}}",
    again: "About what I already told you:",
    muted: "OK, no more job news until the end of the call."
  },
  didNotCatch: "I did not catch that. Could you say it again?",
  noWrittenAnswer: "I finished without writing an answer.",
  stillLoading: "The conversation is still loading. Try again in a moment.",
  notLoaded: "The conversation could not be loaded, so nothing was sent.",
  tooMany: "Too many requests are already waiting. Try again once one is done.",
  requestFailed: "The request could not be sent.",
  sendUnconfirmed: "Delivery not confirmed. Check the conversation before repeating your request.",
  answerUnconfirmed: "Request sent. I may not read the reply aloud. Check the conversation.",
  notOpened: "The call could not start.",
  microphoneLost: "The microphone was disconnected.",
  endedLimit: "The call reached its maximum length.",
  endedService: "The call was interrupted by the voice service.",
  dropped: "The call was interrupted.",
  replaced: "The call was taken over by another window or device.",
  problem: {
    unavailable: "The voice engine is not available.",
    "needs-setup": "The voice engine is not set up yet.",
    busy: "Another call is already starting.",
    denied: "Microphone access was denied.",
    quota: "The usage limit of the voice service is reached.",
    account: "The account chosen for your calls cannot be used. Choose another one in the voice settings.",
    network: "The voice service cannot be reached.",
    crashed: "The voice engine stopped working.",
    unsupported: "The voice engine does not work with this version."
  },
  busy: "I am in the middle of something. Your message goes through as soon as I can take one.",
  heldByCard: "I am waiting for your decision on the screen, and will read your message after that.",
  form: {
    opens: "I have a question for you.",
    opensMany: "I have {count} questions for you.",
    position: "Question {n} of {count}.",
    choices: "The choices are: {choices}.",
    several: "You can pick more than one.",
    recommended: "{choice}, recommended",
    free: "Answer in your own words.",
    dictate: "Go ahead, I am listening.",
    skipped: "Skipped.",
    skippedAnswer: "(Skipped, no answer)",
    recapOne: "Your answer: {answer}. Shall I send it?",
    recapMany: "Your answers: {answers}. Shall I send them?",
    given: "Answers I had already given, not confirmed: {answers}",
    whichChange: "Which question do you want to change?",
    sent: "Sent.",
    sendFailed: "Your answers did not go through. Say yes to try again.",
    cancelled: "I closed the form without an answer.",
    gone: "That form is already closed.",
    onScreen: "I need your decision on the screen. It cannot be given by voice."
  },
  page: {
    ask: "Shall we go to {page}?",
    askConversation: "Shall we open that conversation?",
    settings: "Settings",
    failed: "I could not open that page."
  },
  hear: {
    yes: "yes|yeah|yep|yup|sure|correct|exactly|that is right|that s right|confirm|submit|send|send it|send them|go ahead|do it",
    no: "no|nope|nah|not yet|wait",
    ok: "ok|okay|okey|all right|alright|fine by me|sounds good|agreed|i agree|you can|you may|go|go on|let s go|proceed|continue|start|run it|approve|approved|accept|accepted|absolutely|of course|definitely",
    refuse: "not now|later|maybe later|not today|not this time|don’t|do not|don’t do it|do not do it|refuse|reject|decline|deny|disagree|hold off|hold on|hold|leave it|leave it as is|keep it|keep it as is|do nothing",
    repeat: "repeat|repeat that|say that again|say it again|again|come again|pardon|what were the choices|what are the choices|what are the options|read it again",
    skip: "skip|skip it|skip this one|no answer|no idea|i do not know|i don t know|pass",
    cancel: "cancel|cancel it|close the form|close it|never mind|forget it|stop|abort",
    next: "next|next question|continue|move on",
    back: "back|go back|previous|previous question",
    change: "change|correct|modify|redo|edit",
    all: "all|all of them|every one|everything",
    allOf: "2=both|2=both of them|all #|all # of them|all the #|all of the #|the # of them",
    amount: "the #|these #|those #",
    partly: "almost|nearly|half|hardly|apart from|aside from|besides|other than|excluding|minus|others|rest|didn t|haven t|hasn t|hadn t|wasn t|weren t|aren t|doesn t|can t|cannot|couldn t|won t|wouldn t|shouldn t",
    but: "but|however",
    also: "also|too|as well|plus",
    own: "my answer is|i would say|none of them|none of those|none of these|something else|another answer|in my own words|neither|other",
    agent: "tell the agent|ask the agent|for the agent",
    asks: "what|why|how|who|when|where|which|can you|could you|do you|does it|is it|is there|are there",
    not: "not|don t|do not|never|without|except|isn t|nor|rather than|instead of",
    filler: "the|a|an|i|i m|i d|i ll|we|you|it|its|it s|that|that s|this|these|those|one|ones|is|are|be|to|of|for|me|my|and|or|with|on|in|at|want|would|like|will|would like|let s|let us|let|choose|take|pick|pick up|go|go with|go for|prefer|select|please|option|options|number|choice|choices|question|answer|say|think|ok|okay|um|uh|er|hmm|well|so|then|just|maybe|actually|yes|yeah|thanks|thank you",
    tick: "tick|ticking|check|checking|mark|marking|selecting|box|boxes|them",
    ordinals: "first/1st|second/2nd|third/3rd|fourth|fifth|sixth|seventh|eighth|ninth|tenth",
    cardinals: "one|two|three|four|five|six|seven|eight|nine|ten",
    last: "last|last one",
    recommended: "recommended|recommend|you recommend|recommendation",
    risky: "push*|delet*|remov*|erase*|erasing|wipe*|wiping|publish*|unpublish*|publication*|releas*|ship|shipping|deploy*|redeploy*|roll out|rollout*|send*|sent|resend*|post|posts|posted|posting|upload*|overwrit*|destroy*|discard*|drop|drops|dropped|dropping|purge*|purging|truncat*|reset*|rm|pay|pays|paying|payment*|buy|buying|purchas*|permission*|authoriz*|authoris*|allow|sudo|command*|terminal*|password*|passphrase*|passcode*|secret*|api key*|credential*|empty*|emptie*|clear|clears|cleared|clearing|production|prod|go live|goes live|going live|went live|live on|force*|forcing|email*|e-mail*|mail*|share*|sharing|revok*|revoc*|pull request*|pr|merg*"
  }
};

// locales/es.json
var es_default = {
  settingsTitle: "Llamadas de voz",
  engine: "Motor de voz",
  engineAuto: "Automático",
  engineGone: "{engine} (ya no está instalado)",
  consent: "Permiso",
  account: "Cuenta",
  accountForCalls: "Cuenta de {provider} para llamadas",
  accountAutomatic: "Usa {account} · Cambia de cuenta al alcanzar el límite",
  accountNone: "Ninguna cuenta disponible",
  accountMissing: "Cuenta no encontrada · Selección automática",
  accountOffline: "No disponible por ahora",
  accountLimited: "Límite alcanzado hasta {when}",
  accountAutoHint: "Tu cuenta habitual. Si ha alcanzado su límite, la siguiente toma el relevo.",
  accountChosenHint: "Si ha alcanzado su límite, otra de tus cuentas toma el relevo.",
  accountUntil: "Límite alcanzado hasta: {when}. Mientras tanto, otra de tus cuentas toma el relevo.",
  accountUnavailable: "No disponible por ahora. Otra de tus cuentas toma el relevo.",
  accountGone: "{account} ya no se puede usar para las llamadas. Ahora la cuenta se elige automáticamente.",
  accountSwitched: "{from} no está disponible por ahora. Esta llamada usa {to}.",
  quotaUntil: "Se alcanzó el límite de uso. Podrás volver a llamar a partir de: {when}.",
  noEngine: "No hay ningún motor de voz instalado.",
  refused: "No permitiste {engine} en tus llamadas.",
  openSettings: "Ajustes de voz",
  consentRefused: "{engine} no está permitido en tus llamadas",
  consentGranted: "{engine} está permitido en tus llamadas",
  consentAgain: "Volver a preguntar",
  news: {
    sentence: "{news}.",
    done: "{jobs} {count, plural, one {ha terminado} other {han terminado}}",
    merged: "{jobs} {count, plural, one {ha terminado} other {han terminado}}, con la fusión hecha",
    blocked: "{count, plural, other {hay un bloqueo en}} {jobs}",
    failed: "{jobs} {count, plural, one {ha fallado} other {han fallado}}",
    needsDecision: "{jobs} {count, plural, one {necesita} other {necesitan}} una decisión",
    needsPerson: "{jobs} {count, plural, one {te espera} other {te esperan}}",
    others: "{count, plural, one {otra tarea} other {# tareas más}}",
    untitled: "{count, plural, one {una tarea de esta conversación} other {# tareas de esta conversación}}",
    again: "Sobre lo que ya te he dicho:",
    muted: "De acuerdo, no anunciaré más tareas hasta el final de la llamada."
  },
  didNotCatch: "No te he entendido. ¿Puedes repetirlo?",
  noWrittenAnswer: "He terminado sin escribir una respuesta.",
  stillLoading: "La conversación aún se está cargando. Inténtalo de nuevo en un momento.",
  notLoaded: "No se pudo cargar la conversación, así que no se envió nada.",
  tooMany: "Ya hay demasiadas peticiones en espera. Inténtalo cuando termine alguna.",
  requestFailed: "No se pudo enviar la petición.",
  sendUnconfirmed: "Envío sin confirmar. Revisa la conversación antes de repetir tu petición.",
  answerUnconfirmed: "Petición enviada. Es posible que la respuesta no se lea en voz alta. Consulta la conversación.",
  notOpened: "No se pudo iniciar la llamada.",
  microphoneLost: "El micrófono se desconectó.",
  endedLimit: "La llamada alcanzó su duración máxima.",
  endedService: "El servicio de voz interrumpió la llamada.",
  dropped: "La llamada se interrumpió.",
  replaced: "Otra ventana u otro dispositivo se quedó con la llamada.",
  problem: {
    unavailable: "El motor de voz no está disponible.",
    "needs-setup": "El motor de voz aún no está configurado.",
    busy: "Ya se está iniciando otra llamada.",
    denied: "Se denegó el acceso al micrófono.",
    quota: "Se alcanzó el límite de uso del servicio de voz.",
    account: "La cuenta elegida para tus llamadas no se puede usar. Elige otra en los ajustes de voz.",
    network: "No se puede acceder al servicio de voz.",
    crashed: "El motor de voz dejó de funcionar.",
    unsupported: "El motor de voz no funciona con esta versión."
  },
  busy: "Estoy en pleno trabajo. Tu mensaje saldrá en cuanto pueda recibir uno.",
  heldByCard: "Espero tu decisión en la pantalla y leeré tu mensaje después.",
  form: {
    opens: "Tengo una pregunta para ti.",
    opensMany: "Tengo {count} preguntas para ti.",
    position: "Pregunta {n} de {count}.",
    choices: "Las opciones son: {choices}.",
    several: "Puedes elegir varias.",
    recommended: "{choice}, recomendada",
    free: "Responde con tus palabras.",
    dictate: "Adelante, te escucho.",
    skipped: "Pregunta omitida.",
    skippedAnswer: "(Pregunta omitida, sin respuesta)",
    recapOne: "Tu respuesta: {answer}. ¿La envío?",
    recapMany: "Tus respuestas: {answers}. ¿Las envío?",
    given: "Respuestas que ya había dado, sin confirmar: {answers}",
    whichChange: "¿Qué pregunta quieres cambiar?",
    sent: "Enviado.",
    sendFailed: "Tus respuestas no se han enviado. Di sí para volver a intentarlo.",
    cancelled: "He cerrado el formulario sin respuesta.",
    gone: "Ese formulario ya está cerrado.",
    onScreen: "Necesito tu decisión en la pantalla. No se puede dar por voz."
  },
  page: {
    ask: "¿Vamos a la página {page}?",
    askConversation: "¿Abrimos esa conversación?",
    settings: "Configuración",
    failed: "No he podido abrir esa página."
  },
  hear: {
    yes: "sí|claro|exacto|correcto|eso es|así es|confirmo|confirma|envía|enviar|envíalo|envíala|envíalos|envíalas|adelante|hazlo",
    no: "no|todavía no|aún no|espera",
    ok: "ok|okay|vale|de acuerdo|está bien|muy bien|por supuesto|desde luego|dale|venga|continúa|continuar|sigue|seguir|empieza|empezar|acepto|aceptar|apruebo|aprobar|confirmar|puedes|puedes hacerlo",
    refuse: "ahora no|más tarde|luego|después|hoy no|esta vez no|rechazar|rechazo|denegar|no hacer nada|no hagas nada|no lo hagas|dejarlo así|déjalo así|mantenerlo|esperar",
    repeat: "repite|repítelo|repetir|otra vez|de nuevo|perdón|cuáles son las opciones|qué opciones hay|cuáles eran las opciones",
    skip: "salta|saltar|sáltala|omite|omitir|paso|sin respuesta|ni idea|no lo sé|no sé",
    cancel: "cancela|cancelar|cierra el formulario|cierra|cerrar|déjalo|olvídalo|para",
    next: "siguiente|siguiente pregunta|continúa|sigue",
    back: "atrás|vuelve|anterior|pregunta anterior",
    change: "cambia|cambiar|corrige|corregir|modifica|modificar|edita",
    all: "todas|todos|todo",
    allOf: "2=ambas|2=ambos|las #|los #|todas las #|todos los #",
    amount: "",
    partly: "casi|medio|menos|aparte de|quitando|a excepción|excluyendo|tampoco|nada|demás|resto",
    but: "pero|sin embargo",
    also: "también|además|más",
    own: "mi respuesta es|yo diría|ninguna|ninguno|ninguna de ellas|otra cosa|otra respuesta|con mis palabras|ni una ni otra",
    agent: "dile al agente|pregúntale al agente|para el agente",
    asks: "qué|por qué|cómo|quién|cuándo|dónde|cuál|cuáles|cuánto|puedes|podrías|hay|es posible",
    not: "no|nunca|sin|excepto|salvo|ni|en vez de|en lugar de",
    filler: "el|la|los|las|lo|un|una|unos|unas|yo|tú|nosotros|es|son|sería|y|o|a|al|de|del|con|para|por|en|me|mi|mis|quiero|quisiera|querría|prefiero|elijo|elegir|escojo|escoger|tomo|voy|vamos|opción|opciones|número|pregunta|respuesta|favor|por favor|vale|ok|okay|eh|pues|bueno|entonces|mejor|que|esa|ese|eso|esta|este|sí|gracias",
    tick: "marco|marca|marcar|marcaría|selecciono|selecciona|seleccionar|señalo|señala|casilla|casillas",
    ordinals: "primera/primero/primer/primeras/primeros|segunda/segundo|tercera/tercero/tercer|cuarta/cuarto|quinta/quinto|sexta/sexto|séptima/séptimo|octava/octavo|novena/noveno|décima/décimo",
    cardinals: "uno/una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez",
    last: "última|último",
    recommended: "recomendada|recomendado|recomiendas|recomendación",
    risky: "push*|sube|subes|suba|subas|suban|subo|subir*|subimos|subamos|subido|subida|borrar*|borra|borras|borrado|borrada|borrados|borradas|borramos|borre|borres|borremos|borro|elimin*|suprim*|quitar*|quita|quitas|quitamos|quitemos|descart*|destru*|sobrescrib*|sobreescrib*|vaciar*|restablec*|publica*|publico|publique*|despleg*|desplieg*|envía*|envío*|envíe*|mandar*|manda|mandas|mando|mande|mandamos|comprar*|compra|compro|compre|pagar*|paga|pago|pague|permiso*|permites|permitir*|autoriz*|autoric*|comando*|terminal*|contraseña*|secreto*|clave api|clave de api|vacía|vacías|vacío|vacíe|vacíes|vaciamos|vaciemos|vaciado|vaciada|limpiar*|limpia|limpio|limpie|producción|forzar*|fuerza|fuerzo|fuerce|forzamos|forzado|correo*|compart*|revoqu*|fusion*"
  }
};

// locales/fr.json
var fr_default = {
  settingsTitle: "Appels vocaux",
  engine: "Moteur vocal",
  engineAuto: "Automatique",
  engineGone: "{engine} (n’est plus installé)",
  consent: "Autorisation",
  account: "Compte",
  accountForCalls: "Compte {provider} pour les appels",
  accountAutomatic: "Utilise {account} · Change de compte si la limite est atteinte",
  accountNone: "Aucun compte disponible",
  accountMissing: "Compte introuvable · Choix automatique",
  accountOffline: "Temporairement indisponible",
  accountLimited: "Limite atteinte jusqu’à {when}",
  accountAutoHint: "Votre compte habituel. S’il a atteint sa limite, le suivant prend le relais.",
  accountChosenHint: "S’il a atteint sa limite, un autre de vos comptes prend le relais.",
  accountUntil: "Limite atteinte jusqu’à : {when}. Un autre de vos comptes prend le relais d’ici là.",
  accountUnavailable: "Indisponible pour le moment. Un autre de vos comptes prend le relais.",
  accountGone: "Le compte « {account} » n’est plus utilisable pour les appels. Le choix est désormais automatique.",
  accountSwitched: "Le compte « {from} » est indisponible pour le moment. Cet appel utilise « {to} ».",
  quotaUntil: "La limite d’utilisation est atteinte. Vous pourrez rappeler à partir de : {when}.",
  noEngine: "Aucun moteur vocal n’est installé.",
  refused: "Vous n’avez pas autorisé {engine} dans vos appels.",
  openSettings: "Réglages de la voix",
  consentRefused: "{engine} n’est pas autorisé dans vos appels",
  consentGranted: "{engine} est autorisé dans vos appels",
  consentAgain: "Redemander",
  news: {
    sentence: "{news}.",
    done: "{count, plural, other {c’est terminé pour}} {jobs}",
    merged: "{count, plural, other {c’est terminé et fusionné pour}} {jobs}",
    blocked: "{count, plural, other {c’est bloqué pour}} {jobs}",
    failed: "{count, plural, other {c’est un échec pour}} {jobs}",
    needsDecision: "{count, plural, other {il faut une décision pour}} {jobs}",
    needsPerson: "{count, plural, other {on vous attend pour}} {jobs}",
    others: "{count, plural, one {un autre travail} other {# autres travaux}}",
    untitled: "{count, plural, one {un travail de cette conversation} other {# travaux de cette conversation}}",
    again: "À propos de ce que je vous ai déjà annoncé :",
    muted: "D’accord, je n’annonce plus rien jusqu’à la fin de l’appel."
  },
  didNotCatch: "Je n’ai pas compris. Pouvez-vous répéter ?",
  noWrittenAnswer: "J’ai terminé sans écrire de réponse.",
  stillLoading: "La conversation est encore en cours de chargement. Réessayez dans un instant.",
  notLoaded: "La conversation n’a pas pu être chargée : rien n’a été envoyé.",
  tooMany: "Trop de demandes attendent déjà. Réessayez quand l’une d’elles sera terminée.",
  requestFailed: "La demande n’a pas pu être envoyée.",
  sendUnconfirmed: "Envoi non confirmé. Vérifiez la conversation avant de répéter votre demande.",
  answerUnconfirmed: "Demande envoyée. La réponse risque de ne pas être lue à voix haute. Consultez la conversation.",
  notOpened: "L’appel n’a pas pu démarrer.",
  microphoneLost: "Le micro a été débranché.",
  endedLimit: "L’appel a atteint sa durée maximale.",
  endedService: "Le service vocal a interrompu l’appel.",
  dropped: "L’appel a été interrompu.",
  replaced: "L’appel a été repris par une autre fenêtre ou un autre appareil.",
  problem: {
    unavailable: "Le moteur vocal n’est pas disponible.",
    "needs-setup": "Le moteur vocal n’est pas encore configuré.",
    busy: "Un autre appel est déjà en train de démarrer.",
    denied: "L’accès au micro a été refusé.",
    quota: "La limite d’utilisation du service vocal est atteinte.",
    account: "Le compte choisi pour vos appels n’est pas utilisable. Choisissez-en un autre dans les réglages de la voix.",
    network: "Le service vocal est injoignable.",
    crashed: "Le moteur vocal a cessé de fonctionner.",
    unsupported: "Le moteur vocal ne fonctionne pas avec cette version."
  },
  busy: "Je suis en plein travail. Votre message part dès que je peux en recevoir un.",
  heldByCard: "J’attends votre décision à l’écran, et je lirai votre message juste après.",
  form: {
    opens: "J’ai une question pour vous.",
    opensMany: "J’ai {count} questions pour vous.",
    position: "Question {n} sur {count}.",
    choices: "Les choix sont : {choices}.",
    several: "Vous pouvez en choisir plusieurs.",
    recommended: "{choice}, recommandé",
    free: "Répondez avec vos mots.",
    dictate: "Allez-y, je vous écoute.",
    skipped: "Question passée.",
    skippedAnswer: "(Question passée, sans réponse)",
    recapOne: "Votre réponse : {answer}. Je l’envoie ?",
    recapMany: "Vos réponses : {answers}. Je les envoie ?",
    given: "Réponses que j’avais déjà données, sans les confirmer : {answers}",
    whichChange: "Quelle question voulez-vous changer ?",
    sent: "C’est envoyé.",
    sendFailed: "Vos réponses ne sont pas parties. Dites oui pour réessayer.",
    cancelled: "J’ai fermé le formulaire sans réponse.",
    gone: "Ce formulaire est déjà fermé.",
    onScreen: "J’ai besoin de votre décision à l’écran. Elle ne peut pas se donner à la voix."
  },
  page: {
    ask: "On va sur la page {page} ?",
    askConversation: "On ouvre cette conversation ?",
    settings: "Paramètres",
    failed: "Je n’ai pas pu ouvrir cette page."
  },
  hear: {
    yes: "oui|ouais|ouaip|exact|exactement|c’est ça|c’est bon|tout à fait|confirme|je confirme|valide|envoie|envoyer|envoyez|envoie-le|envoie-la|envoie-les|vas-y|allez-y",
    no: "non|nan|pas encore|attends|attendez",
    ok: "ok|okay|d’accord|entendu|ça marche|ça roule|c’est parti|on y va|bien sûr|absolument|accepte|accepter|j’accepte|approuve|approuver|j’approuve|continue|continuer|lance|lancer|go|tu peux|vous pouvez|tu peux y aller|valider|je valide|confirmer|pas de problème",
    refuse: "pas maintenant|plus tard|pas aujourd’hui|pas cette fois|refuse|refuser|je refuse|rejette|rejeter|ne rien faire|ne fais rien|surtout pas|laisser tel quel|laisse tel quel|laisse comme ça|garder tel quel|le garder|la garder|ne pas le faire",
    repeat: "répète|répéter|répétez|redis|redites|relis|relire|encore une fois|pardon|quels sont les choix|quels étaient les choix|c’est quoi les choix|c’est quoi les options",
    skip: "passe|passer|passe celle-ci|saute|sauter|sans réponse|aucune idée|je ne sais pas|je sais pas|sais pas",
    cancel: "annule|annuler|annulez|ferme le formulaire|ferme|laisse tomber|oublie|stop|arrête",
    next: "suivant|suivante|question suivante|la suite|continue",
    back: "retour|reviens|précédent|précédente|question précédente",
    change: "change|changer|changez|corrige|corriger|modifie|modifier|refais",
    all: "tous|toutes|tout",
    allOf: "les #|tous les #|toutes les #|ces #",
    amount: "",
    partly: "presque|quasiment|à moitié|à part|excepté|hormis|hors|à l’exception|autres|reste",
    but: "mais|cependant|par contre",
    also: "aussi|également|en plus|plus",
    own: "ma réponse est|ma réponse c’est|je dirais|aucun|aucune|aucun des deux|aucune des deux|autre chose|une autre réponse|avec mes mots|ni l’un ni l’autre|autre",
    agent: "dis à l’agent|dis-lui|demande à l’agent|demande-lui|pour l’agent",
    asks: "quoi|pourquoi|comment|qui|quand|où|quel|quelle|quels|quelles|est-ce que|est-ce|qu’est-ce|c’est quoi|peux-tu|pouvez-vous|tu peux|combien",
    not: "pas|ne|n|jamais|sans|sauf|ni|plutôt que|au lieu",
    filler: "le|la|les|l|un|une|des|de|du|d|je|j|tu|on|nous|vous|il|elle|ce|c|ça|cela|celui|celle|ceux|celles|là|ci|est|sont|sera|et|ou|à|au|aux|en|pour|avec|sur|dans|moi|mon|ma|mes|veux|voudrais|préfère|prends|prendre|prendrai|vais|choisis|choisir|choisirai|mettre|mets|partir|pars|dirais|dis|serait|option|options|numéro|choix|question|réponse|s’il te plaît|s’il vous plaît|d’accord|ok|okay|euh|heu|ben|bah|bon|alors|donc|voilà|plutôt|oui|merci",
    tick: "coche|coches|cocher|cochez|cocherai|cocherais|sélectionne|sélectionner|sélectionnez|sélectionnerai|case|cases",
    ordinals: "premier/première/premiers/premières/1er/1ère|deuxième/second/seconde|troisième|quatrième|cinquième|sixième|septième|huitième|neuvième|dixième",
    cardinals: "un/une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix",
    last: "dernier|dernière",
    recommended: "recommandé|recommandée|recommandes|recommandez|conseillé|conseillée",
    risky: "push*|pouss*|supprim*|suppression*|effac*|enlève*|enlev*|retire*|retirons|jeter|jette*|jeté|détrui*|écras*|vider|vidons|videz|purge*|publie*|publions|publication*|diffuse*|mettre en ligne|mets en ligne|met en ligne|mise en ligne|poster|postons|postez|je poste|on poste|déploy*|déploi*|envoi*|envoy*|enverr*|renvoyer|renvoyons|expédi*|téléverse*|réinitialis*|payer|payez|payons|paie*|paye|achat*|achet*|achèt*|autoris*|permission*|permets|permettez|commande*|terminal*|mot de passe|mots de passe|secret*|clé api|clé d’api|vide|vides|vidé|vidée|vidés|vidées|vidage|en prod|en production|forçons|forçage|courriel*|partage*|révoqu*|révoc*|fusion*|demande de fusion"
  }
};

// locales/it.json
var it_default = {
  settingsTitle: "Chiamate vocali",
  engine: "Motore vocale",
  engineAuto: "Automatico",
  engineGone: "{engine} (non più installato)",
  consent: "Autorizzazione",
  account: "Account",
  accountForCalls: "Account {provider} per le chiamate",
  accountAutomatic: "Usa {account} · Cambia account al raggiungimento del limite",
  accountNone: "Nessun account disponibile",
  accountMissing: "Account non trovato · Scelta automatica",
  accountOffline: "Al momento non disponibile",
  accountLimited: "Limite raggiunto fino a {when}",
  accountAutoHint: "Il tuo account abituale. Se ha raggiunto il limite, subentra il successivo.",
  accountChosenHint: "Se ha raggiunto il limite, subentra un altro dei tuoi account.",
  accountUntil: "Limite raggiunto fino a: {when}. Nel frattempo subentra un altro dei tuoi account.",
  accountUnavailable: "Al momento non disponibile. Subentra un altro dei tuoi account.",
  accountGone: "{account} non può più essere usato per le chiamate. Ora l’account viene scelto automaticamente.",
  accountSwitched: "{from} al momento non è disponibile. Questa chiamata usa {to}.",
  quotaUntil: "È stato raggiunto il limite d’uso. Potrai richiamare a partire da: {when}.",
  noEngine: "Nessun motore vocale installato.",
  refused: "Non hai consentito {engine} nelle tue chiamate.",
  openSettings: "Impostazioni vocali",
  consentRefused: "{engine} non è consentito nelle tue chiamate",
  consentGranted: "{engine} è consentito nelle tue chiamate",
  consentAgain: "Chiedi di nuovo",
  news: {
    sentence: "{news}.",
    done: "{count, plural, other {il lavoro è finito per}} {jobs}",
    merged: "{count, plural, other {il lavoro è finito e integrato per}} {jobs}",
    blocked: "{count, plural, other {il lavoro è bloccato per}} {jobs}",
    failed: "{count, plural, other {il lavoro non è riuscito per}} {jobs}",
    needsDecision: "{count, plural, other {serve una decisione per}} {jobs}",
    needsPerson: "{count, plural, other {si aspetta te per}} {jobs}",
    others: "{count, plural, one {un’altra attività} other {altre # attività}}",
    untitled: "{count, plural, one {un’attività di questa conversazione} other {# attività di questa conversazione}}",
    again: "A proposito di quello che ti ho già detto:",
    muted: "Va bene, non annuncio più nulla fino alla fine della chiamata."
  },
  didNotCatch: "Non ho capito. Puoi ripetere?",
  noWrittenAnswer: "Ho terminato senza scrivere una risposta.",
  stillLoading: "La conversazione è ancora in caricamento. Riprova tra un momento.",
  notLoaded: "Non è stato possibile caricare la conversazione: non è stato inviato nulla.",
  tooMany: "Ci sono già troppe richieste in attesa. Riprova quando una sarà conclusa.",
  requestFailed: "Non è stato possibile inviare la richiesta.",
  sendUnconfirmed: "Invio non confermato. Controlla la conversazione prima di ripetere la richiesta.",
  answerUnconfirmed: "Richiesta inviata. La risposta potrebbe non essere letta ad alta voce. Controlla la conversazione.",
  notOpened: "Non è stato possibile avviare la chiamata.",
  microphoneLost: "Il microfono è stato scollegato.",
  endedLimit: "La chiamata ha raggiunto la durata massima.",
  endedService: "Il servizio vocale ha interrotto la chiamata.",
  dropped: "La chiamata è stata interrotta.",
  replaced: "La chiamata è stata presa da un’altra finestra o da un altro dispositivo.",
  problem: {
    unavailable: "Il motore vocale non è disponibile.",
    "needs-setup": "Il motore vocale non è ancora configurato.",
    busy: "Un’altra chiamata si sta già avviando.",
    denied: "L’accesso al microfono è stato negato.",
    quota: "È stato raggiunto il limite d’uso del servizio vocale.",
    account: "L’account scelto per le tue chiamate non può essere usato. Scegline un altro nelle impostazioni della voce.",
    network: "Il servizio vocale non è raggiungibile.",
    crashed: "Il motore vocale ha smesso di funzionare.",
    unsupported: "Il motore vocale non funziona con questa versione."
  },
  busy: "Sono nel mezzo di un lavoro. Il tuo messaggio parte appena posso riceverne uno.",
  heldByCard: "Aspetto la tua decisione sullo schermo e leggerò il messaggio subito dopo.",
  form: {
    opens: "Ho una domanda per te.",
    opensMany: "Ho {count} domande per te.",
    position: "Domanda {n} di {count}.",
    choices: "Le scelte sono: {choices}.",
    several: "Puoi sceglierne più di una.",
    recommended: "{choice}, consigliata",
    free: "Rispondi con parole tue.",
    dictate: "Dimmi pure, ti ascolto.",
    skipped: "Domanda saltata.",
    skippedAnswer: "(Domanda saltata, nessuna risposta)",
    recapOne: "La tua risposta: {answer}. La invio?",
    recapMany: "Le tue risposte: {answers}. Le invio?",
    given: "Risposte che avevo già dato, non confermate: {answers}",
    whichChange: "Quale domanda vuoi cambiare?",
    sent: "Inviato.",
    sendFailed: "Le tue risposte non sono partite. Di’ sì per riprovare.",
    cancelled: "Ho chiuso il modulo senza risposta.",
    gone: "Quel modulo è già chiuso.",
    onScreen: "Ho bisogno della tua decisione sullo schermo. Non si può dare a voce."
  },
  page: {
    ask: "Andiamo alla pagina {page}?",
    askConversation: "Apriamo quella conversazione?",
    settings: "Impostazioni",
    failed: "Non sono riuscito ad aprire la pagina."
  },
  hear: {
    yes: "sì|certo|esatto|esattamente|giusto|corretto|va bene così|confermo|conferma|invia|inviala|inviale|manda|procedi|vai",
    no: "no|non ancora|aspetta",
    ok: "ok|okay|d’accordo|va bene|va benissimo|certamente|assolutamente|naturalmente|continua|continuare|avvia|avviare|accetta|accettare|accetto|approva|approvare|approvo|confermare|procedere|puoi|puoi farlo",
    refuse: "non ora|non adesso|più tardi|dopo|non oggi|non questa volta|rifiuta|rifiutare|rifiuto|nega|negare|non fare niente|non fare nulla|non farlo|lascia così|lasciare così|tenerlo|aspettare",
    repeat: "ripeti|ripetere|di nuovo|ancora una volta|scusa|come|quali sono le scelte|quali sono le opzioni|quali erano le opzioni",
    skip: "salta|saltare|saltala|passo|nessuna risposta|nessuna idea|non lo so|non so",
    cancel: "annulla|annullare|chiudi il modulo|chiudi|lascia stare|lascia perdere|stop|basta",
    next: "avanti|prossima|prossima domanda|continua",
    back: "indietro|torna indietro|precedente|domanda precedente",
    change: "cambia|cambiare|correggi|correggere|modifica|modificare",
    all: "tutte|tutti|tutto",
    allOf: "2=entrambe|2=entrambi|le #|i #|tutte #|tutti #|tutte e #|tutti e #|tutte le #|tutti i #",
    amount: "",
    partly: "quasi|a parte|meno|escluso|esclusa|ad eccezione|niente|altri|altre|resto",
    but: "ma|però|tuttavia",
    also: "anche|inoltre|più",
    own: "la mia risposta è|io direi|direi|nessuna di queste|nessuno di questi|nessuna|nessuno|qualcos’altro|un’altra risposta|con parole mie|altro",
    agent: "di’ all’agente|chiedi all’agente|per l’agente",
    asks: "cosa|che cosa|perché|come|chi|quando|dove|quale|quali|quanto|puoi|potresti|c’è|ci sono",
    not: "non|mai|senza|tranne|eccetto|né|invece di|invece che",
    filler: "il|lo|la|i|gli|le|l|un|uno|una|io|tu|noi|è|sono|sarebbe|e|o|a|al|alla|di|del|della|con|per|in|su|mi|mio|mia|voglio|vorrei|preferisco|scelgo|scegliere|prendo|prendere|andiamo|vado|opzione|opzioni|numero|scelta|domanda|risposta|favore|per favore|ok|okay|eh|ehm|beh|allora|quindi|meglio|quella|quello|questa|questo|che|sì|grazie|direi",
    tick: "spunto|spunta|spuntare|seleziono|seleziona|selezionare|segno|segna|segnare|casella|caselle",
    ordinals: "prima/primo/prime/primi|seconda/secondo|terza/terzo|quarta/quarto|quinta/quinto|sesta/sesto|settima/settimo|ottava/ottavo|nona/nono|decima/decimo",
    cardinals: "uno/una|due|tre|quattro|cinque|sei|sette|otto|nove|dieci",
    last: "ultima|ultimo",
    recommended: "consigliata|consigliato|raccomandata|raccomandato|consigli",
    risky: "push*|cancellare*|cancella|cancelli|cancello|cancelliamo|cancellato|cancellata|cancellati|cancellate|cancellazione*|elimin*|rimuov*|rimoss*|rimoz*|togliere*|togli|tolgo|togliamo|scartare|scarta|scarto|svuot*|distrugg*|distrutt*|sovrascri*|azzer*|reimposta*|pubblic*|distribui*|rilasci*|invia*|invio|invii|mandare*|manda|mandi|mando|mandiamo|mandato|spedire|spedisc*|spedit*|caricare*|acquist*|comprare|compra|compro|pagare|paga|pago|pagamento*|permess*|permettere|permetti|autorizz*|comando|comandi|terminale|password|segret*|chiave api|pulire|pulisc*|pulito|pulita|puliamo|produzione|forzare*|forza|forzo|forzi|forziamo|forzat*|condivid*|condivis*|fondere|fondiamo|unire|unisco|unisci|unisce|unisca|uniamo"
  }
};

// locales/ja.json
var ja_default = {
  settingsTitle: "音声通話",
  engine: "音声エンジン",
  engineAuto: "自動",
  consent: "許可",
  account: "アカウント",
  accountForCalls: "通話用の {provider} アカウント",
  accountAutomatic: "{account} を使用 · 上限に達すると別のアカウントに切り替えます",
  accountNone: "利用可能なアカウントがありません",
  accountMissing: "アカウントが見つからないため自動選択",
  accountOffline: "現在利用できません",
  accountLimited: "{when} まで上限に達しています",
  accountAutoHint: "いつものアカウントを使います。上限に達している場合は、次のアカウントに切り替わります。",
  accountChosenHint: "上限に達している場合は、ご自身の別のアカウントに切り替わります。",
  accountUntil: "{when} まで上限に達しています。それまでは別のアカウントに切り替わります。",
  accountUnavailable: "現在利用できません。ご自身の別のアカウントに切り替わります。",
  accountGone: "{account} は通話に使えなくなりました。アカウントは自動で選択されます。",
  accountSwitched: "{from} は現在利用できません。この通話では {to} を使います。",
  quotaUntil: "利用上限に達しました。{when} 以降にもう一度通話できます。",
  engineGone: "{engine}(インストールされていません)",
  noEngine: "音声エンジンがインストールされていません。",
  refused: "{engine} の通話での使用は許可されていません。",
  openSettings: "音声の設定",
  consentRefused: "{engine} は通話で許可されていません",
  consentGranted: "{engine} は通話で許可されています",
  consentAgain: "もう一度確認する",
  news: {
    sentence: "{news}。",
    done: "{jobs}{count, plural, other {が完了しました}}",
    merged: "{jobs}{count, plural, other {が完了し、マージされました}}",
    blocked: "{jobs}{count, plural, other {が止まっています}}",
    failed: "{jobs}{count, plural, other {が失敗しました}}",
    needsDecision: "{jobs}{count, plural, other {には判断が必要です}}",
    needsPerson: "{jobs}{count, plural, other {があなたの対応を待っています}}",
    others: "{count, plural, other {ほか#件の作業}}",
    untitled: "{count, plural, other {この会話の作業#件}}",
    again: "すでにお伝えした件についてです。",
    muted: "わかりました。この通話が終わるまで、作業のお知らせはしません。"
  },
  didNotCatch: "聞き取れませんでした。もう一度お願いします。",
  noWrittenAnswer: "文章での回答を書かずに完了しました。",
  stillLoading: "会話を読み込んでいます。少し待ってからもう一度お試しください。",
  notLoaded: "会話を読み込めなかったため、何も送信していません。",
  tooMany: "待機中の依頼が多すぎます。いずれかが終わってからもう一度お試しください。",
  requestFailed: "依頼を送信できませんでした。",
  sendUnconfirmed: "送信を確認できません。依頼を繰り返す前に会話を確認してください。",
  answerUnconfirmed: "依頼を送信しました。回答が読み上げられない場合があります。会話を確認してください。",
  notOpened: "通話を開始できませんでした。",
  microphoneLost: "マイクが切断されました。",
  endedLimit: "通話が最大時間に達しました。",
  endedService: "音声サービスによって通話が中断されました。",
  dropped: "通話が中断されました。",
  replaced: "別のウィンドウまたはデバイスが通話を引き継ぎました。",
  problem: {
    unavailable: "音声エンジンを利用できません。",
    "needs-setup": "音声エンジンがまだ設定されていません。",
    busy: "別の通話を開始しているところです。",
    denied: "マイクへのアクセスが拒否されました。",
    quota: "音声サービスの利用上限に達しました。",
    account: "通話用に選んだアカウントは使えません。音声の設定で別のアカウントを選んでください。",
    network: "音声サービスに接続できません。",
    crashed: "音声エンジンが停止しました。",
    unsupported: "音声エンジンはこのバージョンでは動作しません。"
  },
  busy: "今は作業中です。受け取れるようになりしだい、メッセージを受け取ります。",
  heldByCard: "画面でのご判断を待っています。メッセージはそのあとで読みます。",
  form: {
    opens: "質問があります。",
    opensMany: "質問が{count}件あります。",
    position: "{count}件中{n}件目の質問です。",
    choices: "選択肢は次のとおりです。{choices}。",
    several: "複数選べます。",
    recommended: "{choice}、おすすめ",
    free: "自由にお答えください。",
    dictate: "どうぞ、お話しください。",
    skipped: "スキップしました。",
    skippedAnswer: "（スキップ、回答なし）",
    recapOne: "回答は「{answer}」です。送信しますか？",
    recapMany: "回答は次のとおりです。{answers}。送信しますか？",
    given: "すでに答えていた内容（未確認）：{answers}",
    whichChange: "どの質問を変更しますか？",
    sent: "送信しました。",
    sendFailed: "回答を送信できませんでした。もう一度試すなら「はい」と言ってください。",
    cancelled: "回答せずにフォームを閉じました。",
    gone: "そのフォームはすでに閉じられています。",
    onScreen: "画面でのご判断が必要です。音声では決定できません。"
  },
  page: {
    ask: "「{page}」のページを開きますか？",
    askConversation: "その会話を開きますか？",
    settings: "設定",
    failed: "ページを開けませんでした。"
  },
  hear: {
    yes: "はい|ええ|うん|そうです|その通り|正しい|送信して|送信|送って|確認",
    no: "いいえ|いや|違います|違う|まだ|待って",
    ok: "ok|okay|オーケー|オッケー|いいよ|いいですよ|いいです|了解|了解です|承知しました|わかりました|分かりました|わかった|承認|承認する|同意|同意する|続ける|続行|続けて|実行|実行する|開始|進めて|もちろん|どうぞ",
    refuse: "しない|しません|やらない|今はしない|今はやめる|後で|あとで|後にする|また今度|拒否|拒否する|却下|却下する|何もしない|そのまま|そのままにする|待つ",
    repeat: "もう一度|もう一回|繰り返して|繰り返し|選択肢は何|選択肢を教えて",
    skip: "スキップ|飛ばして|とばして|回答なし|わかりません|分かりません|わからない|分からない",
    cancel: "キャンセル|取り消し|取り消して|フォームを閉じて|閉じて|やめて|やめる|中止",
    next: "次|次へ|次の質問|続けて",
    back: "戻って|戻る|前の質問",
    change: "変更|変えて|変える|直して|修正",
    all: "全部|すべて|全て",
    allOf: "2=両方|2=どちらも|#つとも|#個とも|#つ全部|#個全部|#つすべて|#つ全て|全部で#つ|全部#つ",
    amount: "#つ|#個",
    partly: "ほとんど|ほぼ|除いて|除く|抜き|ない|ません|他|残り|ですか|ますか|ましたか",
    but: "でも|けど|けれど|しかし|ただ",
    also: "それから|さらに|加えて",
    own: "私の答えは|どれでもない|どれでもありません|どちらでもない|他の答え|ほかの答え|別の答え|自分の言葉で",
    agent: "エージェントに伝えて|エージェントに聞いて",
    asks: "何|なぜ|どうして|どうやって|誰|いつ|どこ|どれ|どの",
    not: "ではない|じゃない|ではなく|じゃなく|以外|なし",
    filler: "お願いします|お願い|です|でお願い|にします|にして|します|して|ください|それ|これ|あれ|私|えっと|ええと|あの|じゃあ|では|選択肢|選ぶ|選びます|選んで|番号|質問|答え|回答|目|番|つ|の|は|が|を|に|で|と|も|や|方|ほう|オプション|ありがとう|ok",
    tick: "チェックします|チェックして|チェックする|チェックを入れます|チェックを入れて|チェック|選択します|選択して|選択する|選択",
    ordinals: "一番目/一つ目/ひとつ目/1番目/1つ目/最初|二番目/二つ目/ふたつ目/2番目/2つ目|三番目/三つ目/みっつ目/3番目/3つ目|四番目/四つ目/4番目/4つ目|五番目/五つ目/5番目/5つ目|六番目/六つ目/6番目/6つ目|七番目/七つ目/7番目/7つ目|八番目/八つ目/8番目/8つ目|九番目/九つ目/9番目/9つ目|十番目/10番目",
    cardinals: "一番/一|二番/二|三番/三|四番/四|五番/五|六番/六|七番/七|八番/八|九番/九|十番/十",
    last: "最後",
    recommended: "おすすめ|お勧め|推奨",
    risky: "プッシュ|push*|削除|消去|消して|消す|消し|抹消|除去|取り除|破棄|捨て|上書き|初期化|リセット|公開|公表|リリース|配信|デプロイ|送信|送付|送って|送り|送る|投稿|アップロード|購入|買って|買い|買う|支払|権限|許可|コマンド|ターミナル|パスワード|シークレット|秘密|api キー|空にし|空にす|空に|クリア|本番|強制|force*|メール|共有|取り消|取消|失効|無効化|プルリク|マージ"
  }
};

// locales/ko.json
var ko_default = {
  settingsTitle: "음성 통화",
  engine: "음성 엔진",
  engineAuto: "자동",
  consent: "권한",
  account: "계정",
  accountForCalls: "통화용 {provider} 계정",
  accountAutomatic: "{account} 사용 · 한도에 도달하면 다른 계정으로 전환",
  accountNone: "사용 가능한 계정 없음",
  accountMissing: "계정을 찾을 수 없어 자동 선택",
  accountOffline: "일시적으로 사용 불가",
  accountLimited: "{when}까지 한도 도달",
  accountAutoHint: "평소 사용하는 계정입니다. 한도에 도달하면 다음 계정으로 전환됩니다.",
  accountChosenHint: "한도에 도달하면 내 다른 계정으로 전환됩니다.",
  accountUntil: "{when}까지 한도에 도달한 상태입니다. 그때까지 내 다른 계정으로 전환됩니다.",
  accountUnavailable: "지금은 사용할 수 없습니다. 내 다른 계정으로 전환됩니다.",
  accountGone: "{account} 계정은 더 이상 통화에 사용할 수 없습니다. 이제 계정이 자동으로 선택됩니다.",
  accountSwitched: "{from} 계정은 지금 사용할 수 없습니다. 이 통화는 {to} 계정을 사용합니다.",
  quotaUntil: "사용 한도에 도달했습니다. {when}부터 다시 통화할 수 있습니다.",
  engineGone: "{engine}(더 이상 설치되어 있지 않음)",
  noEngine: "설치된 음성 엔진이 없습니다.",
  refused: "통화에서 {engine} 사용을 허용하지 않았습니다.",
  openSettings: "음성 설정",
  consentRefused: "{engine}이(가) 통화에서 허용되지 않음",
  consentGranted: "{engine}이(가) 통화에서 허용됨",
  consentAgain: "다시 묻기",
  news: {
    sentence: "{news}.",
    done: "{jobs} {count, plural, other {작업이 끝났습니다}}",
    merged: "{jobs} {count, plural, other {작업이 끝나고 병합되었습니다}}",
    blocked: "{jobs} {count, plural, other {작업이 막혀 있습니다}}",
    failed: "{jobs} {count, plural, other {작업이 실패했습니다}}",
    needsDecision: "{jobs} {count, plural, other {작업에 결정이 필요합니다}}",
    needsPerson: "{jobs} {count, plural, other {작업이 사용자의 확인을 기다리고 있습니다}}",
    others: "{count, plural, other {그 외 #건의}}",
    untitled: "{count, plural, other {이 대화에서 시작한 #건의}}",
    again: "이미 말씀드린 내용에 대해 덧붙이면:",
    muted: "알겠습니다. 통화가 끝날 때까지 작업 소식을 알리지 않겠습니다."
  },
  didNotCatch: "잘 듣지 못했습니다. 다시 말씀해 주시겠어요?",
  noWrittenAnswer: "글로 된 답변 없이 작업을 마쳤습니다.",
  stillLoading: "대화를 아직 불러오는 중입니다. 잠시 후 다시 시도하세요.",
  notLoaded: "대화를 불러오지 못해 아무것도 보내지 않았습니다.",
  tooMany: "이미 대기 중인 요청이 너무 많습니다. 하나가 끝나면 다시 시도하세요.",
  requestFailed: "요청을 보내지 못했습니다.",
  sendUnconfirmed: "전송 여부를 확인할 수 없습니다. 요청을 반복하기 전에 대화를 확인하세요.",
  answerUnconfirmed: "요청을 보냈습니다. 답변이 음성으로 재생되지 않을 수 있으니 대화를 확인하세요.",
  notOpened: "통화를 시작하지 못했습니다.",
  microphoneLost: "마이크 연결이 끊어졌습니다.",
  endedLimit: "통화가 최대 시간에 도달했습니다.",
  endedService: "음성 서비스가 통화를 중단했습니다.",
  dropped: "통화가 중단되었습니다.",
  replaced: "다른 창이나 기기가 통화를 이어받았습니다.",
  problem: {
    unavailable: "음성 엔진을 사용할 수 없습니다.",
    "needs-setup": "음성 엔진이 아직 설정되지 않았습니다.",
    busy: "다른 통화가 이미 시작되고 있습니다.",
    denied: "마이크 접근이 거부되었습니다.",
    quota: "음성 서비스의 사용 한도에 도달했습니다.",
    account: "통화용으로 선택한 계정을 사용할 수 없습니다. 음성 설정에서 다른 계정을 선택하세요.",
    network: "음성 서비스에 연결할 수 없습니다.",
    crashed: "음성 엔진이 작동을 멈췄습니다.",
    unsupported: "음성 엔진이 이 버전에서 작동하지 않습니다."
  },
  busy: "지금 작업 중입니다. 메시지를 받을 수 있게 되는 대로 받겠습니다.",
  heldByCard: "화면에서 결정을 내려 주시기를 기다리고 있습니다. 메시지는 그다음에 읽겠습니다.",
  form: {
    opens: "질문이 있습니다.",
    opensMany: "질문이 {count}개 있습니다.",
    position: "{count}개 중 {n}번째 질문입니다.",
    choices: "선택지는 다음과 같습니다. {choices}.",
    several: "여러 개를 고를 수 있습니다.",
    recommended: "{choice}, 추천",
    free: "편하게 말씀해 주세요.",
    dictate: "네, 말씀하세요.",
    skipped: "건너뛰었습니다.",
    skippedAnswer: "(건너뜀, 답변 없음)",
    recapOne: "답변은 {answer}입니다. 보낼까요?",
    recapMany: "답변은 다음과 같습니다. {answers}. 보낼까요?",
    given: "이미 말했지만 확인하지 않은 답변: {answers}",
    whichChange: "어느 질문을 바꿀까요?",
    sent: "보냈습니다.",
    sendFailed: "답변을 보내지 못했습니다. 다시 시도하려면 “네”라고 말씀해 주세요.",
    cancelled: "답변 없이 양식을 닫았습니다.",
    gone: "그 양식은 이미 닫혔습니다.",
    onScreen: "화면에서 결정해 주셔야 합니다. 음성으로는 결정할 수 없습니다."
  },
  page: {
    ask: "{page} 페이지로 갈까요?",
    askConversation: "그 대화를 열까요?",
    settings: "설정",
    failed: "페이지를 열지 못했습니다."
  },
  hear: {
    yes: "네|예|응|맞아요|맞습니다|그래요|보내|보내 줘|보내세요|보내주세요|전송|확인",
    no: "아니요|아니오|아니|아직|잠깐",
    ok: "ok|okay|오케이|좋아요|좋습니다|좋아|알겠어요|알겠습니다|알았어|그렇게 해|그렇게 하세요|괜찮아요|승인|동의|동의해요|수락|계속|진행|진행해|진행해 주세요|시작|실행|물론|물론이죠",
    refuse: "하지 마|하지 마세요|안 해|안 함|하지 않음|나중에|지금은 아니|지금 말고|오늘은 말고|거부|거절|반려|그대로|그대로 두기|그대로 둬|기다려|기다리기",
    repeat: "다시|다시 말해|다시 한번|한번 더|반복|선택지가 뭐|뭐라고",
    skip: "건너뛰기|건너뛰어|건너뛸게요|넘어가|답변 없음|모르겠어요|모르겠습니다|몰라",
    cancel: "취소|양식 닫아|닫아|닫기|그만|됐어요|중지",
    next: "다음|다음 질문|계속",
    back: "뒤로|돌아가|이전|이전 질문",
    change: "바꿔|바꿀래|변경|수정|고쳐",
    all: "전부|모두|다요",
    allOf: "2=둘 다|2=두 개 다|2=두 개 모두|2=두 개 전부|3=셋 다|3=세 개 다|3=세 개 모두|3=세 개 전부|4=넷 다|4=네 개 다|4=네 개 모두|4=네 개 전부|5=다섯 다|5=다섯 개 다|5=다섯 개 모두|5=다섯 개 전부|#개 다|#개 모두|#개 전부",
    amount: "#개|2=두 개|3=세 개|4=네 개|5=다섯 개",
    partly: "거의|아직|안|못|않|없|외에|나머지|나요|까요",
    but: "하지만|그런데|근데|지만",
    also: "그리고 또|추가로|또한",
    own: "제 답은|내 답은|그중에 없어|둘 다 아니|다른 답|다른 거|제 말로",
    agent: "에이전트에게 전해|에이전트에게 물어",
    asks: "뭐|무엇|왜|어떻게|누가|언제|어디|어느|어떤",
    not: "말고|아닌|빼고|제외|없이",
    filler: "주세요|해주세요|해 줘|할게요|할게|으로|로|요|이요|입니다|이에요|예요|그거|그것|이거|저는|제가|나는|음|어|그럼|선택지|선택|고를게요|번호|질문|답변|답|거|것|은|는|이|가|을|를|의|와|과|하고|랑|옵션|감사합니다|ok",
    tick: "체크합니다|체크할게요|체크해|체크|표시할게요|표시|선택합니다|선택해",
    ordinals: "첫 번째/첫째/1번째/1번|두 번째/둘째/2번째/2번|세 번째/셋째/3번째/3번|네 번째/넷째/4번째/4번|다섯 번째/5번째/5번|여섯 번째/6번째/6번|일곱 번째/7번째/7번|여덟 번째/8번째/8번|아홉 번째/9번째/9번|열 번째/10번째/10번",
    cardinals: "일번/하나|이번/둘|삼번/셋|사번/넷|오번/다섯|육번/여섯|칠번/일곱|팔번/여덟|구번/아홉|십번/열",
    last: "마지막",
    recommended: "추천|권장",
    risky: "푸시|push*|삭제|지우|지울|지워|지웁|제거|없애|없앨|폐기|버리|버릴|덮어쓰|덮어쓸|초기화|게시|발행|공개|출시|릴리스|배포|전송|발송|보내|보낼|보냅|업로드|올리|올릴|올려|구매|결제|권한|허용|허락|명령|터미널|비밀번호|암호|비밀|api 키|비우|비울|비워|비웁|비운|클리어|프로덕션|운영 서버|운영 환경|강제|메일|공유|철회|회수|풀 리퀘스트|병합|합치|합칠|합쳐|머지할|머지해|머지하"
  }
};

// locales/nl.json
var nl_default = {
  settingsTitle: "Spraakoproepen",
  engine: "Spraakengine",
  engineAuto: "Automatisch",
  consent: "Toestemming",
  account: "Account",
  accountForCalls: "{provider}-account voor oproepen",
  accountAutomatic: "Gebruikt {account} · Wisselt van account bij de limiet",
  accountNone: "Geen account beschikbaar",
  accountMissing: "Account niet gevonden · Automatische keuze",
  accountOffline: "Tijdelijk niet beschikbaar",
  accountLimited: "Limiet bereikt tot {when}",
  accountAutoHint: "Je gebruikelijke account. Als de limiet daarvan is bereikt, neemt het volgende het over.",
  accountChosenHint: "Als de limiet daarvan is bereikt, neemt een ander account van jou het over.",
  accountUntil: "Limiet bereikt tot {when}. Tot dan neemt een ander account van jou het over.",
  accountUnavailable: "Nu niet beschikbaar. Een ander account van jou neemt het over.",
  accountGone: "{account} kan niet meer voor oproepen worden gebruikt. Het account wordt nu automatisch gekozen.",
  accountSwitched: "{from} is nu niet beschikbaar. Deze oproep gebruikt {to}.",
  quotaUntil: "De gebruikslimiet is bereikt. Je kunt weer bellen vanaf {when}.",
  engineGone: "{engine} (niet meer geïnstalleerd)",
  noEngine: "Er is geen spraakengine geïnstalleerd.",
  refused: "Je hebt {engine} niet toegestaan in je oproepen.",
  openSettings: "Steminstellingen",
  consentRefused: "{engine} is niet toegestaan in je oproepen",
  consentGranted: "{engine} is toegestaan in je oproepen",
  consentAgain: "Opnieuw vragen",
  news: {
    sentence: "{news}.",
    done: "{jobs} {count, plural, one {is} other {zijn}} klaar",
    merged: "{jobs} {count, plural, one {is} other {zijn}} klaar en samengevoegd",
    blocked: "{jobs} {count, plural, one {is} other {zijn}} geblokkeerd",
    failed: "{jobs} {count, plural, one {is} other {zijn}} mislukt",
    needsDecision: "voor {jobs} {count, plural, other {is een beslissing nodig}}",
    needsPerson: "{jobs} {count, plural, one {wacht} other {wachten}} op jou",
    others: "{count, plural, one {nog een taak} other {nog # taken}}",
    untitled: "{count, plural, one {een taak uit dit gesprek} other {# taken uit dit gesprek}}",
    again: "Over wat ik je al vertelde:",
    muted: "Goed, ik meld geen taken meer tot het einde van het gesprek."
  },
  didNotCatch: "Dat heb ik niet verstaan. Kun je het herhalen?",
  noWrittenAnswer: "Ik ben klaar, maar heb geen antwoord geschreven.",
  stillLoading: "Het gesprek wordt nog geladen. Probeer het zo opnieuw.",
  notLoaded: "Het gesprek kon niet worden geladen, er is niets verzonden.",
  tooMany: "Er wachten al te veel verzoeken. Probeer het opnieuw als er een klaar is.",
  requestFailed: "Het verzoek kon niet worden verzonden.",
  sendUnconfirmed: "Verzending niet bevestigd. Controleer het gesprek voordat je je verzoek herhaalt.",
  answerUnconfirmed: "Verzoek verzonden. Het antwoord wordt mogelijk niet voorgelezen. Kijk in het gesprek.",
  notOpened: "De oproep kon niet starten.",
  microphoneLost: "De microfoon is losgekoppeld.",
  endedLimit: "De oproep heeft de maximale duur bereikt.",
  endedService: "De spraakdienst heeft de oproep onderbroken.",
  dropped: "De oproep is onderbroken.",
  replaced: "De oproep is overgenomen door een ander venster of apparaat.",
  problem: {
    unavailable: "De spraakengine is niet beschikbaar.",
    "needs-setup": "De spraakengine is nog niet ingesteld.",
    busy: "Er wordt al een andere oproep gestart.",
    denied: "Toegang tot de microfoon is geweigerd.",
    quota: "De gebruikslimiet van de spraakdienst is bereikt.",
    account: "Het account dat je voor je oproepen hebt gekozen, kan niet worden gebruikt. Kies een ander in de spraakinstellingen.",
    network: "De spraakdienst is niet bereikbaar.",
    crashed: "De spraakengine werkt niet meer.",
    unsupported: "De spraakengine werkt niet met deze versie."
  },
  busy: "Ik ben ergens mee bezig. Je bericht gaat door zodra ik er een kan aannemen.",
  heldByCard: "Ik wacht op je beslissing op het scherm en lees je bericht daarna.",
  form: {
    opens: "Ik heb een vraag voor je.",
    opensMany: "Ik heb {count} vragen voor je.",
    position: "Vraag {n} van {count}.",
    choices: "De keuzes zijn: {choices}.",
    several: "Je kunt er meer dan één kiezen.",
    recommended: "{choice}, aanbevolen",
    free: "Antwoord in je eigen woorden.",
    dictate: "Ga je gang, ik luister.",
    skipped: "Overgeslagen.",
    skippedAnswer: "(Overgeslagen, geen antwoord)",
    recapOne: "Je antwoord: {answer}. Zal ik het versturen?",
    recapMany: "Je antwoorden: {answers}. Zal ik ze versturen?",
    given: "Antwoorden die ik al had gegeven, niet bevestigd: {answers}",
    whichChange: "Welke vraag wil je wijzigen?",
    sent: "Verstuurd.",
    sendFailed: "Je antwoorden zijn niet verstuurd. Zeg ja om het opnieuw te proberen.",
    cancelled: "Ik heb het formulier zonder antwoord gesloten.",
    gone: "Dat formulier is al gesloten.",
    onScreen: "Ik heb je beslissing op het scherm nodig. Dat kan niet met je stem."
  },
  page: {
    ask: "Zullen we naar de pagina {page} gaan?",
    askConversation: "Zullen we dat gesprek openen?",
    settings: "Instellingen",
    failed: "Ik kon die pagina niet openen."
  },
  hear: {
    yes: "ja|jawel|jazeker|klopt|precies|juist|correct|bevestig|verstuur|versturen|stuur|stuur maar|ga je gang|doe maar",
    no: "nee|neen|nog niet|wacht",
    ok: "ok|okay|oké|akkoord|in orde|goed|prima|is goed|natuurlijk|zeker|uiteraard|ga door|doorgaan|starten|start|accepteren|accepteer|goedkeuren|keur goed|bevestigen|je mag|je kunt",
    refuse: "niet nu|nu niet|later|straks|vandaag niet|deze keer niet|weigeren|weiger|afwijzen|niets doen|doe niets|niet doen|laat zo|zo laten|behouden|wachten",
    repeat: "herhaal|herhalen|nog een keer|nog eens|opnieuw|wat zeg je|wat zijn de keuzes|wat waren de keuzes|welke opties zijn er",
    skip: "sla over|overslaan|geen antwoord|geen idee|weet ik niet|ik weet het niet|pas",
    cancel: "annuleer|annuleren|sluit het formulier|sluit|sluiten|laat maar|vergeet het|stop",
    next: "volgende|volgende vraag|verder|ga verder",
    back: "terug|ga terug|vorige|vorige vraag",
    change: "wijzig|wijzigen|verander|veranderen|corrigeer|aanpassen",
    all: "alle|allemaal|alles",
    allOf: "2=allebei|2=beide|alle #|alle de #|de # allemaal",
    amount: "de #|die #|deze #",
    partly: "bijna|half|na|op een na|afgezien van|uitgezonderd|met uitzondering|niets|andere|rest",
    but: "maar|echter",
    also: "ook|daarnaast|bovendien|plus",
    own: "mijn antwoord is|ik zou zeggen|geen van die|geen van deze|geen van beide|geen van allen|iets anders|een ander antwoord|in mijn eigen woorden",
    agent: "zeg tegen de agent|vraag de agent|voor de agent",
    asks: "wat|waarom|hoe|wie|wanneer|waar|welke|welk|kun je|kan je|zou je|is er|zijn er",
    not: "niet|geen|nooit|zonder|behalve|in plaats van",
    filler: "de|het|een|ik|wij|we|jij|je|dat|die|dit|deze|is|zijn|en|of|met|voor|mij|me|mijn|van|op|in|aan|te|wil|zou|graag|liever|neem|nemen|kies|kiezen|ga|gaan|doe|optie|opties|nummer|keuze|vraag|antwoord|alsjeblieft|alstublieft|graag|oké|ok|okay|eh|uh|ehm|nou|dan|dus|maar|misschien|ja|bedankt|dank je",
    tick: "vink|vinken|aanvinken|kruis|aankruisen|selecteer|selecteren|markeer|markeren|vakje|vakjes|ze",
    ordinals: "eerste|tweede|derde|vierde|vijfde|zesde|zevende|achtste|negende|tiende",
    cardinals: "een/één|twee|drie|vier|vijf|zes|zeven|acht|negen|tien",
    last: "laatste",
    recommended: "aanbevolen|aangeraden|aanrader|aanbeveling",
    risky: "push*|gepush*|verwijder*|wis|wissen|gewist|weggooi*|weg te gooien|weggegooi*|vernietig*|overschrijv*|overschreven|publice*|gepubliceer*|deploy*|gedeploy*|uitrol*|uit te rollen|uitgerold|stuur*|sturen|gestuurd|verstuur*|verstur*|opstur*|verzend*|verzonden|posten|gepost|upload*|geüpload*|kopen|koop|betaal*|betalen|toestemming*|toestaan|toe te staan|toegestaan|commando*|opdrachtregel*|terminal*|wachtwoord*|geheim*|api-sleutel*|leeg|leegt|leegmaak*|leegmaken|leeggemaakt|leeghalen|legen|productie|live zetten|live gaan|live gaat|live gezet|forceer*|forceren|geforceerd|gemaild|delen|deelt|gedeeld|deel ik|ik deel|intrek*|in te trekken|ingetrokken|herroep*|samenvoeg*|samen te voegen|samengevoeg*|gemerged"
  }
};

// locales/pl.json
var pl_default = {
  settingsTitle: "Rozmowy głosowe",
  engine: "Silnik głosowy",
  engineAuto: "Automatycznie",
  consent: "Zgoda",
  account: "Konto",
  accountForCalls: "Konto {provider} do rozmów",
  accountAutomatic: "Używa konta {account} · Zmienia konto po osiągnięciu limitu",
  accountNone: "Brak dostępnych kont",
  accountMissing: "Brak konta · Wybór automatyczny",
  accountOffline: "Tymczasowo niedostępne",
  accountLimited: "Limit osiągnięty do {when}",
  accountAutoHint: "Twoje zwykłe konto. Jeśli osiągnęło limit, używane jest następne.",
  accountChosenHint: "Jeśli osiągnęło limit, używane jest inne z Twoich kont.",
  accountUntil: "Limit osiągnięty do: {when}. Do tego czasu używane jest inne z Twoich kont.",
  accountUnavailable: "Chwilowo niedostępne. Używane jest inne z Twoich kont.",
  accountGone: "Konta {account} nie można już używać do rozmów. Konto jest teraz wybierane automatycznie.",
  accountSwitched: "Konto {from} jest chwilowo niedostępne. Ta rozmowa korzysta z konta {to}.",
  quotaUntil: "Osiągnięto limit użycia. Możesz zadzwonić ponownie od: {when}.",
  engineGone: "{engine} (już niezainstalowany)",
  noEngine: "Nie zainstalowano żadnego silnika głosowego.",
  refused: "Nie zezwolono na {engine} w rozmowach.",
  openSettings: "Ustawienia głosu",
  consentRefused: "{engine} nie ma zgody na udział w rozmowach",
  consentGranted: "{engine} ma zgodę na udział w rozmowach",
  consentAgain: "Zapytaj ponownie",
  news: {
    sentence: "{news}.",
    done: "{count, plural, other {zakończono:}} {jobs}",
    merged: "{count, plural, other {zakończono i scalono:}} {jobs}",
    blocked: "{count, plural, other {zablokowane:}} {jobs}",
    failed: "{count, plural, other {nie powiodło się:}} {jobs}",
    needsDecision: "{count, plural, other {potrzebna decyzja:}} {jobs}",
    needsPerson: "{count, plural, other {czeka na ciebie:}} {jobs}",
    others: "{count, plural, one {jeszcze jedno zadanie} few {jeszcze # zadania} many {jeszcze # zadań} other {jeszcze # zadania}}",
    untitled: "{count, plural, one {zadanie z tej rozmowy} few {# zadania z tej rozmowy} many {# zadań z tej rozmowy} other {# zadania z tej rozmowy}}",
    again: "W sprawie, o której była już mowa:",
    muted: "Dobrze, do końca rozmowy nie będzie więcej wiadomości o zadaniach."
  },
  didNotCatch: "Nie zrozumiałem. Czy możesz powtórzyć?",
  noWrittenAnswer: "Praca skończona, ale bez pisemnej odpowiedzi.",
  stillLoading: "Rozmowa wciąż się wczytuje. Spróbuj ponownie za chwilę.",
  notLoaded: "Nie udało się wczytać rozmowy, więc nic nie wysłano.",
  tooMany: "Zbyt wiele próśb już czeka. Spróbuj ponownie, gdy któraś się zakończy.",
  requestFailed: "Nie udało się wysłać prośby.",
  sendUnconfirmed: "Brak potwierdzenia wysłania. Sprawdź rozmowę, zanim powtórzysz prośbę.",
  answerUnconfirmed: "Prośba wysłana. Odpowiedź może nie zostać odczytana na głos. Sprawdź rozmowę.",
  notOpened: "Nie udało się rozpocząć rozmowy.",
  microphoneLost: "Mikrofon został odłączony.",
  endedLimit: "Rozmowa osiągnęła maksymalną długość.",
  endedService: "Usługa głosowa przerwała rozmowę.",
  dropped: "Rozmowa została przerwana.",
  replaced: "Rozmowę przejęło inne okno lub urządzenie.",
  problem: {
    unavailable: "Silnik głosowy jest niedostępny.",
    "needs-setup": "Silnik głosowy nie jest jeszcze skonfigurowany.",
    busy: "Inna rozmowa już się rozpoczyna.",
    denied: "Odmówiono dostępu do mikrofonu.",
    quota: "Osiągnięto limit użycia usługi głosowej.",
    account: "Nie można użyć konta wybranego do Twoich rozmów. Wybierz inne w ustawieniach głosu.",
    network: "Nie można połączyć się z usługą głosową.",
    crashed: "Silnik głosowy przestał działać.",
    unsupported: "Silnik głosowy nie działa z tą wersją."
  },
  busy: "Jestem w trakcie pracy. Twoja wiadomość zostanie przekazana, gdy tylko będę móc ją przyjąć.",
  heldByCard: "Czekam na twoją decyzję na ekranie i przeczytam wiadomość zaraz potem.",
  form: {
    opens: "Mam do ciebie pytanie.",
    opensMany: "Mam do ciebie pytania, razem {count}.",
    position: "Pytanie {n} z {count}.",
    choices: "Do wyboru: {choices}.",
    several: "Możesz wybrać więcej niż jedną odpowiedź.",
    recommended: "{choice}, zalecane",
    free: "Odpowiedz własnymi słowami.",
    dictate: "Proszę mówić, słucham.",
    skipped: "Pominięto.",
    skippedAnswer: "(Pominięto, brak odpowiedzi)",
    recapOne: "Twoja odpowiedź: {answer}. Wysłać?",
    recapMany: "Twoje odpowiedzi: {answers}. Wysłać?",
    given: "Odpowiedzi, których już udzielono, bez potwierdzenia: {answers}",
    whichChange: "Które pytanie chcesz zmienić?",
    sent: "Wysłano.",
    sendFailed: "Odpowiedzi nie zostały wysłane. Powiedz tak, aby spróbować ponownie.",
    cancelled: "Formularz został zamknięty bez odpowiedzi.",
    gone: "Ten formularz jest już zamknięty.",
    onScreen: "Potrzebuję twojej decyzji na ekranie. Nie można jej podjąć głosem."
  },
  page: {
    ask: "Przejść do strony {page}?",
    askConversation: "Otworzyć tę rozmowę?",
    settings: "Ustawienia",
    failed: "Nie udało się otworzyć tej strony."
  },
  hear: {
    yes: "tak|jasne|dokładnie|zgadza się|potwierdzam|wyślij|wysyłaj|wysłać|dawaj|zrób to",
    no: "nie|jeszcze nie|czekaj|poczekaj",
    ok: "ok|okej|okay|dobrze|dobra|w porządku|zgoda|zgadzam się|pewnie|oczywiście|śmiało|kontynuuj|kontynuować|zacznij|zaczynaj|start|uruchom|akceptuj|akceptuję|zatwierdź|zatwierdzam|potwierdź|możesz",
    refuse: "nie teraz|później|potem|nie dzisiaj|nie dziś|nie tym razem|odrzuć|odmów|odmawiam|nic nie rób|nie rób tego|nie rób nic|zostaw|zostaw tak|bez zmian|zachowaj|poczekać",
    repeat: "powtórz|powtórzyć|jeszcze raz|słucham|jakie są opcje|jakie były opcje|co jest do wyboru",
    skip: "pomiń|pominąć|przeskocz|bez odpowiedzi|brak odpowiedzi|nie wiem|nie mam pojęcia|pas",
    cancel: "anuluj|anulować|zamknij formularz|zamknij|zapomnij|nieważne|stop",
    next: "dalej|następne|następne pytanie|kolejne",
    back: "wstecz|wróć|cofnij|poprzednie|poprzednie pytanie",
    change: "zmień|zmienić|popraw|poprawić|edytuj",
    all: "wszystkie|wszystko",
    allOf: "2=oba|2=obie|2=obydwa|2=obydwie|wszystkie #|te #|3=cała trójka|3=całą trójkę",
    amount: "",
    partly: "prawie|niemal|poza|z wyjątkiem|za wyjątkiem|nic|inne|reszta|resztę",
    but: "ale|lecz|jednak",
    also: "też|także|również|plus",
    own: "moja odpowiedź to|powiedziałbym|powiedziałabym|żadne z nich|żadna z nich|żaden z nich|żadne|coś innego|inna odpowiedź|własnymi słowami",
    agent: "powiedz agentowi|zapytaj agenta|dla agenta",
    asks: "co|dlaczego|czemu|jak|kto|kiedy|gdzie|który|która|które|jaki|jaka|jakie|czy|czy możesz|ile",
    not: "nie|nigdy|bez|oprócz|ani|zamiast",
    filler: "ja|my|ty|to|ta|ten|te|tą|tę|jest|są|będzie|i|oraz|lub|albo|z|ze|na|w|we|do|dla|mnie|mi|mój|moja|chcę|chciałbym|chciałabym|wolę|wybieram|wybrać|biorę|weź|wezmę|poproszę|proszę|opcja|opcję|opcje|numer|wybór|pytanie|odpowiedź|ok|okej|okay|no|yyy|eee|więc|może|raczej|tak|dziękuję|dzięki",
    tick: "zaznaczam|zaznacz|zaznaczyć|zaznaczę|zaznaczyłbym|zaznaczyłabym|odhaczam|odhacz|pole|pola",
    ordinals: "pierwsza/pierwszą/pierwszy/pierwsze/pierwszej|druga/drugą/drugi/drugie/drugiej|trzecia/trzecią/trzeci/trzecie/trzeciej|czwarta/czwartą/czwarty/czwarte|piąta/piątą/piąty/piąte|szósta/szóstą/szósty/szóste|siódma/siódmą/siódmy/siódme|ósma/ósmą/ósmy/ósme|dziewiąta/dziewiątą/dziewiąty/dziewiąte|dziesiąta/dziesiątą/dziesiąty/dziesiąte",
    cardinals: "jeden/jedna/jedno|dwa/dwie|trzy|cztery|pięć|sześć|siedem|osiem|dziewięć|dziesięć",
    last: "ostatnia|ostatnią|ostatni|ostatnie",
    recommended: "zalecane|zalecana|zalecaną|zalecany|polecane|polecana|polecaną|rekomendowane|rekomendowana",
    risky: "push*|spush*|wypchn*|wypych*|usun*|usuw*|skasuj*|skasow*|kasuj*|kasow*|wyczyść*|wyczyszcz*|odrzuc*|zniszcz*|nadpis*|zresetuj*|zresetow*|opublikuj*|opublikow*|publikuj*|publikow*|publikacj*|wdroż*|wdraż*|wyśl*|wysł*|wysył*|prześl*|przesł*|przesył*|kupić|kup|kupuj*|zapłac*|płac*|płatno*|pozwol*|pozwal*|zezwol*|zezwal*|uprawnie*|upoważn*|poleceni*|poleceń|komend*|terminal*|hasł*|sekret*|klucz api|opróżni*|opróżnia*|czyść*|czyszcz*|produkcj*|produkcyjn*|wymuś|wymusi*|wymusz*|udostępni*|unieważni*|odwoła*|odwołuj*|cofnij|cofnąć|scal|scalić|scalam|scalać|scalamy|scalaj|scalenie|scalone|zmerg*"
  }
};

// locales/pt-BR.json
var pt_BR_default = {
  settingsTitle: "Chamadas de voz",
  engine: "Motor de voz",
  engineAuto: "Automático",
  consent: "Permissão",
  account: "Conta",
  accountForCalls: "Conta do {provider} para chamadas",
  accountAutomatic: "Usa {account} · Troca de conta ao atingir o limite",
  accountNone: "Nenhuma conta disponível",
  accountMissing: "Conta não encontrada · Seleção automática",
  accountOffline: "Indisponível no momento",
  accountLimited: "Limite atingido até {when}",
  accountAutoHint: "Sua conta habitual. Se ela atingiu o limite, a próxima assume.",
  accountChosenHint: "Se ela atingiu o limite, outra das suas contas assume.",
  accountUntil: "Limite atingido até: {when}. Enquanto isso, outra das suas contas assume.",
  accountUnavailable: "Indisponível no momento. Outra das suas contas assume.",
  accountGone: "{account} não pode mais ser usada nas chamadas. Agora a conta é escolhida automaticamente.",
  accountSwitched: "{from} não está disponível no momento. Esta chamada usa {to}.",
  quotaUntil: "O limite de uso foi atingido. Você poderá ligar de novo a partir de: {when}.",
  engineGone: "{engine} (não está mais instalado)",
  noEngine: "Nenhum motor de voz instalado.",
  refused: "Você não permitiu {engine} nas suas chamadas.",
  openSettings: "Configurações de voz",
  consentRefused: "{engine} não é permitido nas suas chamadas",
  consentGranted: "{engine} é permitido nas suas chamadas",
  consentAgain: "Perguntar de novo",
  news: {
    sentence: "{news}.",
    done: "o trabalho em {jobs} {count, plural, other {terminou}}",
    merged: "o trabalho em {jobs} {count, plural, other {terminou e foi integrado}}",
    blocked: "o trabalho em {jobs} {count, plural, other {está bloqueado}}",
    failed: "o trabalho em {jobs} {count, plural, other {falhou}}",
    needsDecision: "{count, plural, other {é preciso uma decisão sobre}} {jobs}",
    needsPerson: "{jobs} {count, plural, one {espera} other {esperam}} por você",
    others: "{count, plural, one {mais uma tarefa} other {mais # tarefas}}",
    untitled: "{count, plural, one {uma tarefa desta conversa} other {# tarefas desta conversa}}",
    again: "Sobre o que eu já disse:",
    muted: "Certo, não vou anunciar mais tarefas até o fim da chamada."
  },
  didNotCatch: "Não entendi. Você pode repetir?",
  noWrittenAnswer: "Terminei sem escrever uma resposta.",
  stillLoading: "A conversa ainda está carregando. Tente de novo em instantes.",
  notLoaded: "Não foi possível carregar a conversa, então nada foi enviado.",
  tooMany: "Já há pedidos demais esperando. Tente de novo quando um terminar.",
  requestFailed: "Não foi possível enviar o pedido.",
  sendUnconfirmed: "Envio não confirmado. Confira a conversa antes de repetir o pedido.",
  answerUnconfirmed: "Pedido enviado. Talvez a resposta não seja lida em voz alta. Confira a conversa.",
  notOpened: "Não foi possível iniciar a chamada.",
  microphoneLost: "O microfone foi desconectado.",
  endedLimit: "A chamada atingiu a duração máxima.",
  endedService: "O serviço de voz interrompeu a chamada.",
  dropped: "A chamada foi interrompida.",
  replaced: "A chamada foi assumida por outra janela ou dispositivo.",
  problem: {
    unavailable: "O motor de voz não está disponível.",
    "needs-setup": "O motor de voz ainda não foi configurado.",
    busy: "Outra chamada já está começando.",
    denied: "O acesso ao microfone foi negado.",
    quota: "O limite de uso do serviço de voz foi atingido.",
    account: "A conta escolhida para suas chamadas não pode ser usada. Escolha outra nas configurações de voz.",
    network: "Não é possível acessar o serviço de voz.",
    crashed: "O motor de voz parou de funcionar.",
    unsupported: "O motor de voz não funciona com esta versão."
  },
  busy: "Estou no meio de um trabalho. Sua mensagem segue assim que eu puder receber uma.",
  heldByCard: "Estou esperando sua decisão na tela e leio sua mensagem depois disso.",
  form: {
    opens: "Tenho uma pergunta para você.",
    opensMany: "Tenho {count} perguntas para você.",
    position: "Pergunta {n} de {count}.",
    choices: "As opções são: {choices}.",
    several: "Você pode escolher mais de uma.",
    recommended: "{choice}, recomendada",
    free: "Responda com suas palavras.",
    dictate: "Pode falar, estou ouvindo.",
    skipped: "Pergunta pulada.",
    skippedAnswer: "(Pergunta pulada, sem resposta)",
    recapOne: "Sua resposta: {answer}. Posso enviar?",
    recapMany: "Suas respostas: {answers}. Posso enviar?",
    given: "Respostas que eu já tinha dado, sem confirmar: {answers}",
    whichChange: "Qual pergunta você quer mudar?",
    sent: "Enviado.",
    sendFailed: "Suas respostas não foram enviadas. Diga sim para tentar de novo.",
    cancelled: "Fechei o formulário sem resposta.",
    gone: "Esse formulário já está fechado.",
    onScreen: "Preciso da sua decisão na tela. Não dá para decidir por voz."
  },
  page: {
    ask: "Vamos para a página {page}?",
    askConversation: "Vamos abrir essa conversa?",
    settings: "Configurações",
    failed: "Não consegui abrir essa página."
  },
  hear: {
    yes: "sim|claro|exato|exatamente|correto|certo|isso|isso mesmo|confirmo|confirma|envia|enviar|envie|pode enviar|manda|pode mandar|vai em frente",
    no: "não|ainda não|espera",
    ok: "ok|okay|tá|tá bom|tá bem|está bem|beleza|de acordo|combinado|com certeza|claro que sim|pode|pode ser|pode fazer|continua|continuar|continue|começa|começar|inicia|iniciar|aceito|aceitar|aprovo|aprovar|confirmar|prossiga|prosseguir",
    refuse: "agora não|mais tarde|depois|hoje não|desta vez não|recusar|recuso|rejeitar|rejeito|negar|não fazer nada|não faça nada|não faça isso|deixar assim|deixa assim|manter|esperar",
    repeat: "repete|repita|repetir|de novo|outra vez|como é|quais são as opções|quais eram as opções",
    skip: "pula|pular|pule|passo|sem resposta|não sei|não faço ideia|nem ideia",
    cancel: "cancela|cancelar|cancele|fecha o formulário|fecha|fechar|deixa pra lá|esquece|para",
    next: "próxima|próxima pergunta|continua|segue",
    back: "volta|voltar|anterior|pergunta anterior",
    change: "muda|mudar|mude|altera|alterar|corrige|corrigir|troca|trocar",
    all: "todas|todos|tudo",
    allOf: "2=ambas|2=ambos|as #|os #|todas as #|todos os #",
    amount: "",
    partly: "quase|fora|tirando|com exceção|a não ser|nada|outras|outros|resto",
    but: "mas|porém|só que",
    also: "também|além disso|mais",
    own: "minha resposta é|eu diria|nenhuma delas|nenhum deles|nenhuma|nenhum|outra coisa|outra resposta|com minhas palavras",
    agent: "diz ao agente|fala para o agente|pergunta ao agente|para o agente",
    asks: "o que|por que|como|quem|quando|onde|qual|quais|quanto|você pode|pode me|tem como|existe",
    not: "não|nunca|sem|exceto|menos|nem|em vez de|ao invés de",
    filler: "o|a|os|as|um|uma|eu|você|nós|a gente|é|são|seria|e|ou|de|do|da|com|para|pra|por|em|no|na|me|meu|minha|quero|queria|gostaria|prefiro|escolho|escolher|fico|ficar|vou|vamos|opção|opções|número|escolha|pergunta|resposta|favor|por favor|ok|okay|tá|é|eh|hum|bom|então|melhor|essa|esse|isso|esta|este|que|sim|obrigado|obrigada",
    tick: "marco|marca|marque|marcar|marcaria|seleciono|seleciona|selecione|selecionar|assinalo|assinale|caixa|caixas",
    ordinals: "primeira/primeiro/primeiras/primeiros|segunda/segundo|terceira/terceiro|quarta/quarto|quinta/quinto|sexta/sexto|sétima/sétimo|oitava/oitavo|nona/nono|décima/décimo",
    cardinals: "um/uma|dois/duas|três|quatro|cinco|seis|sete|oito|nove|dez",
    last: "última|último",
    recommended: "recomendada|recomendado|recomenda|recomendação",
    risky: "push*|apaga*|apago|apague*|exclui*|excluo|exclua*|exclusão|delet*|remov*|remoção|descart*|jogar fora|joga fora|jogo fora|destru*|destrói|sobrescrev*|redefinir|limpar|publica*|publico|publique*|implant*|envia*|envio*|envie*|mandar*|manda|mando|mande|postar|posto|subir*|subo|suba|sobe|comprar*|compra|compro|compre|pagar*|paga|pago|pague|permiss*|permitir*|autoriz*|comando*|terminal*|senha*|segredo*|chave api|chave de api|esvazi*|limpa|limpo|limpe|limpamos|produção|forçar*|força|forço|forçamos|forçado|compartilh*|partilh*|revog*|mescl*|fundir|fusão"
  }
};

// locales/zh-CN.json
var zh_CN_default = {
  settingsTitle: "语音通话",
  engine: "语音引擎",
  engineAuto: "自动",
  consent: "授权",
  account: "账号",
  accountForCalls: "通话使用的 {provider} 账号",
  accountAutomatic: "使用 {account} · 达到限额后切换账号",
  accountNone: "没有可用账号",
  accountMissing: "找不到账号，已改为自动选择",
  accountOffline: "暂时不可用",
  accountLimited: "已达上限，{when} 恢复",
  accountAutoHint: "使用你常用的账号。如果它已达到上限，则改用下一个账号。",
  accountChosenHint: "如果它已达到上限，则改用你的另一个账号。",
  accountUntil: "已达到上限，{when} 恢复。在此之前改用你的另一个账号。",
  accountUnavailable: "暂时不可用。改用你的另一个账号。",
  accountGone: "{account} 已无法用于通话。现在将自动选择账号。",
  accountSwitched: "{from} 暂时不可用。本次通话使用 {to}。",
  quotaUntil: "已达到使用上限。{when} 之后可以再次通话。",
  engineGone: "{engine}(已不再安装)",
  noEngine: "未安装语音引擎。",
  refused: "你没有允许在通话中使用 {engine}。",
  openSettings: "语音设置",
  consentRefused: "通话中不允许使用 {engine}",
  consentGranted: "通话中允许使用 {engine}",
  consentAgain: "重新询问",
  news: {
    sentence: "{news}。",
    done: "{jobs}{count, plural, other {已完成}}",
    merged: "{jobs}{count, plural, other {已完成并合并}}",
    blocked: "{jobs}{count, plural, other {遇到阻碍}}",
    failed: "{jobs}{count, plural, other {失败了}}",
    needsDecision: "{jobs}{count, plural, other {需要做出决定}}",
    needsPerson: "{jobs}{count, plural, other {在等你处理}}",
    others: "{count, plural, other {另外 # 项任务}}",
    untitled: "{count, plural, other {本次对话的 # 项任务}}",
    again: "关于我刚才说过的事:",
    muted: "好的,通话结束前不再播报任务消息。"
  },
  didNotCatch: "我没听清,可以再说一遍吗?",
  noWrittenAnswer: "我已完成，但没有写下回复。",
  stillLoading: "对话仍在加载,请稍后再试。",
  notLoaded: "无法加载对话,因此没有发送任何内容。",
  tooMany: "等待中的请求过多,请等其中一个完成后再试。",
  requestFailed: "无法发送请求。",
  sendUnconfirmed: "无法确认是否已发送。请先查看对话，再决定是否重复请求。",
  answerUnconfirmed: "请求已发送。回复可能不会朗读，请查看对话。",
  notOpened: "无法开始通话。",
  microphoneLost: "麦克风已断开。",
  endedLimit: "通话已达到最长时长。",
  endedService: "语音服务中断了通话。",
  dropped: "通话已中断。",
  replaced: "通话已被另一个窗口或设备接管。",
  problem: {
    unavailable: "语音引擎不可用。",
    "needs-setup": "语音引擎尚未设置。",
    busy: "另一个通话正在开始。",
    denied: "麦克风访问被拒绝。",
    quota: "已达到语音服务的使用上限。",
    account: "无法使用为通话选择的账号。请在语音设置中选择其他账号。",
    network: "无法连接语音服务。",
    crashed: "语音引擎已停止工作。",
    unsupported: "语音引擎不支持此版本。"
  },
  busy: "我正忙。等我能接收消息时，会立即收到你的消息。",
  heldByCard: "我正在等你在屏幕上做决定，之后会读你的消息。",
  form: {
    opens: "我有个问题要问你。",
    opensMany: "我有 {count} 个问题要问你。",
    position: "第 {n} 个问题，共 {count} 个。",
    choices: "选项有：{choices}。",
    several: "可以选多个。",
    recommended: "{choice}，推荐",
    free: "请用自己的话回答。",
    dictate: "请说，我在听。",
    skipped: "已跳过。",
    skippedAnswer: "（已跳过，未回答）",
    recapOne: "你的回答是：{answer}。要发送吗？",
    recapMany: "你的回答是：{answers}。要发送吗？",
    given: "我之前已给出、尚未确认的回答：{answers}",
    whichChange: "你想改哪个问题？",
    sent: "已发送。",
    sendFailed: "回答没有发出去。说“是”再试一次。",
    cancelled: "我已关闭表单，没有提交回答。",
    gone: "这个表单已经关闭了。",
    onScreen: "需要你在屏幕上做决定，无法用语音决定。"
  },
  page: {
    ask: "要打开“{page}”页面吗？",
    askConversation: "要打开那个对话吗？",
    settings: "设置",
    failed: "没能打开那个页面。"
  },
  hear: {
    yes: "是|是的|对|对的|没错|好的|确认|发送|发吧|提交",
    no: "不|不是|不对|还没|等等|等一下",
    ok: "ok|okay|好|好啊|好吧|行|行吧|可以|可以的|没问题|同意|批准|接受|继续|开始|执行|运行|当然|当然可以|去吧|做吧",
    refuse: "不要|先不|先不要|暂不|暂时不|现在不|以后|以后再说|稍后|晚点|拒绝|驳回|不同意|不做|什么都不做|保持不变|保持原样|保留|等待",
    repeat: "重复|再说一遍|再说一次|再来一遍|有哪些选项|选项是什么",
    skip: "跳过|不回答|不知道|不清楚|没想法",
    cancel: "取消|关闭表单|关闭|算了|停止|停",
    next: "下一个|下一题|下一个问题|继续",
    back: "返回|上一个|上一题|上一个问题",
    change: "修改|更改|改|改一下|更正",
    all: "全部|所有|都要|都选|全选|全都",
    allOf: "2=两个都|2=两个全|2=这两个|2=两项都|#个都|#个全|#项都|全部#个|这#个",
    amount: "#个|2=两个",
    partly: "没|不|未|几乎|差不多|除|以外|之外|其他|其余|剩下|吗",
    but: "但是|但|可是|不过",
    also: "还有|另外|也要",
    own: "我的回答是|都不是|都不选|别的答案|其他答案|用我自己的话",
    agent: "告诉代理|问代理|告诉智能体|问智能体",
    asks: "什么|为什么|怎么|谁|什么时候|哪里|哪个|能不能",
    not: "不要|不选|除了|而不是|别",
    filler: "我|你|选|选择|要|想|想要|那个|这个|那|这|的|了|吧|呢|啊|嗯|呃|请|就|用|和|跟|还是|选项|号|个|问题|回答|答案|谢谢|ok",
    tick: "勾选|打勾|勾上|勾|选中",
    ordinals: "第一个/第一项/第一/第1个/第1|第二个/第二项/第二/第2个/第2|第三个/第三项/第三/第3个/第3|第四个/第四项/第四/第4个/第4|第五个/第五/第5个/第5|第六个/第六/第6个/第6|第七个/第七/第7个/第7|第八个/第八/第8个/第8|第九个/第九/第9个/第9|第十个/第十/第10个/第10",
    cardinals: "一号/一|二号/二|三号/三|四号/四|五号/五|六号/六|七号/七|八号/八|九号/九|十号/十",
    last: "最后一个|最后",
    recommended: "推荐|建议",
    risky: "推送|推到|推上|push*|删|清除|清空|移除|去掉|抹掉|销毁|丢弃|扔掉|覆盖|重置|发布|上线|部署|发送|发给|发到|发出|寄给|寄出|上传|购买|付款|支付|权限|授权|允许|命令|终端|密码|密钥|机密|清掉|清理|生产环境|上生产|投产|强制|强推|邮件|邮箱|分享|共享|撤销|吊销|合并|合入|拉取请求"
  }
};

// src/client/strings.ts
var LANGUAGES = { de: de_default, en: en_default, es: es_default, fr: fr_default, it: it_default, ja: ja_default, ko: ko_default, nl: nl_default, pl: pl_default, "pt-BR": pt_BR_default, "zh-CN": zh_CN_default };
var t = createTranslator(LANGUAGES);
function heardWords(tags) {
  const known = Object.entries(LANGUAGES);
  const spoken = [...tags, "en"].flatMap((tag) => known.filter(([name]) => name === tag || name.split("-")[0] === tag.split("-")[0]).map(([, { hear }]) => hear));
  const every = lexicon(known.map(([, { hear }]) => hear));
  return { ...lexicon([...new Set(spoken)]), recommended: every.recommended, risky: every.risky, any: every.any };
}

// src/client/news.ts
var QUIET_MS = 1500;
var GATHER_MS = 2e3;
var GATHER_MAX_MS = 8e3;
var ANSWER_MS = 2e4;
var START_MS = 3e3;
var MAX_TITLES = 3;
var KINDS = ["merged", "done", "needsPerson", "needsDecision", "blocked", "failed"];
var kindOf = ({ outcome, merged }) => {
  if (outcome === "done") return merged ? "merged" : "done";
  if (outcome === "needs_person") return "needsPerson";
  return outcome === "needs_decision" ? "needsDecision" : outcome;
};
function jobs(news) {
  const titles = news.flatMap(({ title }) => title ?? []).slice(0, MAX_TITLES);
  const rest = news.length - titles.length;
  if (rest === 0) return formatList(titles);
  return formatList([...titles, t(titles.length > 0 ? "news.others" : "news.untitled", { count: rest })]);
}
function newsSentence(news) {
  const clauses = KINDS.flatMap((kind) => {
    const same = news.filter((one) => kindOf(one) === kind);
    return same.length > 0 ? [t(`news.${kind}`, { jobs: jobs(same), count: same.length })] : [];
  });
  const sentence = t("news.sentence", { news: formatList(clauses) });
  const summary = news.length === 1 ? news[0].summary : null;
  return `${sentence.charAt(0).toLocaleUpperCase()}${sentence.slice(1)}${summary ? ` ${summary}` : ""}`;
}
function createCallNews(host, now = Date.now) {
  let first = null;
  let last = 0;
  let quietSince = null;
  let taking = false;
  let muted = false;
  let ready = [];
  const words2 = /* @__PURE__ */ new Map();
  const mute = () => {
    if (muted) return false;
    muted = true;
    first = null;
    ready = [];
    host.mute();
    return true;
  };
  const say = () => {
    const news = ready;
    ready = [];
    quietSince = now() + START_MS;
    host.say(newsSentence(news));
  };
  const arrived = () => {
    if (muted) return;
    last = now();
    first ??= last;
  };
  const take = async () => {
    taking = true;
    first = null;
    const news = await host.take().catch(() => []);
    const back = news.length > 0 && !muted && host.busy() && await host.giveBack().catch(() => false);
    taking = false;
    if (muted || news.length === 0) return;
    if (back) {
      arrived();
      return;
    }
    ready = [...ready, ...news];
    if (!host.busy()) say();
  };
  return {
    /** The daemon has something new. */
    arrived,
    heard(turnId, text) {
      words2.set(turnId, text);
    },
    /** The voice was given something else to say: it has not started yet. */
    speaking() {
      quietSince = now() + START_MS;
    },
    /** Whether a request to the agent is only that, and is done with. */
    settles(request2) {
      const { asked, only } = asksForQuiet(request2);
      if (asked && mute() && !only) host.muted();
      words2.clear();
      return only;
    },
    tick() {
      if (host.busy()) {
        quietSince = Math.max(quietSince ?? 0, now());
        return;
      }
      const at = now();
      quietSince ??= at;
      if (at - quietSince < QUIET_MS) return;
      if (words2.size > 0) {
        const { asked } = asksForQuiet([...words2.values()].join(" "));
        words2.clear();
        if (asked && mute()) host.muted();
      }
      if (muted) return;
      if (ready.length > 0) {
        say();
        return;
      }
      if (first === null || taking) return;
      if (at - last < GATHER_MS && at - first < GATHER_MAX_MS) return;
      if (host.answering() && at - first < ANSWER_MS) return;
      void take();
    }
  };
}

// src/client/pages.ts
var LAPSE_MS = 3e4;
function createPages({ words: words2, t: t2, open, nameOf, settle: settle2, say, after, over }) {
  let asked = null;
  const leave = () => {
    asked = null;
  };
  const read = (text) => {
    if (!asked) return null;
    if (saysOnly(fold(text), words2.any.agrees, words2.any)) return "yes";
    return saysOnly(fold(text), words2.any.refuses, words2.any) ? "no" : null;
  };
  return {
    /** The daemon's word. `busy`: a form is being gone through, and a "yes" is for it. */
    arrived({ ask, path, params }, busy) {
      if (ask === null) {
        leave();
        open({ ask, path, params });
        return;
      }
      if (busy) return;
      const page = { ask, path, params };
      asked = page;
      after(LAPSE_MS, () => {
        if (asked === page) leave();
      });
      say(params.mission ? t2("page.askConversation") : t2("page.ask", { page: nameOf(path) ?? path.slice(1).replace(/[/_-]+/g, " ") }), true);
    },
    active: () => asked !== null,
    certain: (text) => read(text) ? "yes" : "no",
    /** Whether it was an answer to the question. */
    hear(text) {
      const answer = read(text);
      const page = asked;
      if (!answer || !page) return false;
      leave();
      void settle2(page.ask, answer === "yes" ? "applied" : "dismissed").then((outcome) => {
        if (over() || answer === "no") return;
        if (outcome === "failed" || outcome === "done" && !open(page)) say(t2("page.failed"), false);
      });
      return true;
    },
    leave
  };
}

// src/client/requests.ts
import { apiErrorMessage } from "@timon/system";
var MAX_WAITING = 5;
var WRITTEN_MS = 1500;
var LOADING_MS = 2e4;
var BUSY_RETRY_MS = 2e3;
var BUSY_MS = 30 * 6e4;
var REPLACED_MS = 1500;
var pause = (ms) => new Promise((resolve) => {
  setTimeout(resolve, ms);
});
function createRequests(thread, host) {
  let queue = [];
  let busy = false;
  const show = (item, shown2) => {
    if (item.shown === shown2) return;
    item.shown = shown2;
    host.changed();
  };
  async function send(item) {
    const loading = Date.now();
    while (thread.who().blocked === "loading" && Date.now() - loading < LOADING_MS) await pause(100);
    const { blocked } = thread.who();
    if (blocked) return { why: t(blocked === "loading" ? "stillLoading" : "notLoaded") };
    const giveUpAt = Date.now() + BUSY_MS;
    let waitedForReplacement = false;
    let told = false;
    for (; ; ) {
      const who = thread.who();
      const { missionId } = who;
      const input = who.prefix ? `${who.prefix}

${item.text}` : item.text;
      if (missionId) await thread.settled(WRITTEN_MS);
      const before = missionId ? await lastEventId(missionId) : null;
      host.delegated(item.consumed.map((turn) => turn.id));
      show(item, false);
      const at = Date.now();
      const res = missionId ? await sendRequest(missionId, input, item.context) : await startMission(who, input, item.context);
      if (res?.ok) {
        const started = missionId ?? (await bodyOf(res)).mission_id;
        return typeof started === "string" && started ? { missionId: started, at } : { why: t("sendUnconfirmed") };
      }
      if (!res || res.status >= 500 || res.status === 408) {
        if (missionId && before !== null) {
          await pause(WRITTEN_MS);
          if (await holdsMessage(missionId, input, before)) return { missionId, at };
        }
        return { why: t("sendUnconfirmed") };
      }
      show(item, true);
      const body = await bodyOf(res);
      if (missionId && res.status === 409 && body.code === "turn_in_progress" && Date.now() < giveUpAt) {
        if (!told) {
          told = true;
          host.delayed(item);
        }
        await pause(BUSY_RETRY_MS);
        continue;
      }
      if (missionId && res.status === 404 && body.code === "mission_not_running" && !waitedForReplacement) {
        waitedForReplacement = true;
        await pause(REPLACED_MS);
        continue;
      }
      return { why: apiErrorMessage(body, { status: res.status }) };
    }
  }
  async function drain() {
    if (busy) return;
    busy = true;
    try {
      while (queue.length > 0) {
        const item = queue[0];
        const result = await send(item).catch(() => ({ why: t("requestFailed") }));
        queue = queue.slice(1);
        if ("why" in result) {
          host.failed(item, result.why);
          continue;
        }
        if (thread.who().missionId !== result.missionId) thread.bind(result.missionId);
        host.sent(item, result.missionId, result.at);
      }
    } finally {
      busy = false;
    }
  }
  return {
    /** The turns of the requests not sent yet, for the thread to keep showing them. */
    waiting: () => queue.filter((item) => item.shown).flatMap((item) => item.consumed),
    /** `false`: too many already wait. */
    add(asked) {
      if (queue.length >= MAX_WAITING) return false;
      queue = [...queue, { ...asked, shown: true }];
      void drain();
      host.changed();
      return true;
    }
  };
}

// src/client/thread.ts
var RETRY_MS2 = 2e3;
function createThread(start, engine, changed) {
  let who = start;
  let queue = [];
  let busy = false;
  let flushing = Promise.resolve();
  const flush = () => {
    if (!busy) flushing = run();
  };
  async function run() {
    busy = true;
    try {
      while (who.missionId && queue.length > 0) {
        const turn = queue[0];
        if (!await writeTurn(who.missionId, turn, engine)) {
          await new Promise((resolve) => {
            setTimeout(resolve, RETRY_MS2);
          });
          await writeTurn(who.missionId, turn, engine);
        }
        queue = queue.filter((other) => other !== turn);
        changed();
      }
    } finally {
      busy = false;
    }
  }
  return {
    who: () => who,
    waiting: () => queue,
    settled: (withinMs) => Promise.race([flushing, new Promise((resolve) => {
      setTimeout(resolve, withinMs);
    })]),
    write(turns) {
      const said = turns.filter((turn) => !!turnText(turn));
      if (said.length === 0) return;
      queue = [...queue, ...said];
      flush();
    },
    is: (other) => who.missionId && other.missionId ? who.missionId === other.missionId : who.draftKey === other.draftKey,
    learn(next) {
      const { missionId, draftKey } = who;
      who = { ...next, missionId: missionId ?? next.missionId, draftKey };
      const given = missionId === null && who.missionId !== null;
      if (given) flush();
      return given;
    },
    bind(missionId) {
      who = { ...who, missionId, prefix: "" };
      flush();
    }
  };
}

// src/client/turns.ts
var NO_TURNS = { visible: [], speaking: false };
function liveTurns(state, now = Date.now()) {
  const voice = state.open.voice && !state.open.voice.hidden ? [state.open.voice] : [];
  return { visible: [...state.held, ...voice], speaking: isSpeaking(state, now) };
}
function hasBubble(turn) {
  return !turn.relay && !!turnText(turn);
}
function turnsChange(before, after) {
  const same = before.length === after.length && before.every((turn, i) => {
    const now = after[i];
    return turn === now || turn.id === now.id && hasBubble(turn) === hasBubble(now);
  });
  if (!same) return "turns";
  return before.some((turn, i) => turn.text !== after[i].text && hasBubble(turn)) ? "words" : "none";
}
function threadTurns(turns) {
  return turns.filter(hasBubble).map((turn) => ({ id: turn.id, speaker: turn.speaker, text: turnText(turn) }));
}
var BUBBLE_TURNS = 6;
function bubbleTurns(before, state) {
  const { user, voice } = state.open;
  const now = /* @__PURE__ */ new Map();
  for (const turn of [...state.held, ...state.aside, ...user ? [user] : [], ...voice ? [voice] : []]) {
    const text = turnText(turn);
    if (text) now.set(turn.id, { id: turn.id, speaker: turn.speaker === "user" ? "person" : "voice", text, open: turn === user || turn === voice });
  }
  const kept = before.map((turn) => {
    const next = now.get(turn.id) ?? { ...turn, open: false };
    now.delete(turn.id);
    return next.text === turn.text && next.open === turn.open ? turn : next;
  });
  const all = [...kept, ...now.values()].slice(-BUBBLE_TURNS);
  return all.length === before.length && all.every((turn, i) => turn === before[i]) ? before : all;
}

// src/client/session.ts
var IDLE_TICK_MS = 300;
var HISTORY_MS = 3e3;
var REASON_MS = 1500;
var briefFor = (agent) => [
  `You are ${agent}, the agent this person works with, and this is your voice. Speak as ${agent}, in the first person.`,
  `Asked who you are, say that you are ${agent}. Never introduce yourself by the name of a voice service, a model or a company. You are an AI: never claim to be a person. Asked which service carries your voice, say that the voice settings of Timon name it.`,
  "You listen and you speak. The work is done in writing, in the same conversation: pass on every request as the person said it, and never claim to have done something yourself. Only the written answer says what was done.",
  "Until the written answer reaches you, say only that the request is taken. When it does, say it faithfully and briefly: the person has it in writing.",
  "You cannot look anything up or come back later on your own: what there is to say is brought to you. Never promise it.",
  "When you are given a question to read, read it as written, then pass on what the person answers word for word, however short. Never answer it for them.",
  "You can ask for a page of Timon, such as the board, the settings or a conversation: pass that on like any request, and it opens on their screen without a click.",
  "Answer yourself only small talk, or a question about what was just said.",
  "You may also be given the news of a job that has just finished, stopped or waits for the person: say it in one short sentence, once.",
  "Asked what is finished or where the work stands, pass the question on: you do not know it by yourself. Asked to stop telling such news, just agree: it is taken care of."
].join("\n");
var READ_FORM = "(From the form on the user’s screen. Say it as written, in the user’s language, then hand over whatever they answer, word for word, however short.)";
var READ_PAGE = "(From Timon. Ask it as written, in the user’s language, then hand over whatever they answer, word for word, however short.)";
var READ_ALOUD = "(From Timon. Say it as written, in the user’s language.)";
var ANSWER_MS2 = 2500;
var FREE_ANSWER_MS = 2e3;
var LATE_REQUEST_MS = 1e4;
var CARDS_RETRY_MS = 1500;
var MAX_NAME = 80;
var newTurnId = () => `v_${crypto.randomUUID().replace(/-/g, "")}`;
function createSession(engine, start, host, realtime) {
  const { pluginId, engineId, label } = engine;
  let state = "connecting";
  let transcript = emptyTranscript();
  let hear = createHearing(newTurnId);
  let onScreen = NO_TURNS;
  let bubble = [];
  let frame = null;
  let lease = null;
  let session = null;
  let callId = null;
  let startedAt = null;
  let account = null;
  let problem = null;
  let requestProblem = null;
  let notices = 0;
  let person = null;
  let voice = null;
  let heardAt = 0;
  const seen = /* @__PURE__ */ new Set();
  const pending = /* @__PURE__ */ new Map();
  let early = [];
  const watching = new AbortController();
  const timers = /* @__PURE__ */ new Set();
  const over = () => state === null;
  const thread = createThread(start, label, () => {
    host.turnsChanged();
  });
  const activity = () => {
    if (person ?? Date.now() - heardAt <= TURN_GAP_MS) return "hearing";
    if (voice ?? onScreen.speaking) return "speaking";
    return pending.size > 0 ? "working" : "listening";
  };
  let painted = null;
  const paint = () => {
    const { agent, label: name, missionId, draftKey } = thread.who();
    bubble = bubbleTurns(bubble, transcript);
    const next = {
      phase: state ?? "ended",
      activity: activity(),
      muted: false,
      startedAt,
      interlocutor: { agent, label: name, missionId },
      engine: { id: engineId, label, account },
      turns: bubble,
      pendingRequests: pending.size,
      problem: problem ?? requestProblem?.problem ?? null
    };
    const same = painted && painted.phase === next.phase && painted.activity === next.activity && painted.startedAt === startedAt && painted.interlocutor.missionId === missionId && painted.interlocutor.label === name && painted.turns === next.turns && painted.engine.account === account && painted.pendingRequests === next.pendingRequests && painted.problem === next.problem;
    if (same || !lease) return;
    painted = next;
    lease.publish(next, commands, draftKey);
  };
  const show = (next) => {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    const change = turnsChange(onScreen.visible, next.visible);
    onScreen = next;
    if (change !== "none") host.turnsChanged();
    paint();
  };
  const flushScreen = () => {
    if (frame !== null) show(liveTurns(transcript));
  };
  const apply2 = (step) => {
    const next = liveTurns(step.state);
    const change = turnsChange(onScreen.visible, next.visible);
    if (change === "turns") flushScreen();
    transcript = step.state;
    if (step.journal.length > 0) thread.write(step.journal);
    if (change === "turns" || next.speaking !== onScreen.speaking) show(next);
    else frame ??= requestAnimationFrame(() => show(liveTurns(transcript)));
  };
  const say = (utterance) => {
    if (over()) return;
    if (!session) {
      early.push(utterance);
      return;
    }
    news.speaking();
    void session.say(utterance).catch(() => {
      console.warn("[call] the engine could not say what it was given");
    });
  };
  let replied = null;
  const notice = (text) => {
    if (replied === null) apply2(endRelay(transcript));
    else replied = true;
    say({ id: `notice-${notices += 1}`, kind: "notice", text });
  };
  const noLongerAwaited = (id) => {
    const waited = pending.delete(id);
    transcript = awaitAnswer(transcript, pending.size > 0);
    return waited;
  };
  const withdraw = (said) => {
    if (said.length > 0) host.event({ type: "delegated", ids: said.map((turn) => turn.id) });
  };
  const news = createCallNews({
    // After a question, what the person says next is an answer to it.
    busy: () => state !== "live" || !session || dialogue.active() || pages.active() || ["hearing", "speaking"].includes(activity()),
    answering: () => pending.size > 0,
    take: async () => callId ? takeNews(callId, t("news.again")) : [],
    giveBack: async () => callId ? giveBackNews(callId) : false,
    mute: () => {
      if (callId) muteNews(callId);
    },
    say(text) {
      apply2(endRelay(transcript));
      say({ id: `news-${notices += 1}`, kind: "note", text });
    },
    muted: () => host.told(t("news.muted"))
  });
  const requests = createRequests(thread, {
    delegated: (ids) => host.event({ type: "delegated", ids }),
    changed: () => host.turnsChanged(),
    sent(asked, missionId, sentAt) {
      const fallback = pending.get(asked.id);
      if (callId && !over() && fallback !== void 0) {
        const registration = { requestId: asked.id, missionId, text: asked.text, fallback };
        const waiting = () => !over() && pending.has(asked.id);
        void expectAnswer(callId, registration, sentAt, waiting).catch(() => null).then((kind) => {
          void readForms();
          if (kind === "answer" || over() || !noLongerAwaited(asked.id)) return;
          if (kind === "note") {
            paint();
            return;
          }
          const message = t("answerUnconfirmed");
          requestProblem = { id: asked.id, problem: { code: "network", message } };
          paint();
          host.failed(message);
          notice(message);
        });
      }
      host.viewChanged();
      host.event({ type: "sent", missionId, draftKey: thread.who().draftKey });
      if (over()) return;
      apply2(journalAnchored(transcript));
      if (dialogue.held()) notice(t("heldByCard"));
      paint();
    },
    delayed() {
      if (!over()) notice(t(dialogue.held() ? "heldByCard" : "busy"));
    },
    failed(asked, why) {
      noLongerAwaited(asked.id);
      thread.write(asked.consumed.length ? asked.consumed : [{
        id: newTurnId(),
        speaker: "user",
        text: asked.text,
        lastAt: Date.now(),
        startMs: null,
        endMs: null
      }]);
      host.turnsChanged();
      host.failed(why);
      if (over()) return;
      apply2(journalAnchored(transcript));
      notice(why);
      paint();
    }
  });
  const ask = (id, announced) => {
    if (seen.has(id)) return;
    seen.add(id);
    heardTurn += 1;
    if (alreadyTaken(announced) || answer(announced)) return;
    const { state: next, request: request2, context, consumed, over: said } = takeDelegation(transcript, announced ?? "");
    const settled = !!request2 && news.settles(request2);
    let given = "";
    if (request2 && !settled) {
      pages.leave();
      given = dialogue.leave();
      requestProblem = null;
      pending.set(id, t("noWrittenAnswer"));
    }
    apply2({ state: pending.has(id) ? awaitAnswer(next, true) : next, journal: [] });
    flushScreen();
    withdraw(said);
    if (!request2) {
      notice(t("didNotCatch"));
      return;
    }
    if (!settled && requests.add({ id, text: [request2, given].filter(Boolean).join("\n\n"), context, consumed })) return;
    noLongerAwaited(id);
    thread.write(consumed);
    apply2(journalAnchored(transcript));
    host.turnsChanged();
    notice(t(settled ? "news.muted" : "tooMany"));
    paint();
  };
  const readAloud = (text, before) => {
    notice(lease?.engine.capabilities.verbatim === false ? `${before} ${text}` : text);
  };
  const words2 = heardWords([getLocale(), ...navigator.languages ?? []]);
  const pages = createPages({
    words: words2,
    t,
    open: openProposedPage,
    nameOf: (path) => path === "/settings" ? t("page.settings") : navLabelOf(path),
    settle: settlePage,
    say: (text, answerable) => readAloud(text, answerable ? READ_PAGE : READ_ALOUD),
    after: (ms, run2) => after(ms, run2),
    over
  });
  const dialogue = createDialogue({
    forms: {
      open: openQuestionForm,
      get: questionForm,
      change: changeQuestionForm,
      settle: settleQuestionForm,
      close: closeQuestionForm,
      onChange: onQuestionForm
    },
    words: words2,
    t,
    say: (text, answerable) => readAloud(text, answerable ? READ_FORM : READ_ALOUD),
    after: (ms, run2) => after(ms, run2)
  });
  let cardsRead = 0;
  const readForms = async (again = true) => {
    const { missionId } = thread.who();
    if (!missionId || !session || over()) return;
    const turn = cardsRead += 1;
    const cards = await readCards(missionId);
    if (over() || turn !== cardsRead) return;
    if (cards) dialogue.update(cards);
    else if (again) after(CARDS_RETRY_MS, () => {
      void readForms(false);
    });
  };
  let taken = null;
  const alreadyTaken = (announced) => {
    const before = taken;
    taken = null;
    if (!before || Date.now() - before.at > LATE_REQUEST_MS) return false;
    const { request: request2, consumed } = takeDelegation(transcript, announced ?? "");
    return consumed.length === 0 && fold(before.text).includes(fold(request2));
  };
  const answer = (announced) => {
    if (!pages.active() && !dialogue.waits()) return false;
    const { state: next, request: request2, consumed, over: said } = takeDelegation(transcript, announced ?? "");
    const asking = [announced, request2].some((text) => !!text && pages.certain(text) === "yes") ? pages : dialogue;
    const reply = announced && asking.certain(announced) === "yes" ? announced : request2;
    if (!reply) return false;
    replied = false;
    const heard = asking.hear(reply);
    const answers = replied;
    replied = null;
    if (!heard) return false;
    apply2({
      state: { ...next, recent: transcript.recent },
      journal: consumed.length > 0 ? consumed : [{ id: newTurnId(), speaker: "user", text: reply, lastAt: Date.now(), startMs: null, endMs: null }]
    });
    withdraw(said);
    apply2(journalAnchored(transcript));
    if (answers) apply2(endRelay(transcript));
    host.turnsChanged();
    paint();
    return true;
  };
  let heardTurn = 0;
  const listenForAnswer = () => {
    const turn = heardTurn += 1;
    const waits = () => dialogue.active() || pages.active();
    if (!waits()) return;
    const listen = (free) => {
      if (turn !== heardTurn || over() || !waits()) return;
      if (person) {
        after(ANSWER_MS2, () => listen(free));
        return;
      }
      const { request: request2 } = takeDelegation(transcript);
      const sure = !request2 ? "no" : pages.certain(request2) === "yes" ? "yes" : dialogue.certain(request2);
      if (sure === "later" && !free) {
        after(FREE_ANSWER_MS, () => listen(true));
        return;
      }
      if (sure !== "no" && answer(null)) taken = { text: request2, at: Date.now() };
    };
    after(ANSWER_MS2, () => listen(false));
  };
  const answered = (utterance, said) => {
    const written = utterance.text !== pending.get(utterance.id);
    noLongerAwaited(utterance.id);
    if (requestProblem?.id === utterance.id) requestProblem = null;
    apply2(written ? startRelay(transcript) : endRelay(transcript));
    news.speaking();
    if (!said) say(utterance);
    paint();
  };
  const registered = () => callEngines2("voice").find((one) => one.pluginId === pluginId && one.engineId === engineId);
  const detail = async (code) => {
    if (code === "needs-setup") return (await registered()?.availability())?.reason ?? null;
    if (code !== "quota") return null;
    const at = firstReopening(await registered()?.accounts() ?? null);
    return at === null ? null : t("quotaUntil", { when: whenText(at) });
  };
  const fail = (code, message = t(`problem.${code}`)) => {
    const said = { code, message };
    problem = said;
    paint();
    void detail(code).then((more) => {
      if (!more || problem !== said) return;
      problem = { code, message: more };
      paint();
    });
  };
  const onEvent = (event) => {
    if (over()) return;
    switch (event.type) {
      case "heard":
        heardAt = Date.now();
        news.heard(event.turnId, event.text);
        apply2(hear(transcript, event));
        listenForAnswer();
        return;
      case "spoken":
        apply2(hear(transcript, event));
        return;
      case "request":
        ask(event.requestId, event.text);
        return;
      case "person-speaking":
        person = event.active;
        paint();
        return;
      case "voice-speaking":
        voice = event.active;
        paint();
        return;
      case "interrupted":
        voice = voice === null ? null : false;
        paint();
        return;
      case "reconnecting":
        setState("reconnecting");
        return;
      case "connected":
        problem = null;
        setState("live");
        return;
      case "error":
        console.warn(`[call] ${engineId}: ${event.message}`);
        fail(event.code);
        if (event.fatal) after(REASON_MS, () => lease?.release());
        return;
      case "ended":
        console.warn(`[call] ${engineId}: ended (${event.reason})`);
        if (event.reason === "limit") fail("unavailable", t("endedLimit"));
        else if (!problem) fail("network", t(event.reason === "service" ? "endedService" : "dropped"));
        lease?.release();
    }
  };
  const setState = (next) => {
    if (over() || state === next) return;
    state = next;
    if (next === "live") startedAt ??= Date.now();
    paint();
    host.viewChanged();
  };
  const after = (ms, run2) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      run2();
    }, ms);
    timers.add(timer);
  };
  const onDaemon = (event) => {
    if (event.type === "news") {
      news.arrived();
      return;
    }
    if (event.type === "page") {
      pages.arrived(event, dialogue.active());
      return;
    }
    if (event.type !== "cards") {
      answered(event.utterance, event.said);
      return;
    }
    pages.leave();
    if (event.screen) readAloud(t("form.onScreen"), READ_ALOUD);
    void readForms();
  };
  const daemonEnded = (reason) => {
    if (reason === "hung-up") {
      lease?.release();
      return;
    }
    after(reason === "stopped" ? REASON_MS : 0, () => {
      if (!problem) fail("network", t(reason === "replaced" ? "replaced" : "dropped"));
      lease?.release();
    });
  };
  const onVisibility = () => {
    const hidden = document.visibilityState === "hidden";
    if (callId) tellHidden(callId, hidden);
    session?.setHidden?.(hidden);
  };
  const tick = () => {
    const now = Date.now();
    const step = closeIdle(transcript, now);
    if (step.state !== transcript) apply2(step);
    else if (liveTurns(transcript, now).speaking !== onScreen.speaking) show(liveTurns(transcript, now));
    else paint();
    news.tick();
  };
  const finish = () => {
    if (over()) return;
    flushScreen();
    if (callId) closeCall(callId);
    dialogue.dispose();
    watching.abort();
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    document.removeEventListener("visibilitychange", onVisibility);
    const rest = flushAll(transcript);
    bubble = bubbleTurns(bubble, transcript);
    transcript = rest.state;
    onScreen = NO_TURNS;
    state = null;
    early = [];
    try {
      session?.stop();
    } catch {
      console.warn("[call] the engine did not stop cleanly");
    }
    session = null;
    thread.write(rest.journal);
    host.turnsChanged();
    paint();
    host.over();
  };
  const commands = {
    // The core hangs up and mutes itself.
    hangUp() {
    },
    setMuted() {
    },
    interrupt() {
      session?.interrupt();
    },
    restart() {
      host.restart(thread.who());
    },
    openConversation() {
      const { agent, missionId } = thread.who();
      requestNavigation(chatHref(agent, missionId));
    }
  };
  let listened = 0;
  let limited = false;
  async function connect(attempts, open) {
    for (const [index, attempt] of attempts.entries()) {
      const rest = attempts.slice(index + 1);
      const mine = listened += 1;
      let starting = true;
      let refused = false;
      account = attempt.label;
      paint();
      try {
        const ready = await open(attempt.id, (event) => {
          if (mine !== listened || refused) return;
          const refusal = event.type === "error" && event.fatal && (event.code === "quota" || event.code === "account");
          if (refusal && event.code === "quota") limited = true;
          if (!refusal || rest.length === 0) {
            onEvent(event);
            return;
          }
          refused = true;
          console.warn(`[call] ${engineId}: ${event.message}, another account is tried`);
          if (!starting) void moveOn(event.code, rest);
        });
        starting = false;
        if (!refused) return ready;
        ready.stop();
        if (over()) return null;
      } catch {
        if (over()) return null;
        if (refused) continue;
        if (limited && problem?.code === "account") fail("quota");
        else if (!problem) fail("crashed");
        return null;
      }
    }
    return null;
  }
  const within = (read, fallback) => Promise.race([read, new Promise((resolve) => {
    after(HISTORY_MS, () => resolve(fallback));
  })]);
  const saidBefore = (missionId) => missionId ? within(readHistory(missionId), []) : Promise.resolve([]);
  const accountsOf = (held) => Promise.resolve(held.engine.accounts?.() ?? null).catch(() => null);
  function opener(held, onCall, history) {
    const { label: label2, backend, model } = thread.who();
    const agent = label2.replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
    return (id, listener) => held.engine.start({
      callId: onCall,
      account: id,
      language: getLocale(),
      microphone: held.microphone,
      output: held.output,
      brief: briefFor(agent),
      context: { history, facts: { agent, ...backend ? { backend } : {}, ...model ? { model } : {} } },
      signal: held.signal,
      onEvent: listener
    });
  }
  function goLive(ready, from) {
    session = ready;
    if (account && from && account !== from) host.told(t("accountSwitched", { from, to: account }));
    setState("live");
    for (const utterance of early.splice(0)) say(utterance);
    void readForms();
  }
  async function moveOn(code, rest) {
    const held = lease;
    const onCall = callId;
    if (over() || !held || !onCall) return;
    const from = account;
    listened += 1;
    try {
      session?.stop();
    } catch {
      console.warn("[call] the engine did not stop cleanly");
    }
    session = null;
    problem = null;
    person = null;
    voice = null;
    setState("reconnecting");
    const said = flushAll(transcript);
    apply2({ state: awaitAnswer(said.state, pending.size > 0), journal: said.journal });
    const [listed, history] = await Promise.all([within(accountsOf(held), null), saidBefore(thread.who().missionId)]);
    if (over()) return;
    const able = listed ? rest.filter(({ id }) => listed.some((one) => one.id === id && one.usable)) : rest;
    hear = createHearing(newTurnId);
    const ready = await connect(able, opener(held, onCall, history));
    if (over()) {
      ready?.stop();
      return;
    }
    if (!ready) {
      if (!problem) fail(limited ? "quota" : code);
      held.release();
      return;
    }
    goLive(ready, from);
  }
  async function run(held) {
    lease = held;
    held.onEnd((reason) => {
      if (reason === "microphone-lost") fail("unavailable", t("microphoneLost"));
      finish();
    });
    held.onPlayback(tellPlayback);
    paint();
    const { missionId } = thread.who();
    const history = saidBefore(missionId);
    const user = currentAccount2();
    const planned = accountsOf(held).then((listed) => planAccounts(listed, user ? chosenAccount(user, engine) : null));
    const opened = await openCall(engine, missionId);
    if (over()) {
      if (opened) closeCall(opened);
      return;
    }
    if (!opened) {
      fail("unavailable", t("notOpened"));
      held.release();
      return;
    }
    callId = opened;
    void watchCall(realtime, opened, { event: onDaemon, ended: daemonEnded }, watching.signal);
    document.addEventListener("visibilitychange", onVisibility);
    if (document.visibilityState === "hidden") tellHidden(opened, true);
    const now = thread.who().missionId;
    if (now && now !== missionId) tellConversation(opened, now);
    const said = await history;
    if (over()) return;
    hear = createHearing(newTurnId);
    const plan = await planned;
    if (over()) return;
    if (plan.gone && user) {
      chooseAccount(user, engine, null);
      host.told(t("accountGone", { account: plan.gone.label }));
    }
    const ready = await connect(plan.attempts, opener(held, opened, said));
    if (over()) {
      ready?.stop();
      return;
    }
    if (!ready) {
      held.release();
      return;
    }
    const idle = setInterval(tick, IDLE_TICK_MS);
    held.signal.addEventListener("abort", () => clearInterval(idle), { once: true });
    goLive(ready, plan.expected.label);
  }
  return {
    thread,
    state: () => state,
    turns: () => [...thread.waiting(), ...requests.waiting(), ...onScreen.visible],
    async open() {
      let held = null;
      try {
        held = await callHost.open({ engine: { pluginId, engineId } });
      } catch (error) {
        if (over()) return;
        const code = error instanceof CallOpenError ? error.code : "unavailable";
        const reason = code === "needs-setup" ? (await registered()?.availability())?.reason : void 0;
        host.failed(reason ?? t(`problem.${code}`));
      }
      if (!held || over()) {
        held?.release();
        finish();
        return;
      }
      await run(held);
    },
    cancel: finish,
    learn(who) {
      const given = thread.learn(who);
      const { missionId } = thread.who();
      if (given && callId && missionId) {
        tellConversation(callId, missionId);
        void readForms();
      }
      if (over()) return;
      if (given) host.viewChanged();
      paint();
    }
  };
}

// src/client/control.ts
var NONE = [];
function createCallControl(realtime) {
  const listeners = /* @__PURE__ */ new Set();
  const eventListeners = /* @__PURE__ */ new Set();
  let current = null;
  let last = null;
  let view = { engine: null, call: null };
  let turns = NONE;
  const publish2 = () => {
    for (const listener of [...listeners]) listener();
  };
  const viewChanged = () => {
    const state = current?.state() ?? null;
    const who = current?.thread.who();
    view = {
      engine: engine.current()?.label ?? null,
      call: state && who ? { state, missionId: who.missionId, draftKey: who.draftKey } : null
    };
    publish2();
  };
  const turnsChanged = () => {
    turns = current ? threadTurns(current.turns()) : NONE;
    publish2();
  };
  const engine = followEngine(() => viewChanged());
  const start = (who) => {
    if (current?.thread.is(who)) return;
    const chosen = engine.current();
    if (!chosen) {
      toast.error(t("noEngine"));
      return;
    }
    const user = currentAccount3();
    if (user && consentRequest(user, "voice", chosen)?.decision === "refused") {
      toast.error(t("refused", { engine: chosen.label }), {
        action: { label: t("openSettings"), onClick: () => {
          openSettingsFromAnywhere({ category: "interface", tab: "voice" });
        } }
      });
      return;
    }
    const mine = createSession(chosen, who, {
      viewChanged: () => {
        if (current === mine) viewChanged();
      },
      turnsChanged: () => {
        if (current === mine) turnsChanged();
      },
      event: (event) => {
        for (const listener of [...eventListeners]) listener(event);
      },
      failed: (message) => {
        toast.error(message);
      },
      told: (message) => {
        toast.info(message);
      },
      restart: start,
      over() {
        if (current !== mine) return;
        last = mine.thread;
        current = null;
        turns = NONE;
        viewChanged();
      }
    }, realtime);
    const take = () => {
      if (mine.state()) {
        current = mine;
        turnsChanged();
        viewChanged();
      }
    };
    if (!current) take();
    void mine.open();
    if (current !== mine) waitForTurn(mine, take);
  };
  const waitForTurn = (mine, take) => {
    const off = subscribe(() => {
      if (!mine.state()) off();
      else if (!current) {
        off();
        take();
      }
    });
  };
  const subscribe = (listener) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };
  return {
    control: {
      view: () => view,
      turns: () => turns,
      subscribe,
      onEvent(listener) {
        eventListeners.add(listener);
        return () => {
          eventListeners.delete(listener);
        };
      },
      start,
      stop() {
        if (callHost2.current()) hangUpCall();
        else current?.cancel();
      },
      update(who) {
        if (current?.thread.is(who)) current.learn(who);
        else if (last?.is(who)) last.learn(who);
      }
    },
    choiceChanged: () => engine.reread(),
    dispose() {
      engine.dispose();
      if (callHost2.current()) hangUpCall();
      current?.cancel();
      listeners.clear();
      eventListeners.clear();
    }
  };
}

// src/client/elsewhere.ts
import { beginCallQuiet } from "@timon/system";
var LIVE_FOR_MS = 2e4;
function followCallsElsewhere(realtime, begin = beginCallQuiet, liveForMs = LIVE_FOR_MS) {
  let end = null;
  let timer;
  const over = () => {
    clearTimeout(timer);
    end?.();
    end = null;
  };
  const off = realtime.subscribe("live", (payload) => {
    if (payload?.live !== true) {
      over();
      return;
    }
    end ??= begin();
    clearTimeout(timer);
    timer = setTimeout(over, liveForMs);
  });
  return () => {
    off();
    over();
  };
}

// src/client/settings.tsx
import { createElement as createElement2, useEffect, useId, useRef, useState } from "react";
import {
  callEngines as callEngines3,
  chooseAccount as chooseAccount2,
  chooseEngine,
  chosenAccount as chosenAccount2,
  chosenEngine as chosenEngine2,
  consentRequest as consentRequest2,
  currentAccount as currentAccount4,
  onAccountChange as onAccountChange2,
  subscribeCallConsent,
  subscribeCallEngines as subscribeCallEngines2
} from "@timon/system";
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SlotKeyed } from "@timon/ui";
var AUTO = "auto";
var PICKED = "account:";
var idOf = (ref) => `${ref.pluginId}/${ref.engineId}`;
function RowLabel({ label, status }) {
  return /* @__PURE__ */ createElement2("div", { className: "min-w-0" }, /* @__PURE__ */ createElement2("p", { className: "text-[13px] font-medium leading-snug" }, label), status && /* @__PURE__ */ createElement2("p", { role: "status", className: "mt-0.5 break-words text-[12px] leading-snug text-muted-foreground" }, status));
}
function accountInfo(accounts, choice, chosen) {
  if (!choice) {
    if (!accounts.some((account) => account.usable)) {
      const at = firstReopening(accounts);
      const status = at ? t("accountLimited", { when: whenText(at) }) : t("accountNone");
      return { status, hint: status };
    }
    const first = planAccounts(accounts, null).attempts[0];
    return { status: t("accountAutomatic", { account: first.label }), hint: t("accountAutoHint") };
  }
  if (!chosen) return { status: t("accountMissing"), hint: t("accountGone", { account: choice.label }) };
  if (chosen.usable) return { hint: t("accountChosenHint") };
  if (!chosen.reopensAt) return { status: t("accountOffline"), hint: t("accountUnavailable") };
  const when = whenText(chosen.reopensAt);
  return { status: t("accountLimited", { when }), hint: t("accountUntil", { when }) };
}
function AccountRow({ user, engine }) {
  const hintId = useId();
  const [accounts, setAccounts] = useState([]);
  const [, repaint] = useState(0);
  const latest = useRef(engine);
  latest.current = engine;
  const id = idOf(engine);
  useEffect(() => {
    let revision = 0;
    const read = () => {
      const current = ++revision;
      void latest.current.accounts({ forSettings: true }).then((listed) => {
        if (current === revision) setAccounts(listed ?? []);
      });
    };
    read();
    window.addEventListener(CHANGED, read);
    return () => {
      revision++;
      window.removeEventListener(CHANGED, read);
    };
  }, [id]);
  if (accounts.length < 2) return null;
  const choice = chosenAccount2(user, engine);
  const chosen = accounts.find((account) => account.id === choice?.id);
  const label = engine.accountProvider ? t("accountForCalls", { provider: engine.accountProvider }) : t("account");
  const { status, hint } = accountInfo(accounts, choice, chosen);
  const choose = (value) => {
    const picked = accounts.find((account) => PICKED + account.id === value);
    if (value !== AUTO && !picked) return;
    chooseAccount2(user, engine, picked ? { id: picked.id, label: picked.label } : null);
    repaint((n) => n + 1);
  };
  return /* @__PURE__ */ createElement2("div", { className: "flex flex-wrap items-center justify-between gap-3" }, /* @__PURE__ */ createElement2(RowLabel, { label, status }), /* @__PURE__ */ createElement2("span", { id: hintId, hidden: true }, hint), /* @__PURE__ */ createElement2(Select, { value: choice ? PICKED + choice.id : AUTO, onValueChange: choose }, /* @__PURE__ */ createElement2(SelectTrigger, { className: "h-7 w-40 max-w-full shrink-0 text-[12px]", "aria-label": label, "aria-describedby": hintId, title: hint }, /* @__PURE__ */ createElement2(SelectValue, null, chosen?.label ?? choice?.label ?? t("engineAuto"))), /* @__PURE__ */ createElement2(SelectContent, { className: "max-w-[calc(100vw-2rem)]" }, /* @__PURE__ */ createElement2(SelectItem, { value: AUTO }, t("engineAuto")), accounts.map((account) => /* @__PURE__ */ createElement2(SelectItem, { key: account.id, value: PICKED + account.id, className: "break-all" }, account.label, account.detail && account.detail !== account.label && /* @__PURE__ */ createElement2("span", { className: "opacity-75" }, " · ", account.detail))), choice && !chosen && /* @__PURE__ */ createElement2(SelectItem, { value: PICKED + choice.id, disabled: true }, choice.label))));
}
function settingsOf(choiceChanged) {
  return function CallSettings() {
    const [, repaint] = useState(0);
    useEffect(() => {
      const again = () => repaint((n) => n + 1);
      const offs = [subscribeCallEngines2(again), subscribeCallConsent(again), onAccountChange2(again)];
      return () => {
        for (const off of offs) off();
      };
    }, []);
    const user = currentAccount4();
    if (!user) return null;
    const engines = callEngines3("voice");
    const choice = chosenEngine2(user, "voice");
    const gone = choice && !engines.some((engine) => idOf(engine) === idOf(choice)) ? choice : null;
    const choose = (id) => {
      const engine = engines.find((one) => idOf(one) === id);
      if (id !== AUTO && !engine) return;
      chooseEngine(user, "voice", engine ? { pluginId: engine.pluginId, engineId: engine.engineId, label: engine.label } : null);
      repaint((n) => n + 1);
      choiceChanged();
    };
    return /* @__PURE__ */ createElement2("section", { className: "max-w-2xl" }, /* @__PURE__ */ createElement2("h3", { className: "text-[13px] font-semibold tracking-[-0.01em]" }, t("settingsTitle")), /* @__PURE__ */ createElement2("div", { className: "mt-2 space-y-4 rounded-xl bg-panel p-4" }, engines.length === 0 && !gone && /* @__PURE__ */ createElement2("p", { role: "status", className: "text-[13px] leading-snug text-muted-foreground" }, t("noEngine")), (engines.length > 1 || gone) && /* @__PURE__ */ createElement2("div", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ createElement2(RowLabel, { label: t("engine"), status: gone ? t("engineGone", { engine: gone.label }) : void 0 }), /* @__PURE__ */ createElement2(Select, { value: choice ? idOf(choice) : AUTO, onValueChange: choose }, /* @__PURE__ */ createElement2(SelectTrigger, { className: "h-7 w-40 max-w-[60%] shrink-0 text-[12px]", "aria-label": t("engine") }, /* @__PURE__ */ createElement2(SelectValue, null)), /* @__PURE__ */ createElement2(SelectContent, null, /* @__PURE__ */ createElement2(SelectItem, { value: AUTO }, t("engineAuto")), engines.map((engine) => /* @__PURE__ */ createElement2(SelectItem, { key: idOf(engine), value: idOf(engine) }, engine.label)), gone && /* @__PURE__ */ createElement2(SelectItem, { value: idOf(gone), disabled: true }, gone.label)))), engines.map((engine) => {
      const consent = consentRequest2(user, "voice", engine);
      return /* @__PURE__ */ createElement2("div", { key: idOf(engine), className: "space-y-4" }, engines.length > 1 && /* @__PURE__ */ createElement2("h4", { className: "text-[12px] font-medium text-muted-foreground" }, engine.label), /* @__PURE__ */ createElement2(SlotKeyed, { name: "voice.engine", entryKey: engine.engineId }), /* @__PURE__ */ createElement2(AccountRow, { key: user, user, engine }), consent && consent.decision !== "ask" && /* @__PURE__ */ createElement2("div", { className: "flex items-center justify-between gap-3" }, /* @__PURE__ */ createElement2(
        RowLabel,
        {
          label: t("consent"),
          status: t(consent.decision === "refused" ? "consentRefused" : "consentGranted", { engine: engine.label })
        }
      ), /* @__PURE__ */ createElement2(Button, { type: "button", variant: "outline", size: "sm", className: "h-7 shrink-0 text-[12px]", onClick: () => {
        consent.decide(null);
      } }, t("consentAgain"))));
    })));
  };
}

// src/client.tsx
var PLUGIN = "call";
function apply(ctx) {
  ctx.effect(() => installPackageStyles(PLUGIN, styles_default));
  registerDefaultOccupant(ctx, "call.bubble", scopedToPackage(PLUGIN, CallBubble), { bubble: { frame: "none" } });
  ctx.effect(() => followCallsElsewhere(ctx.realtime));
  ctx.effect(() => {
    const { control, choiceChanged, dispose } = createCallControl(ctx.realtime);
    const leave = registerCallControl(control);
    ctx.slots.register({ slot: "settings.voice", key: PLUGIN }, scopedToPackage(PLUGIN, settingsOf(choiceChanged)));
    return () => {
      leave();
      dispose();
    };
  });
}
export {
  apply
};
