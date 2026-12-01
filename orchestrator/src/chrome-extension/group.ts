/**
 * A message from the side panel to several agents (or to a project, through its orchestrator).
 *
 * There is no new kind of conversation: each agent gets its own, exactly as if the person had written to it alone,
 * and the daemon only links them with a group id. The group is what lets two things be said about the set:
 *  - which agents are in it (each one is told who else answers, so nobody redoes the others' work);
 *  - which one holds the lent tab: a tab is entrusted to ONE member at a time (`tab-lease.ts holderOfTab`).
 *
 * Kept in memory on purpose, like the leases: a group is a live arrangement, and the conversations it links
 * survive it, so a restarted daemon loses only the lock, which needs a fresh presence anyway.
 */

/** Most agents one message may reach. */
export const GROUP_MEMBERS_MAX = 6;
/** Most projects one message may name. */
export const GROUP_PROJECTS_MAX = 3;
const GROUPS_MAX = 200;

type Group = { userId: string; members: Map<string, string>; touchedAt: number };
const groups = new Map<string, Group>();
const groupOfMission = new Map<string, string>();

export type GroupMember = { agent: string; mission: string };

/** Records (or refreshes) a group. False when the id already belongs to another person. */
export function registerGroup(groupId: string, userId: string, members: GroupMember[], now = Date.now()): boolean {
  const known = groups.get(groupId);
  if (known && known.userId !== userId) return false;
  const group = known ?? { userId, members: new Map<string, string>(), touchedAt: now };
  for (const m of members) {
    group.members.set(m.mission, m.agent);
    groupOfMission.set(m.mission, groupId);
  }
  group.touchedAt = now;
  groups.set(groupId, group);
  // The oldest groups make room: a panel that was closed for days does not need its lock.
  if (groups.size > GROUPS_MAX) {
    const oldest = [...groups].sort((a, b) => a[1].touchedAt - b[1].touchedAt)[0];
    if (oldest) forgetGroup(oldest[0]);
  }
  return true;
}

function forgetGroup(groupId: string): void {
  const group = groups.get(groupId);
  if (!group) return;
  for (const mission of group.members.keys()) groupOfMission.delete(mission);
  groups.delete(groupId);
}

/** The other conversations of the group a mission belongs to (empty for a lone conversation). */
export function siblingsOf(missionId: string): string[] {
  const group = groups.get(groupOfMission.get(missionId) ?? '');
  return group ? [...group.members.keys()].filter((m) => m !== missionId) : [];
}

/** Test seam: forget every group. */
export function resetGroups(): void {
  groups.clear();
  groupOfMission.clear();
}

/** The orchestrator of a project: the first visible agent whose role says so. */
export function orchestratorOf<A extends { name: string; project?: string | null; role?: string | null }>(agents: A[], project: string): A | null {
  return agents.find((a) => a.project === project && a.role === 'orchestrator') ?? null;
}

/**
 * What a member is told besides the person's words (an instruction part, not drawn in the thread). It names the
 * others, so each answers its own share; the project's orchestrator is also told it will be asked for a summary.
 */
export function groupGuidance(self: string, all: Array<{ agent: string; lead: boolean }>, project?: string): string {
  const me = all.find((m) => m.agent === self);
  const others = all.filter((m) => m.agent !== self).map((m) => m.agent);
  const lines = ['', '[Group message from the Chrome side panel]'];
  if (others.length) lines.push(`The person wrote to several agents at once. The others are: ${others.join(', ')}. Answer your own share and do not redo theirs.`);
  if (me?.lead) {
    lines.push(project
      ? `You were addressed as the orchestrator of the project "${project}": split the work among your team as you see fit.`
      : 'You were addressed as an orchestrator.');
    if (others.length) lines.push('When the other agents have answered you will be sent their answers: write the final summary then.');
  }
  lines.push('A tab lent by the person is held by one agent at a time: if you cannot act on it, say so instead of insisting.');
  return `${lines.join('\n')}\n`;
}
