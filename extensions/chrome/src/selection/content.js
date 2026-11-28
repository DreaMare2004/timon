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
  var state = { text: '', anchor: null, agent: null, agents: [], recents: [], port: null, mission: null, config: null };

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}',
    '.dot{position:fixed;width:30px;height:30px;border-radius:50%;border:0;cursor:pointer;background:#1f6feb;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;padding:0}',
    '.dot:hover{transform:scale(1.08)}',
    '.dot svg{width:18px;height:18px}',
    '.card{position:fixed;width:340px;max-height:70vh;overflow:auto;background:#fff;color:#1b1f24;border-radius:14px;box-shadow:0 8px 32px rgba(0,0,0,.28);padding:12px;font-size:13px;line-height:1.45;display:flex;flex-direction:column;gap:8px}',
    '@media (prefers-color-scheme:dark){.card{background:#22262b;color:#e8eaed}.snippet{background:#2c3137}input,textarea{background:#2c3137;color:inherit}.chip{background:#2c3137;color:inherit}.reply{background:#2c3137}}',
    '.snippet{background:#f1f3f5;border-radius:8px;padding:6px 8px;max-height:56px;overflow:hidden;color:inherit;opacity:.85}',
    '.row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.chip{border:0;border-radius:999px;padding:4px 10px;background:#eef1f4;color:#1b1f24;cursor:pointer;font-size:12px}',
    '.chip[aria-pressed=true]{background:#1f6feb;color:#fff}',
    'input,textarea{width:100%;border:1px solid rgba(128,128,128,.35);border-radius:8px;padding:6px 8px;font-size:13px;resize:none}',
    '.primary{border:0;border-radius:8px;padding:6px 12px;background:#1f6feb;color:#fff;cursor:pointer;font-size:13px}',
    '.primary[disabled]{opacity:.5;cursor:default}',
    '.link{border:0;background:none;color:#1f6feb;cursor:pointer;font-size:12px;padding:4px}',
    '.reply{white-space:pre-wrap;background:#f1f3f5;border-radius:8px;padding:8px;max-height:260px;overflow:auto;user-select:text}',
    '.err{color:#c62828}',
    '[hidden]{display:none!important}',
    '.agents{display:flex;flex-direction:column;gap:2px;max-height:130px;overflow:auto}',
    '.agents button{text-align:left;border:0;background:none;padding:4px 6px;border-radius:6px;cursor:pointer;color:inherit;font-size:13px}',
    '.agents button:hover{background:rgba(128,128,128,.18)}',
    '.eyebrow{font-size:11px;opacity:.6;text-transform:uppercase;letter-spacing:.04em}',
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
    shadow.appendChild(node('div', { class: 'stage' }));
    // The selection is read on mouseup: a click inside the bubble must not end it.
    host.addEventListener('mouseup', function (e) { e.stopPropagation(); });
    document.documentElement.appendChild(host);
  }

  function stage() { ensureHost(); return shadow.querySelector('.stage'); }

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
      picked.replaceChildren(
        node('span', { class: 'eyebrow', text: msg('bubbleAgent') }),
        node('button', { class: 'chip', type: 'button', text: state.agent ? state.agent.name : msg('askPickAgent'), onclick: function () { picker.hidden = !picker.hidden; } }));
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
        rows.push(node('button', { type: 'button', text: a.name, onclick: function () { state.agent = a; picker.hidden = true; paintAgent(); } }));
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
      state.agent = res.agents.find(function (a) { return a.name === res.recents[0]; }) || (res.agents.length === 1 ? res.agents[0] : null);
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

  document.addEventListener('mouseup', onSettled, true);
  document.addEventListener('keyup', function (e) { if (e.shiftKey || e.key === 'Shift' || e.key.indexOf('Arrow') === 0) onSettled(e); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); }, true);
  // Clicking elsewhere with nothing selected puts the bubble away.
  document.addEventListener('mousedown', function (e) {
    if (host && e.composedPath().indexOf(host) === -1) close();
  }, true);
})();
