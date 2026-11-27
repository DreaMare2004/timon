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
