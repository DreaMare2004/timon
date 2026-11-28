// The logic of a message to several agents, free of any page: who holds the tab, when the orchestrator is asked for
// its summary, and what that summary is built from. The panel's group view (views/group.js) draws it.

/** Most characters of one agent's answer handed to the orchestrator for the summary. */
export const ANSWER_MAX = 4000;
/** Most agents one message reaches (the daemon refuses more). */
export const GROUP_MAX = 6;

/**
 * Who holds the lent tab: the one member whose lend controller has a tab. `holds(agent)` says whether that member holds one.
 * Two holders cannot exist at once when the panel does the hand-over (planHandOver), and the daemon refuses the second.
 */
export const holderOf = (names, holds) => names.find((name) => holds(name)) ?? null;

/**
 * Handing the tab to `to`: the member that holds it now lets go first, so the tab is never held twice.
 * -> { revoke: agent | null, lend: agent | null } (`lend` null when `to` already holds it).
 */
export function planHandOver(holder, to) {
  if (holder === to) return { revoke: null, lend: null };
  return { revoke: holder, lend: to };
}

/** What to ask the orchestrator when the others have answered: their answers, fenced as the agents' words. */
export function summaryPrompt(answers, translate) {
  const blocks = answers.map(({ agent, text }) => `### ${agent}\n${text.length > ANSWER_MAX ? `${text.slice(0, ANSWER_MAX)}…` : text}`);
  return `${translate('groupSummaryPrompt')}\n\n${blocks.join('\n\n')}`;
}

/**
 * Whether the orchestrator should now be asked for the final summary: the group has a lead and at least one other agent, every
 * member has finished its turn, at least one other answered, and the summary was not asked yet.
 * `members`: [{ agent, lead, finished, text }].
 */
export function summaryDue(members, asked) {
  if (asked) return false;
  const lead = members.find((m) => m.lead);
  const others = members.filter((m) => !m.lead);
  if (!lead || !others.length) return false;
  return members.every((m) => m.finished) && others.some((m) => m.text);
}

/** The answers worth summarising, in the order of the group. */
export const answersOf = (members) => members.filter((m) => !m.lead && m.text).map((m) => ({ agent: m.agent, text: m.text }));
