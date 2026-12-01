// The one Settings screen, by section: the Timon tab, the selection bubble and its sites, the voice, and the
// suggested actions (switch the default rules on and off, add or edit your own, export and import them; the rules
// live in chrome.storage.sync, suggest-store.js).
import * as api from '../api.js';
import { icon } from '../icons.js';
import { t } from '../i18n.js';
import { DEFAULT_RULES, MAX_RULES, sanitizeRule, newRuleId, parseImport, exportRules } from '../suggest-rules.js';
import { loadRules, saveRules } from '../suggest-store.js';
import { el, show } from './dom.js';
import { go } from './router.js';
import { state } from './state.js';
import { askSections } from './ask-settings.js';
import { voiceSettings } from './voice.js';
import { MODES, loadAppearance, saveAppearance } from '../appearance.js';
import { header, island, notice, renderFailure, signOut } from './frame.js';
import { isRemoteBase } from '../pairing.js';
import { agentsSection } from './agents-settings.js';
import { hasAllSites, requestAllSites, removeAllSites, watchAllSites } from '../all-sites.js';

// What the agent select offers: nobody in particular, a role, or one agent by name.
const target = (rule) => (rule.agent ? `agent:${rule.agent}` : rule.role ? `role:${rule.role}` : '');
const withTarget = (rule, value) => {
  const { agent, role, ...rest } = rule;
  if (value.startsWith('agent:')) return { ...rest, agent: value.slice(6) };
  if (value.startsWith('role:')) return { ...rest, role: value.slice(5) };
  return rest;
};

