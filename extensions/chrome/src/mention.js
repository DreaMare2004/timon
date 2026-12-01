// Parses a leading "@agent" in the composer.

/** Returns { agent, text } where agent is the matched agent object or null; unknown is the typed name if no agent matched. */
export function parseMention(input, agents) {
  const m = /^\s*@([^\s@]+)\s*([\s\S]*)$/.exec(input);
  if (!m) return { agent: null, unknown: null, text: input.trim() };
  const name = m[1].toLowerCase();
  const agent = agents.find((a) => a.name.toLowerCase() === name) ?? null;
  return { agent, unknown: agent ? null : m[1], text: m[2].trim() };
}

/** Agents whose name starts with the partial mention at the start of the input. */
export function suggestAgents(input, agents) {
  const m = /^\s*@([^\s@]*)$/.exec(input);
  if (!m) return [];
  const prefix = m[1].toLowerCase();
  return agents.filter((a) => a.name.toLowerCase().startsWith(prefix));
}

/**
 * Every leading "@name" of the input (agents first, then projects by id or by name without spaces), and the text after them.
 * { agents: [agent], projects: [project], unknown: [typed name], text }. A name is only counted once.
 */
export function parseMentions(input, agents, projects = []) {
  const found = { agents: [], projects: [], unknown: [], text: '' };
  let rest = input;
  for (let m = /^\s*@([^\s@]+)/.exec(rest); m; m = /^\s*@([^\s@]+)/.exec(rest)) {
    rest = rest.slice(m[0].length);
    const name = m[1].toLowerCase();
    const agent = agents.find((a) => a.name.toLowerCase() === name);
    const project = agent ? null : projects.find((p) => p.id.toLowerCase() === name || p.name.replace(/\s+/g, '').toLowerCase() === name);
    if (agent) { if (!found.agents.includes(agent)) found.agents.push(agent); }
    else if (project) { if (!found.projects.includes(project)) found.projects.push(project); }
    else found.unknown.push(m[1]);
  }
  found.text = rest.trim();
  return found;
}

/** Whether a message goes to a group: a project, or more than one agent. */
export const isGroupMention = (parsed) => parsed.projects.length > 0 || parsed.agents.length > 1;

/** What the trailing partial "@xx" could become, after mentions already complete: [{ kind: 'agent' | 'project', name, agent?, project? }]. */
export function suggestMentions(input, agents, projects = []) {
  const m = /^\s*((?:@[^\s@]+\s+)*)@([^\s@]*)$/.exec(input);
  if (!m) return [];
  const prefix = m[2].toLowerCase();
  const already = parseMentions(m[1], agents, projects);
  const chosen = new Set([...already.agents.map((a) => a.name), ...already.projects.map((p) => p.id)]);
  return [
    ...agents.filter((a) => !chosen.has(a.name) && a.name.toLowerCase().startsWith(prefix)).map((agent) => ({ kind: 'agent', name: agent.name, agent })),
    ...projects.filter((p) => !chosen.has(p.id) && p.id && p.id.toLowerCase().startsWith(prefix)).map((project) => ({ kind: 'project', name: project.id, project })),
  ];
}

/** The input with its trailing partial mention completed by `name`, ready for the next word. */
export const completeMention = (input, name) => input.replace(/@[^\s@]*$/, `@${name} `);
