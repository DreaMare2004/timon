// The selection bubble. Registered on a site only when the person turned it on there (src/ask/sites.js), it does
// nothing until they select text: then a small Timon button appears next to the selection. Only what they select is
// read; the text leaves the page when they press Ask, and goes to the background script, which holds the token (this
// script never sees it). Everything is drawn in a closed shadow root, from nodes and text, never from markup.
(function () {
  'use strict';
  var logic = TimonBubbleLogic;
  var QUICK = ['explain', 'summarize', 'translate', 'reply'];
  var msg = function (key, sub) { return chrome.i18n.getMessage(key, sub) || key; };
  if (window.__timonBubble) return;
  window.__timonBubble = true;

  var host = null;
  var shadow = null;
  var systemDark = function () { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); };
  var scheme = function () { return logic.resolveScheme(state.config && state.config.appearance, systemDark()); };
  var mascots = null;
  var state = { text: '', anchor: null, agent: null, agents: [], recents: [], port: null, mission: null, config: null };

  // The Timon tokens of src/theme.css (a copy: a shadow root takes no stylesheet of the page or of the panel), dark
  // first, light when the card is told so. Colours are HSL triples used as hsl(var(--token) / alpha), as in theme.css.
  // Everything is scoped to the shadow root, and `all:initial` on the host keeps the page's inherited styles out.
  var FAMILY = 'Timon Inter';
  var CSS = [
    ':host{all:initial;position:fixed;top:0;left:0;width:0;height:0}', // out of the page's flow: the bubble never moves the page
    '.stage{--font:"' + FAMILY + '",Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;',
    '--surface-2:270 12% 16%;--surface-3:271 11% 18.5%;--surface-4:272 10% 22%;--fg:30 50% 93.7%;--muted-fg:20 15% 69%;',
    '--primary:24 90% 77.3%;--primary-fg:266 15% 10.5%;--border:268 10% 25.5%;--destructive:0 64% 68%;',
    '--shadow:0 6px 18px -6px hsl(266 40% 2% / .62),0 2px 6px -2px hsl(266 40% 2% / .42);color-scheme:dark}',
    '.stage[data-theme=light]{--surface-2:33 30% 91.4%;--surface-3:35 40% 98.8%;--surface-4:32 30% 88.4%;--fg:345 12% 13%;--muted-fg:18 10% 30%;',
    '--primary:21 48% 47.8%;--primary-fg:30 60% 97.5%;--border:30 24% 81.5%;--destructive:4 62% 45%;',
    '--shadow:0 6px 18px -6px hsl(15 30% 20% / .14),0 2px 6px -2px hsl(15 30% 20% / .08);color-scheme:light}',
    '*{box-sizing:border-box;font-family:var(--font);letter-spacing:normal;text-transform:none}',
    'button{font:inherit;line-height:1.2;margin:0}',
    '.dot{position:fixed;width:32px;height:32px;border-radius:50%;border:0;cursor:pointer;background:hsl(var(--primary));color:hsl(var(--primary-fg));box-shadow:var(--shadow);display:flex;align-items:center;justify-content:center;padding:0;transition:transform .12s}',
    '.dot:hover{transform:scale(1.08)}',
    '.dot:focus-visible,.chip:focus-visible,.primary:focus-visible,.link:focus-visible,.agents button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid hsl(var(--primary));outline-offset:2px}',
    '.dot svg{width:18px;height:18px}',
    '.card{position:fixed;width:340px;max-height:70vh;overflow:auto;background:hsl(var(--surface-3));color:hsl(var(--fg));border:1px solid hsl(var(--border));border-radius:14px;box-shadow:var(--shadow);padding:12px;font-size:13px;line-height:1.45;display:flex;flex-direction:column;gap:8px;scrollbar-width:thin;scrollbar-color:hsl(var(--primary) / .35) transparent}',
    '.snippet{background:hsl(var(--surface-2));border-radius:8px;padding:6px 8px;max-height:56px;overflow:hidden;color:hsl(var(--muted-fg))}',
    '.row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.chip{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:4px 10px;background:hsl(var(--surface-4));color:hsl(var(--fg));cursor:pointer;font-size:12px}',
    '.chip:hover{background:hsl(var(--primary) / .22)}',
    '.chip.who{padding:2px 10px 2px 3px}',
    '.chip.who.none{padding:4px 10px}',
    'input,textarea{width:100%;border:1px solid hsl(var(--border));border-radius:10px;padding:6px 8px;font-size:13px;resize:none;background:hsl(var(--surface-2));color:hsl(var(--fg))}',
    'input::placeholder,textarea::placeholder{color:hsl(var(--muted-fg))}',
    '.primary{border:0;border-radius:10px;padding:6px 14px;background:hsl(var(--primary));color:hsl(var(--primary-fg));cursor:pointer;font-size:13px;font-weight:600}',
    '.primary:hover{filter:brightness(1.06)}',
    '.primary[disabled]{opacity:.5;cursor:default}',
    '.link{border:0;background:none;color:hsl(var(--primary));cursor:pointer;font-size:12px;padding:4px}',
    '.reply{white-space:pre-wrap;background:hsl(var(--surface-2));border-radius:8px;padding:8px;max-height:260px;overflow:auto;user-select:text}',
    '.err{color:hsl(var(--destructive))}',
    '[hidden]{display:none!important}',
    '.agents{display:flex;flex-direction:column;gap:2px;max-height:150px;overflow:auto;scrollbar-width:thin}',
    '.agents button{display:flex;align-items:center;gap:8px;text-align:left;border:0;background:none;padding:3px 6px;border-radius:8px;cursor:pointer;color:inherit;font-size:13px}',
    '.agents button:hover{background:hsl(var(--primary) / .16)}',
    '.agents button[aria-current=true]{background:hsl(var(--primary) / .24)}',
    '.eyebrow{font-size:11px;color:hsl(var(--muted-fg));text-transform:uppercase;letter-spacing:.04em}',
    '.head{display:inline-flex;align-items:center;justify-content:center;flex:none;width:22px;height:22px;border-radius:50%;overflow:hidden}',
    '.head.disc{background:var(--agent,hsl(var(--surface-4)));color:hsl(var(--fg));font-size:11px;font-weight:600}',
    '.head svg{width:100%;height:100%;display:block}',
  ].join('');

  var svgNS = 'http://www.w3.org/2000/svg';
  function mark() {
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(svgNS, 'path');
    path.setAttribute('d', 'M5 6h14M12 6v13');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '3');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('fill', 'none');
    svg.appendChild(path);
    return svg;
  }

  function node(tag, props, children) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'class') n.className = props[k];
      else if (k === 'text') n.textContent = props[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), props[k]);
      else n.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { if (c) n.appendChild(c); });
    return n;
  }

  var asset = function (path) { return chrome.runtime.getURL(path); };

  // The mascot code is the panel's own (src/mascot/), loaded on demand: a content script cannot import a module
  // statically, and the files are exposed to web pages through
  // web_accessible_resources (those two paths only). use_dynamic_url is not set: Chrome then refuses this dynamic import.
  function loadMascots() {
    if (!mascots) {
      mascots = Promise.all([import(asset('src/mascot/draw.js')), import(asset('src/mascot/look.js'))])
        .then(function (m) { return { draw: m[0], look: m[1] }; })
        .catch(function () { return null; });
    }
    return mascots;
  }

  // Inter, under a name only this card uses, so the page never sees a change. A shadow root cannot hold its own
  // @font-face, hence the document's font set; read as bytes here, so the page's content security policy is not asked.
  function loadFont() {
    if (window.__timonBubbleFont) return;
    window.__timonBubbleFont = true;
    fetch(asset('fonts/InterVariable.woff2')).then(function (r) { return r.arrayBuffer(); })
      .then(function (bytes) { var face = new FontFace(FAMILY, bytes, { weight: '100 900' }); return face.load(); })
      .then(function (face) { document.fonts.add(face); })
      .catch(function () { /* the system font stands in */ });
  }

  /** An agent's head: its colour disc with its emoji or initial at once, its mascot once the drawing code is loaded. */
  function head(agent) {
    var color = agent && /^#[0-9a-f]{3,8}$/i.test(agent.color || '') ? agent.color : null;
    var el = node('span', { class: 'head disc', 'aria-hidden': 'true', text: agent ? (agent.emoji || agent.name.slice(0, 1).toUpperCase()) : '' });
    if (color) el.style.setProperty('--agent', color);
    if (agent) {
      loadMascots().then(function (m) {
        var look = m && m.look.mascotLookOf(agent);
        if (look) { el.className = 'head'; el.replaceChildren(m.draw.createMascot({ look: look, size: 22, shadow: false }).node); }
      });
    }
    return el;
  }

  function ensureHost() {
    if (host && host.isConnected) return;
    host = document.createElement('timon-selection-bubble');
    shadow = host.attachShadow({ mode: 'closed' });
    // A constructed sheet is not blocked by the page's content security policy, which an inline <style> could be.
    try {
      var sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      shadow.adoptedStyleSheets = [sheet];
    } catch (e) {
      shadow.appendChild(node('style', { text: CSS }));
    }
    shadow.appendChild(node('div', { class: 'stage', 'data-theme': scheme() }));
    // The selection is read on mouseup: a click inside the bubble must not end it.
    host.addEventListener('mouseup', function (e) { e.stopPropagation(); });
    document.documentElement.appendChild(host);
  }

  function stage() {
    ensureHost();
    var el = shadow.querySelector('.stage');
    el.setAttribute('data-theme', scheme()); // the choice may have changed since the card was last shown
    return el;
  }

  function close() {
    if (state.port) { try { state.port.disconnect(); } catch (e) { /* already closed */ } state.port = null; }
    state.mission = null;
    if (host) host.remove();
    host = null;
  }

  function describeChain(el) {
    var chain = [];
    for (var cur = el, i = 0; cur && cur.nodeType === 1 && i < 12; cur = cur.parentElement, i++) chain.push(logic.describe(cur));
    return chain;
  }

  // What the selection is and where it lives, decided BEFORE any text is read: a secret field is never read.
  function readSelection(allowFields) {
    var sel = window.getSelection();
    var active = document.activeElement;
    var activeChain = describeChain(active);
    var inField = activeChain.slice(0, 1).some(function (d) { return d && (d.tag === 'input' || d.tag === 'textarea'); });
    var anchor = sel && sel.anchorNode ? (sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement) : null;
    var chain = describeChain(anchor).concat(inField ? activeChain : []);
    var where = logic.whereSelected(chain, allowFields);
    if (where === 'never') return null;
    var raw = '';
    var rect = null;
    if (inField && where === 'field') {
      raw = String(active.value || '').slice(active.selectionStart || 0, active.selectionEnd || 0);
      var box = active.getBoundingClientRect();
      rect = { left: box.left, right: box.right, top: box.top, bottom: box.bottom };
    } else if (sel && sel.rangeCount && !sel.isCollapsed) {
      var range = sel.getRangeAt(0);
      // A selection that sweeps over a secret field (select all) is not read at all.
      var swept = range.commonAncestorContainer.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer.parentElement;
      var fields = swept ? swept.querySelectorAll('input,textarea,select,[contenteditable]') : [];
      for (var i = 0; i < fields.length && i < 300; i++) {
        if (range.intersectsNode(fields[i]) && logic.isSensitive(logic.describe(fields[i]))) return null;
      }
      raw = sel.toString();
      var r = range.getBoundingClientRect();
      rect = { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
    }
    var text = logic.acceptText(raw);
    return text && rect ? { text: text, rect: rect } : null;
  }

  function ask(message) {
    return new Promise(function (resolve) {
      chrome.runtime.sendMessage(message, function (res) { resolve(chrome.runtime.lastError ? null : res); });
    });
  }

  function showDot(sel) {
    var pos = logic.place(sel.rect, { width: window.innerWidth, height: window.innerHeight }, { width: 30, height: 30 });
    state.text = sel.text;
    state.anchor = pos;
    var dot = node('button', { class: 'dot', type: 'button', title: msg('bubbleAsk'), 'aria-label': msg('bubbleAsk'), onclick: openCard }, [mark()]);
    dot.style.left = pos.left + 'px';
    dot.style.top = pos.top + 'px';
    stage().replaceChildren(dot);
  }

  function openCard() {
    var snippet = state.text.length > 160 ? state.text.slice(0, 160) + '…' : state.text;
    var body = node('div', { class: 'card', role: 'dialog', 'aria-label': msg('bubbleAsk') });
    var pos = logic.placeCard(state.anchor, { width: window.innerWidth, height: window.innerHeight }, { width: 340, height: 300 });
    body.style.left = pos.left + 'px';
    body.style.top = pos.top + 'px';
    var picked = node('div', { class: 'row' });
    var picker = node('div', { class: 'agents' });
    var free = node('textarea', { rows: '2', placeholder: msg('bubbleFree') });
    var send = node('button', { class: 'primary', type: 'button', text: msg('send') });
    var result = node('div', { class: 'reply', hidden: '', 'aria-live': 'polite' });
    result.hidden = true;
    var actions = node('div', { class: 'row' });
    var openBtn = node('button', { class: 'link', type: 'button', text: msg('bubbleOpenPanel'), hidden: '' });
    openBtn.hidden = true;

    function paintAgent() {
      var toggle = function () { picker.hidden = !picker.hidden; };
      picked.replaceChildren(
        node('span', { class: 'eyebrow', text: msg('bubbleAgent') }),
        state.agent
          ? node('button', { class: 'chip who', type: 'button', 'aria-expanded': String(!picker.hidden), onclick: toggle }, [head(state.agent), node('span', { text: state.agent.name })])
          : node('button', { class: 'chip who none', type: 'button', text: msg('askPickAgent'), onclick: toggle }));
    }
    function paintPicker(query) {
      var q = String(query || '').toLowerCase();
      var names = state.agents.filter(function (a) { return !q || a.name.toLowerCase().indexOf(q) !== -1; });
      var recent = q ? [] : state.recents.map(function (n) { return state.agents.find(function (a) { return a.name === n; }); }).filter(Boolean);
      var rest = q ? names : names.filter(function (a) { return recent.indexOf(a) === -1; });
      var rows = [];
      if (recent.length) rows.push(node('div', { class: 'eyebrow', text: msg('askRecent') }));
      recent.concat(recent.length && rest.length ? [null] : [], rest).forEach(function (a) {
        if (a === null) { rows.push(node('div', { class: 'eyebrow', text: msg('askAllAgents') })); return; }
        rows.push(node('button', { type: 'button', 'aria-current': String(!!state.agent && state.agent.name === a.name), onclick: function () { state.agent = a; picker.hidden = true; paintAgent(); } }, [head(a), node('span', { text: a.name })]));
      });
      picker.replaceChildren.apply(picker, [node('input', { type: 'search', placeholder: msg('searchAgents'), 'aria-label': msg('searchAgents'), oninput: function (e) { paintPicker(e.target.value); } })].concat(rows));
      var field = picker.querySelector('input');
      if (field) field.value = query || '';
    }

    function run(action) {
      var text = free.value.trim();
      if (!state.agent) { picker.hidden = false; return; }
      if (action === 'free' && !text) { free.focus(); return; }
      send.disabled = true;
      actions.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      result.hidden = false;
      result.className = 'reply';
      result.textContent = msg('bubbleSending', state.agent.name);
      var port = chrome.runtime.connect({ name: 'timon-bubble-ask' });
      state.port = port;
      port.onMessage.addListener(function (m) {
        if (m.type === 'reply') { result.className = 'reply'; result.textContent = m.text; }
        if (m.type === 'started') { state.mission = m.mission; }
        if (m.type === 'done') { openBtn.hidden = false; send.disabled = false; actions.querySelectorAll('button').forEach(function (b) { b.disabled = false; }); }
        if (m.type === 'error') {
          result.className = 'reply err';
          result.textContent = msg(m.reason === 'unreachable' ? 'daemonUnreachable' : m.reason === 'unauthorized' ? 'bubbleNotConnected' : 'bubbleFailed');
          send.disabled = false;
          actions.querySelectorAll('button').forEach(function (b) { b.disabled = false; });
        }
      });
      port.postMessage({ agent: state.agent.name, action: action, free: text, text: state.text, url: location.href, title: document.title });
    }

    QUICK.forEach(function (a) {
      actions.appendChild(node('button', { class: 'chip', type: 'button', text: msg('quickLabel_' + a), onclick: function () { run(a); } }));
    });
    send.addEventListener('click', function () { run('free'); });
    openBtn.addEventListener('click', function () {
      if (state.mission && state.agent) ask({ type: 'bubble-open', agent: state.agent.name, mission: state.mission });
    });
    body.append(
      node('div', { class: 'snippet', text: snippet }), picked, picker, actions, free,
      node('div', { class: 'row' }, [send, openBtn, node('button', { class: 'link', type: 'button', text: msg('bubbleClose'), onclick: close })]), result);
    picker.hidden = true;
    loadFont();
    stage().replaceChildren(body);
    paintAgent();
    paintPicker('');
    ask({ type: 'bubble-agents' }).then(function (res) {
      if (!res || !res.ok) {
        result.hidden = false;
        result.className = 'reply err';
        result.textContent = msg(res && res.reason === 'unreachable' ? 'daemonUnreachable' : 'bubbleNotConnected');
        return;
      }
      state.agents = res.agents;
      state.recents = res.recents;
      // The agent spoken to last (here or in the panel) is already chosen; the recent ones head the list.
      state.agent = res.agents.find(function (a) { return a.name === res.current; }) || null;
      paintAgent();
      paintPicker('');
      if (!state.agent) picker.hidden = false;
    });
  }

  // A selection is read when the person lets go of the mouse or the keyboard, never while it moves.
  function onSettled(e) {
    if (host && e.composedPath && e.composedPath().indexOf(host) !== -1) return;
    setTimeout(function () {
      ask({ type: 'bubble-config' }).then(function (config) {
        if (!config || !config.enabled) { if (config && config.enabled === false) close(); return; }
        state.config = config;
        var sel = readSelection(config.inputs === true);
        if (!sel) { close(); return; }
        showDot(sel);
      });
    }, 10);
  }

  // An open card follows the look as it changes: the person's choice in the panel, or the system's scheme.
  function restyle() { if (host && shadow) { var el = shadow.querySelector('.stage'); if (el) el.setAttribute('data-theme', scheme()); } }
  try { window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', restyle); } catch (e) { /* no media queries */ }
  try {
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== 'local' || !changes['timon.appearance'] || !state.config) return;
      state.config.appearance = changes['timon.appearance'].newValue;
      restyle();
    });
  } catch (e) { /* storage is not reachable from this page */ }

  document.addEventListener('mouseup', onSettled, true);
  document.addEventListener('keyup', function (e) { if (e.shiftKey || e.key === 'Shift' || e.key.indexOf('Arrow') === 0) onSettled(e); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); }, true);
  // Clicking elsewhere with nothing selected puts the bubble away.
  document.addEventListener('mousedown', function (e) {
    if (host && e.composedPath().indexOf(host) === -1) close();
  }, true);
})();