// The suggested-actions section: the rules and their editor. `say` shows a message above the list.
async function rulesSection(groups) {
  let { rules, disabled } = await loadRules();
  const agents = groups.flatMap((g) => g.agents);
  const roles = [...new Set(agents.map((a) => a.role).filter(Boolean))].sort();
  const status = el('div', { class: 'sg-status', role: 'status' });
  const body = el('div', { class: 'sg-body' });
  let editing = null;

  const say = (text, kind = '') => status.replaceChildren(...(text ? [notice(text, kind)] : []));
  const persist = async () => {
    try {
      await saveRules({ rules, disabled });
      return true;
    } catch {
      say(t('settingsSaveFailed'), 'error');
      return false;
    }
  };
  const targetLabel = (rule) => (rule.agent ? rule.agent : rule.role ? t('ruleRoleOption', rule.role) : t('chooseAgent'));

  const defaultRow = (rule) => {
    const on = !disabled.has(rule.id);
    const toggle = el('button', { class: `btn small ${on ? '' : 'ghost'}`, type: 'button', 'aria-pressed': String(on), onclick: async () => {
      if (on) disabled.add(rule.id); else disabled.delete(rule.id);
      if (await persist()) paint();
    } }, on ? t('ruleOn') : t('ruleOff'));
    const copy = el('button', { class: 'btn ghost small', type: 'button', onclick: () => {
      editing = { rule: { id: newRuleId(), name: t(rule.nameKey), pattern: rule.pattern, prompt: t(rule.promptKey), attach: rule.attach !== false, ...(rule.role ? { role: rule.role } : {}) }, isNew: true };
      paint();
    } }, t('ruleCustomise'));
    return el('div', { class: 'sg-rule' }, el('div', { class: 'sg-rule-text' }, el('strong', {}, t(rule.nameKey)), el('span', {}, `${rule.pattern} · ${targetLabel(rule)}`)), el('div', { class: 'sg-rule-actions' }, copy, toggle));
  };

  const customRow = (rule, index) => {
    const move = (delta) => async () => {
      const next = index + delta;
      if (next < 0 || next >= rules.length) return;
      [rules[index], rules[next]] = [rules[next], rules[index]];
      if (await persist()) paint();
    };
    return el('div', { class: 'sg-rule' },
      el('div', { class: 'sg-rule-text' }, el('strong', {}, rule.name), el('span', {}, `${rule.pattern} · ${targetLabel(rule)}`)),
      el('div', { class: 'sg-rule-actions' },
        el('button', { class: 'btn ghost small', type: 'button', onclick: () => { editing = { rule, isNew: false }; paint(); } }, t('ruleEdit')),
        el('button', { class: 'btn ghost small', type: 'button', 'aria-label': t('ruleMoveUp'), title: t('ruleMoveUp'), disabled: index === 0 ? '' : undefined, onclick: move(-1) }, '↑'),
        el('button', { class: 'btn ghost small', type: 'button', 'aria-label': t('ruleMoveDown'), title: t('ruleMoveDown'), disabled: index === rules.length - 1 ? '' : undefined, onclick: move(1) }, '↓')));
  };

  const editor = ({ rule, isNew }) => {
    const field = (label, control, hint) => el('label', { class: 'sg-field' }, el('span', {}, label), control, ...(hint ? [el('small', {}, hint)] : []));
    const name = el('input', { type: 'text', maxlength: '60', autocomplete: 'off' });
    const pattern = el('input', { type: 'text', maxlength: '400', placeholder: 'github.com/*/*/pull/*', autocomplete: 'off', spellcheck: 'false' });
    const prompt = el('textarea', { rows: '3', maxlength: '600' });
    const who = el('select', {});
    const options = [['', t('chooseAgent')], ...roles.map((r) => [`role:${r}`, t('ruleRoleOption', r)]), ...agents.map((a) => [`agent:${a.name}`, a.name])];
    // A target stored in the rule but unknown here (an agent of another machine) is kept, not silently dropped.
    if (!options.some(([v]) => v === target(rule))) options.push([target(rule), targetLabel(rule)]);
    for (const [value, label] of options) who.append(el('option', { value }, label));
    const attach = el('input', { type: 'checkbox' });
    name.value = rule.name ?? '';
    pattern.value = rule.pattern ?? '';
    prompt.value = rule.prompt ?? '';
    who.value = target(rule);
    attach.checked = rule.attach !== false;
    const save = async (e) => {
      e.preventDefault();
      const next = sanitizeRule(withTarget({ ...rule, name: name.value, pattern: pattern.value, prompt: prompt.value, attach: attach.checked }, who.value));
      if (!next) return say(t('ruleInvalid'), 'error');
      if (isNew) {
        if (rules.length >= MAX_RULES) return say(t('ruleLimit', String(MAX_RULES)), 'error');
        rules = [next, ...rules];
      } else rules = rules.map((r) => (r.id === rule.id ? next : r));
      if (!(await persist())) return;
      editing = null;
      say('');
      paint();
    };
    const remove = el('button', { class: 'btn ghost small', type: 'button', onclick: async () => {
      rules = rules.filter((r) => r.id !== rule.id);
      if (!(await persist())) return;
      editing = null;
      paint();
    } }, t('ruleDelete'));
    return el('form', { class: 'sg-form', onsubmit: save },
      field(t('ruleName'), name),
      field(t('rulePattern'), pattern, t('rulePatternHint')),
      field(t('ruleAgent'), who),
      field(t('rulePrompt'), prompt),
      el('label', { class: 'sg-check' }, attach, el('span', {}, t('ruleAttach'))),
      el('div', { class: 'sg-rule-actions' },
        el('button', { class: 'btn primary small', type: 'submit' }, t('ruleSave')),
        el('button', { class: 'btn ghost small', type: 'button', onclick: () => { editing = null; say(''); paint(); } }, t('cancel')),
        ...(isNew ? [] : [remove])));
  };

  const transfer = () => {
    const text = el('textarea', { rows: '5', placeholder: t('importPlaceholder'), 'aria-label': t('importPlaceholder'), spellcheck: 'false' });
    const doExport = async () => {
      const json = exportRules(rules);
      text.value = json;
      try {
        await navigator.clipboard.writeText(json);
        say(t('exportCopied'));
      } catch {
        // The clipboard is refused: the text stays in the field, to copy by hand.
        say(t('exportShown'));
      }
    };
    const doImport = async () => {
      let incoming;
      try {
        incoming = parseImport(text.value);
      } catch (err) {
        return say(t(err?.message === 'empty' ? 'importEmpty' : 'importInvalid'), 'error');
      }
      // An imported rule never replaces one of yours that has the same id: it is added after them.
      const taken = new Set(rules.map((r) => r.id));
      const added = incoming.map((r) => (taken.has(r.id) ? { ...r, id: newRuleId() } : r));
      rules = [...rules, ...added].slice(0, MAX_RULES);
      if (!(await persist())) return;
      text.value = '';
      say(t('importDone', String(Math.min(added.length, MAX_RULES))));
      paint();
    };
    return el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('rulesTransfer')), text,
      el('div', { class: 'sg-rule-actions' },
        el('button', { class: 'btn small', type: 'button', onclick: doExport }, t('exportRules')),
        el('button', { class: 'btn small', type: 'button', onclick: doImport }, t('importRules'))));
  };

  function paint() {
    const mine = el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('rulesMine')));
    if (editing) mine.append(editor(editing));
    else mine.append(el('button', { class: 'btn small', type: 'button', id: 'add-rule', onclick: () => {
      editing = { rule: { id: newRuleId(), attach: true }, isNew: true };
      paint();
    } }, icon('plus'), t('addRule')));
    if (!rules.length && !editing) mine.append(notice(t('noOwnRules')));
    mine.append(...rules.map(customRow));
    const defaults = el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('rulesDefault')), ...DEFAULT_RULES.map(defaultRow));
    body.replaceChildren(mine, defaults, transfer());
  }

  paint();
  return el('div', { class: 'section-group' }, el('h2', { class: 'eyebrow' }, t('suggestSettings')), el('p', { class: 'sg-intro' }, t('suggestIntro')), status, body);
}

