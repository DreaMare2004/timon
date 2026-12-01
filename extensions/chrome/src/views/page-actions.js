// The one "+" of the home: everything the person can do with the page they are on (a task, notes on the page, keep it,
// watch it, show Timon a journey). Same look and wording as the composer's "More" menu; the same actions are in the
// browser's right-click menu (ask/menu.js), so a feature is reached the way the person prefers.
import { icon } from '../icons.js';
import { markIcon } from '../annotate/icons.js';
import { t } from '../i18n.js';
import { el, settle } from './dom.js';
import { go } from './router.js';

/** The actions on the current page, as { id, icon(), label, view }. One list: the button builds its menu from it. */
export const PAGE_ACTIONS = [
  { id: 'new-task', icon: () => icon('plus'), label: 'taskFromPage', view: 'task' },
  { id: 'annotate-page', icon: () => markIcon('pin'), label: 'annotateEntry', view: 'annotate' },
  { id: 'keep-page', icon: () => icon('bookmark'), label: 'keepTitle', view: 'keep' },
  { id: 'watch-page', icon: () => icon('eye'), label: 'watchThisPage', view: 'watch-form' },
  { id: 'teach-page', icon: () => icon('sparkles'), label: 'teachEntry', view: 'teach' },
];

/** The round "+" and its menu; returns the node to put in the search row. */
export function createPageActions() {
  const menu = el('div', { class: 'tools-menu actions-menu', role: 'menu', hidden: '', 'aria-label': t('pageActions') },
    ...PAGE_ACTIONS.map((a) => el('button', { type: 'button', class: 'btn tool', role: 'menuitem', id: a.id, onclick: () => { close(); go(a.view); } }, a.icon(), t(a.label))));
  menu.hidden = true;
  const button = el('button', { type: 'button', class: 'icon-btn plus-btn', id: 'page-actions', title: t('pageActions'), 'aria-label': t('pageActions'), 'aria-haspopup': 'menu', 'aria-expanded': 'false', onclick: (e) => (menu.hidden ? open(e.detail === 0) : close()) }, icon('plus'));
  const box = el('div', { class: 'actions-pop' }, button, menu);
  // The first item takes the focus only for a keyboard opening; a click leaves no ring on it.
  function open(byKeyboard) {
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    settle(menu, { distance: -4, duration: 160 });
    if (byKeyboard) menu.querySelector('button')?.focus();
  }
  function close() {
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
  }
  // A click elsewhere, or Escape, puts it away.
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !box.contains(e.target)) close(); });
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { close(); button.focus(); } });
  return box;
}
