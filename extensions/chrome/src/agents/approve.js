// The small window that asks the person before an agent opens a new site: allow this site / only this time / refuse.
// The service worker opens it and waits for the answer; a closed window, or two minutes of silence, is a refusal.
import { t } from '../i18n.js';

const MESSAGE = 'timon.agents.decision';

/** Service worker: shows the window and resolves 'always' | 'once' | 'deny' | 'closed'. Several windows may wait at once. */
export function createApprovalWindow({ chromeApi = chrome, timeoutMs = 100_000, newId = () => crypto.randomUUID() } = {}) {
  const waiting = new Map(); // request id -> resolve

  chromeApi.runtime.onMessage.addListener((message, sender) => {
    if (sender.id !== chromeApi.runtime.id || message?.type !== MESSAGE || !waiting.has(message.request)) return false;
    waiting.get(message.request)(['always', 'once', 'deny'].includes(message.answer) ? message.answer : 'deny');
    return false;
  });

  return async function ask({ agent, site, url }) {
    const request = newId();
    const page = `${chromeApi.runtime.getURL('src/agents/approve.html')}?${new URLSearchParams({ request, agent, site, url: String(url).slice(0, 500) })}`;
    const win = await chromeApi.windows.create({ url: page, type: 'popup', width: 480, height: 360, focused: true });
    let closed;
    let timer;
    const answer = await new Promise((resolve) => {
      waiting.set(request, resolve);
      closed = (id) => { if (id === win.id) resolve('closed'); };
      chromeApi.windows.onRemoved.addListener(closed);
      timer = setTimeout(() => resolve('closed'), timeoutMs);
    });
    chromeApi.windows.onRemoved.removeListener(closed);
    clearTimeout(timer);
    waiting.delete(request);
    chromeApi.windows.remove(win.id).catch(() => {});
    return answer;
  };
}

/** The window's own page: reads what to show from its address and sends the choice back. */
export function runApprovalPage(doc = document) {
  const params = new URLSearchParams(location.search);
  for (const id of ['site', 'url', 'agent']) doc.getElementById(id).textContent = params.get(id) || '';
  doc.getElementById('title').textContent = t('agentsApproveTitle', params.get('agent') || '');
  const answer = (value) => chrome.runtime.sendMessage({ type: MESSAGE, request: params.get('request'), answer: value });
  for (const [id, value] of [['always', 'always'], ['once', 'once'], ['deny', 'deny']]) {
    const button = doc.getElementById(id);
    button.textContent = t(`agentsApprove_${value}`);
    button.addEventListener('click', () => answer(value));
  }
  doc.getElementById('lead').textContent = t('agentsApproveLead');
}