// How the panel and the Timon tab look: like Timon (the default: the look chosen in Timon), light, dark, or the system's.
async function appearanceSection() {
  const current = await loadAppearance();
  const label = { timon: 'appearanceTimon', light: 'appearanceLight', dark: 'appearanceDark', system: 'appearanceSystem' };
  const buttons = MODES.map((mode) => el('button', { type: 'button', class: 'segment', role: 'radio', id: `appearance-${mode}`, 'aria-checked': String(mode === current.mode), onclick: async () => {
    // The pages apply it themselves, from the storage change: nothing to repaint here.
    await saveAppearance({ ...current, mode }).catch(() => {});
    current.mode = mode;
    for (const [i, b] of buttons.entries()) b.setAttribute('aria-checked', String(MODES[i] === mode));
  } }, t(label[mode])));
  return el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('appearanceTitle')),
    el('div', { class: 'segments', role: 'radiogroup', 'aria-label': t('appearanceTitle') }, ...buttons),
    el('p', { class: 'sg-intro' }, t('appearanceHelp')));
}

// Which Timon this Chrome answers to, with its address in full, and the way out. A Timon on another computer is said to be one.
function connectionSection() {
  const conn = state.conn;
  if (!conn) return el('div', { hidden: '' });
  const remote = isRemoteBase(conn.baseUrl);
  return el('div', { class: 'section', id: 'connection-section' },
    el('h2', { class: 'eyebrow' }, t('connectionTitle')),
    el('p', { class: 'sg-intro', id: 'connection-origin' }, t(remote ? 'connectionRemote' : 'connectionLocal', conn.baseUrl)),
    ...(remote ? [notice(t('connectionRemoteNote'), '')] : []),
    el('button', { class: 'btn small', type: 'button', id: 'connection-disconnect', onclick: signOut }, t('connectionDisconnect')));
}

// "Allow on all sites": one switch that ends Chrome's question site by site. The state is Chrome's own (permissions.contains),
// kept in step when it changes elsewhere (permissions.onAdded / onRemoved, Chrome's extension settings).
let stopWatching = null;
async function allSitesSection() {
  stopWatching?.();
  const box = el('input', { type: 'checkbox', role: 'switch', id: 'all-sites' });
  box.checked = await hasAllSites();
  const status = el('div', { class: 'sg-status', role: 'status' });
  // The request runs straight from the click: Chrome only prompts inside a user gesture.
  box.addEventListener('change', async () => {
    status.replaceChildren();
    if (box.checked) {
      if (!(await requestAllSites())) { box.checked = false; status.replaceChildren(notice(t('allSitesRefused'), 'error')); }
    } else await removeAllSites();
    box.checked = await hasAllSites();
  });
  stopWatching = watchAllSites((allowed) => { if (box.isConnected) box.checked = allowed; else stopWatching?.(); });
  return el('div', { class: 'section', id: 'all-sites-section' }, el('h2', { class: 'eyebrow' }, t('allSitesTitle')),
    el('label', { class: 'setting' }, box, el('span', { class: 'setting-text' }, el('span', { class: 'setting-label' }, t('allSitesToggle')), el('span', { class: 'setting-hint' }, t('allSitesChanges')))),
    el('p', { class: 'sg-intro' }, t('allSitesUnchanged')), status);
}

export async function renderSettings() {
  let groups = [];
  try {
    groups = await api.listAgents(state.conn);
  } catch (err) {
    if (err?.kind === 'unauthorized') return renderFailure(err, renderSettings);
    // The rules can still be edited without the list of agents: the target select then only keeps what is stored.
  }
  const back = el('button', { class: 'icon-btn', type: 'button', title: t('back'), 'aria-label': t('back'), onclick: () => go('home') }, icon('back'));
  // The voice switches act on the next dictation or reply, so they are shown open here.
  const voice = voiceSettings();
  voice.hidden = false;
  show(
    header(el('div', { class: 'who' }, back, el('h1', { class: 'name' }, t('settingsTitle')))),
    island(el('div', { class: 'scroll' },
      connectionSection(),
      await allSitesSection(),
      await appearanceSection(),
      ...(await askSections(renderSettings)),
      await agentsSection(),
      el('div', { class: 'section' }, el('h2', { class: 'eyebrow' }, t('voice')), voice),
      await rulesSection(groups))),
  );
}
