/**
 * An agent's `allowed_tools` and `disallowed_tools` as text: how a rule is
 * read, and which bare rules name every call of an ACP kind. The matching of a
 * call against them is the permission layer's (`approval-rules.ts`).
 *
 * A leaf, importing nothing: the ACP runtime (`acp/provider.ts`) is shipped in
 * the provider test bench, which must not drag the database in
 * (`sdk-closure.test.ts`).
 */

/** One rule: its text, its tool, and what its parentheses hold (null = none). */
export type ParsedRule = { raw: string; tool: string; spec: string | null };

/** Bare rules that name every call of an ACP kind. With a path or a domain, they say what an ACP call cannot be matched on. */
const KIND_RULES = new Map([
  ['Edit', ['edit', 'delete', 'move']], ['Write', ['edit', 'delete', 'move']], ['MultiEdit', ['edit', 'delete', 'move']],
  ['NotebookEdit', ['edit', 'delete', 'move']], ['Read', ['read']], ['WebFetch', ['fetch']],
  ['WebSearch', ['search']],
]);

function parseToolRule(raw: string): { tool: string; spec: string | null } | null {
  const match = /^([A-Za-z][\w-]*)(?:\(([\s\S]*)\))?$/.exec(raw.trim());
  return match?.[1] ? { tool: match[1], spec: match[2]?.trim() ?? null } : null;
}

export function parsedRules(rules: readonly string[]): ParsedRule[] {
  return rules.flatMap((raw) => {
    if (typeof raw !== 'string') return [];
    // An MCP server's name may hold characters a tool's name does not (`.`).
    if (raw.trim().startsWith('mcp__')) return [{ raw: raw.trim(), tool: raw.trim(), spec: null }];
    const parsed = parseToolRule(raw);
    return parsed ? [{ raw: raw.trim(), ...parsed }] : [];
  });
}

/** Whether a rule names every call of this ACP kind: a bare or `*` one only. */
export function ruleNamesKind(rule: ParsedRule, kind: string | null): boolean {
  return kind !== null && (rule.spec === null || rule.spec === '*') && (KIND_RULES.get(rule.tool)?.includes(kind) ?? false);
}

/** Whether an agent is denied every file edit an ACP agent may ask about (a bare or `*` `Edit`, `Write`, `MultiEdit` or `NotebookEdit`). */
export function deniesAcpEditTools(disallowed: readonly string[] | undefined): boolean {
  return parsedRules(disallowed ?? []).some((rule) => ruleNamesKind(rule, 'edit'));
}
