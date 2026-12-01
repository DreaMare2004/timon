// Seeing the agent work: a live thumbnail of a lent tab that is not on screen, with the agent's mascot and its last
// action, buttons to take the tab back or stop, and a Picture-in-Picture pop-out when the browser has it.
// The pictures are captured by the panel through the debugger, shown here, and never kept or sent anywhere.
import { createSampler } from '../lend/live.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el } from './dom.js';
import { liveAvatar } from './frame.js';
import { describe } from './history.js';

const ACT_MS = 3_500;

/** documentPictureInPicture exists only in recent Chrome, and only for a click. */
export const canPopOut = () => typeof globalThis.documentPictureInPicture?.requestWindow === 'function';

/**
 * `ctl`: the lend controller. Returns { root, add(tabId), sync(ids), onActivity(command), onJournal(entry), dispose() }.
 * `root` holds one card per tab in the background; `sync` drops the cards of tabs that are no longer lent.
 */
export function createLiveView({ agent, ctl }) {
  const root = el('div', { class: 'live-list' });
  const live = new Map(); // tabId -> built card
  let pip = null; // { win, tabId }

  function sheetsOf(doc) {
    // The pop-out is another document: it needs the same style sheets and theme.
    for (const link of doc.querySelectorAll('link[rel="stylesheet"]')) pip.win.document.head.append(link.cloneNode(true));
    pip.win.document.documentElement.className = doc.documentElement.className;
  }

  function build(tabId) {
    const head = liveAvatar(agent, 'sm', { live: true });
    const img = el('img', { class: 'live-frame', alt: t('liveFrameAlt'), hidden: '' });
    img.hidden = true;
    const waiting = el('div', { class: 'live-wait' }, t('liveWaiting'));
    const action = el('div', { class: 'live-action' }, t('liveNoAction'));
    const status = el('div', { class: 'live-status', role: 'status', hidden: '' });
    status.hidden = true;
    let actTimer = null;
    const card = el('div', { class: 'live-card', 'data-tab': String(tabId) });

    const say = (text) => { status.textContent = text ?? ''; status.hidden = !text; };
    const sampler = createSampler({
      capture: () => ctl.frame(tabId),
      isLive: () => ctl.ids().includes(tabId) && !ctl.isPaused(tabId),
      // Nobody looks at a hidden panel: no picture is taken for it (a pop-out is always looked at).
      canCapture: () => document.visibilityState === 'visible' || !!pip,
      onFrame: (data) => { img.src = `data:image/jpeg;base64,${data}`; img.hidden = false; waiting.hidden = true; },
      onStop: (reason) => { if (reason !== 'ended') say(t({ idle: 'liveIdle', limit: 'liveLimit', failed: 'liveFailed' }[reason])); paint(); },
    });

    const takeOver = el('button', { type: 'button', class: 'btn small', id: 'live-takeover', onclick: async () => { await ctl.takeOver(tabId); sampler.stop(); say(t('liveTaken', agent.name)); head.setState('idle'); paint(); } }, icon('hand'), t('liveTakeOver'));
    const resume = el('button', { type: 'button', class: 'btn primary small', id: 'live-resume', onclick: () => { ctl.resume(tabId); say(''); sampler.start(); paint(); } }, t('liveResume', agent.name));
    const again = el('button', { type: 'button', class: 'btn small', id: 'live-again', onclick: () => { say(''); sampler.start(); paint(); } }, t('liveShow'));
    const stop = el('button', { type: 'button', class: 'btn small danger', id: 'live-stop', onclick: () => ctl.revoke(tabId) }, icon('stop'), t('liveStop'));
    const popBtn = el('button', { type: 'button', class: 'btn small', id: 'live-pip', onclick: () => togglePip(tabId) }, icon('pip'), t('livePopOut'));
    if (!canPopOut()) popBtn.hidden = true;
    const buttons = el('div', { class: 'actions' });
    function paint() {
      const taken = ctl.isPaused(tabId);
      const dormant = !taken && !sampler.isRunning();
      takeOver.hidden = taken;
      resume.hidden = !taken;
      again.hidden = !dormant;
      buttons.replaceChildren(...[takeOver, resume, again, popBtn, stop].filter((b) => !b.hidden));
      popBtn.lastChild.textContent = pip?.tabId === tabId ? t('livePopIn') : t('livePopOut');
    }

    card.append(
      el('div', { class: 'live-head' }, head.node, el('strong', {}, t('liveTitle', agent.name))),
      el('div', { class: 'live-screen' }, waiting, img),
      action, status, buttons,
      el('div', { class: 'sheet-note' }, t('livePrivacy')));
    paint();
    sampler.start();

    return {
      card, sampler, paint,
      // The agent acts: its mascot works for a moment, and the picture follows at full rate.
      activity() { head.setState('working'); clearTimeout(actTimer); actTimer = setTimeout(() => head.setState('idle'), ACT_MS); sampler.poke(); if (sampler.isRunning()) { say(''); paint(); } },
      step(entry) { action.textContent = t('liveLast', describe(entry)); },
      dispose() { clearTimeout(actTimer); sampler.stop(); },
    };
  }

  async function togglePip(tabId) {
    if (pip) {
      const was = pip.tabId;
      pip.win.close();
      if (was === tabId) return;
    }
    const entry = live.get(tabId);
    if (!entry || !canPopOut()) return;
    try {
      const win = await globalThis.documentPictureInPicture.requestWindow({ width: 360, height: 360 });
      pip = { win, tabId };
      sheetsOf(document);
      win.document.body.classList.add('pip');
      win.document.body.append(entry.card);
      entry.paint();
      // Closing the pop-out brings the card back into the panel.
      win.addEventListener('pagehide', () => {
        if (pip?.win !== win) return;
        pip = null;
        if (live.get(tabId)) { root.append(live.get(tabId).card); live.get(tabId).paint(); }
      });
    } catch { pip = null; }
  }

  return {
    root,
    /** Starts the live view of a tab lent in the background. */
    add(tabId) {
      if (live.has(tabId)) return;
      const entry = build(tabId);
      live.set(tabId, entry);
      root.append(entry.card);
    },
    /** Drops the cards of tabs that are no longer lent (and the pop-out with them). */
    sync(ids) {
      for (const [tabId, entry] of live) {
        if (ids.includes(tabId)) continue;
        entry.dispose();
        entry.card.remove();
        live.delete(tabId);
        if (pip?.tabId === tabId) pip.win.close();
      }
    },
    onActivity(command) { live.get(command?.tab)?.activity(); },
    onJournal(entry) { if (entry) live.get(entry.tab)?.step(entry); },
    dispose() { this.sync([]); },
  };
}
