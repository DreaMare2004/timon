// Lending a tab from a conversation: explicit, one tab at a time, revocable, with its approval cards.
import { createLendController } from '../lend/controller.js';
import { siteOf } from '../lend/policy.js';
import { domainOf } from '../page.js';
import * as api from '../api.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { el } from './dom.js';
import { createHistorySection } from './history.js';
import { createLiveView } from './live.js';
import { state } from './state.js';
import { haloMascotData } from '../mascot/draw.js';
import { mascotLookOf } from '../mascot/look.js';

/**
 * Builds the lend controls of a thread (`onAsk(open)` tells when an approval card opens or closes, `onChange()` when the lent tabs change): the chips of what is lent, the button, and the controller
 * (which is also registered in `state.lendCtl` so leaving the view ends the lend).
 */
export function createLendSection({ agent, thread, note, onAsk, onChange }) {
  const chips = el('div', { class: 'chips', hidden: '' });
  chips.hidden = true;
  let ctl;
  const history = createHistorySection({ agent, thread, note, getCtl: () => ctl });
  const live = createLiveView({ agent, ctl: { ids: () => ctl.ids(), frame: (id) => ctl.frame(id), isPaused: (id) => ctl.isPaused(id), takeOver: (id) => ctl.takeOver(id), resume: (id) => ctl.resume(id), revoke: (id) => ctl.revoke(id) } });
  const button = el('button', { type: 'button', class: 'btn tool', id: 'lend' }, icon('tab'), t('lendTab'));
  const bgButton = el('button', { type: 'button', class: 'btn tool', id: 'lend-bg' }, icon('eye'), t('lendBackground'));
  ctl = state.lendCtl = createLendController({
    agent: agent.name,
    api: { presence: (body) => api.postPresence(state.conn, body), result: (body) => api.postResult(state.conn, body) },
    ui: { ask: askApproval, changed: paint, journal: (entry) => { history.onChange(entry); live.onJournal(entry); }, activity: live.onActivity },
    // The agent's small mascot, drawn in the halo of the lent tab near where it acts.
    mascot: haloMascotData(mascotLookOf(agent)) ?? undefined,
  });
  function paint() {
    const rows = ctl.ids().map((id) => {
      const info = ctl.info(id);
      return el('div', { class: 'chip lent' }, icon('tab'),
        el('span', { class: 'chip-label' }, el('strong', {}, info?.title || domainOf(info?.url ?? '')), el('span', {}, t('lentTo', agent.name))),
        el('button', { type: 'button', class: 'btn small', onclick: () => ctl.revoke(id) }, t('stopLending')));
    });
    chips.replaceChildren(...rows);
    chips.hidden = !rows.length;
    button.classList.toggle('on', rows.length > 0);
    live.sync(ctl.ids());
    onChange?.();
  }
  // The card the person answers: once (this turn), always (this site), or no. Silence is a refusal (policy.js).
  function askApproval(site, reason, { always }) {
    return new Promise((resolve) => {
      const done = (answer) => { card.remove(); onAsk?.(false); resolve(answer); };
      const card = el('div', { class: 'approval', role: 'alertdialog' },
        el('div', { class: 'ask' }, icon('shield'), el('div', {}, t(`approve_${reason}`, agent.name, new URL(site).host))),
        el('div', { class: 'actions' },
          el('button', { type: 'button', class: 'btn primary small', onclick: () => done('once') }, t('allowOnce')),
          ...(always ? [el('button', { type: 'button', class: 'btn small', onclick: () => done('always') }, t('allowAlways'))] : []),
          el('button', { type: 'button', class: 'btn ghost small', onclick: () => done('deny') }, t('deny'))));
      thread.append(card);
      onAsk?.(true);
      thread.scrollTop = thread.scrollHeight;
    });
  }
  button.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
    if (!tab || !siteOf(tab.url ?? '')) return note(t('lendRefused'));
    if (ctl.ids().includes(tab.id)) return;
    await ctl.lend(tab);
  });
  bgButton.addEventListener('click', async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }).catch(() => []);
    if (!tab || !siteOf(tab.url ?? '')) return note(t('lendRefused'));
    const copy = await ctl.lendBackground(tab);
    if (!copy) return note(t('liveOpenFailed'));
    live.add(copy.id);
  });
  return { chips, button, bgButton, live: live.root, ctl, history: history.button };
}
