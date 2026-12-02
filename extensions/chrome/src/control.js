// Pure helpers of the control room (no DOM, no network): the badge, what is new, durations, and the answers of a question card.

/** The text of the toolbar badge: nothing at zero, "99+" past two digits. */
export const badgeText = (count) => (!Number.isFinite(count) || count <= 0 ? '' : count > 99 ? '99+' : String(Math.trunc(count)));

/** The cards whose id the panel has not seen yet (what deserves a notification). */
export function newCards(knownIds, cards) {
  const known = new Set(knownIds);
  return cards.filter((c) => !known.has(c.id));
}

/** "4 min", "1 h 05": how long a mission has been running. */
export function formatElapsed(startedAt, now) {
  if (typeof startedAt !== 'number') return '';
  const minutes = Math.max(0, Math.floor((now - startedAt) / 60_000));
  if (minutes < 1) return '<1 min';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}

/** Tasks gathered by project (A→Z, tasks of no project last), blocked ones first inside each. */
export function groupTasks(tasks) {
  const byProject = new Map();
  for (const task of tasks) {
    const key = task.project ?? '';
    byProject.set(key, [...(byProject.get(key) ?? []), task]);
  }
  const rank = (t) => (t.status === 'BLOCKED' ? 0 : 1);
  return [...byProject.entries()]
    .sort(([a], [b]) => (a === '' ? 1 : b === '' ? -1 : a.localeCompare(b)))
    .map(([project, list]) => ({ project: project || null, tasks: [...list].sort((a, b) => rank(a) - rank(b) || b.updated_at - a.updated_at) }));
}

const asList = (pick) => (Array.isArray(pick) ? pick : pick ? [pick] : []);

/** Whether one question has an answer: a ticked option, or text in its field (an open question has only its field). */
export function questionAnswered(q, picks, texts) {
  if ((texts[q.question] ?? '').trim() !== '') return true;
  return q.options.length > 0 && asList(picks[q.question]).length > 0;
}

export const formComplete = (questions, picks, texts) => questions.every((q) => questionAnswered(q, picks, texts));

/** The `answers` the daemon expects, keyed by question text: a label, labels, or the typed text (beside the pick when both). */
export function buildAnswers(questions, picks, texts) {
  const answers = {};
  for (const q of questions) {
    const text = (texts[q.question] ?? '').trim();
    const picked = asList(picks[q.question]).filter((label) => q.options.some((o) => o.label === label));
    if (q.options.length === 0) answers[q.question] = text;
    else if (q.multi) answers[q.question] = !text ? picked : picked.length ? { choices: picked, text } : { text };
    else answers[q.question] = !text ? (picked[0] ?? '') : picked.length ? { choice: picked[0], text } : { text };
  }
  return answers;
}

/** The text of a Chrome notification for a card: who asks, and what. */
export function notificationOf(card, translate) {
  const first = card.questions?.[0]?.question;
  const what = card.kind === 'question' ? first : card.kind === 'plan' ? translate('cardPlanApp') : card.detail || card.tool_name;
  return { title: translate(card.kind === 'question' || card.kind === 'plan' ? 'notifyQuestion' : 'notifyPermission', card.agent), message: String(what ?? '').slice(0, 200) };
}
