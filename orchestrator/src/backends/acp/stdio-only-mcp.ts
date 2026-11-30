/**
 * The codecs of the daemon's ACP session driver, which declares an HTTP MCP server in `session/new`
 * only to an agent that announced `mcpCapabilities.http` at `initialize` (`serializeAcpMcpServers`):
 * opencode does. That answer comes once the agent runs, after the daemon has decided how to launch
 * the user's servers, so the registry reads the mark when a provider registers
 * (`backendTakesHttpMcp`) and the daemon never turns a stdio server into an HTTP one for such an
 * agent (TODO #1071): the agent keeps starting the server itself, which works whatever it announces.
 * A provider that affirms its agent takes HTTP servers whatever it announces
 * (`AcpAgentSpec.mcpHttp: 'always'`: Hermes, agy) leaves its codec unmarked.
 *
 * The CODEC carries the mark, not the definition: a plugin spreads the definition to add a member
 * (`{ ...definition, usage }`), which keeps the codec as it is. Leaf module: the registry and the
 * ACP provider both import it without importing each other.
 */

const stdioOnly = new WeakSet<object>();

/** Marks `codec` stdio-only, unless `stdioOnlyMcp` is false: then it is returned as it is. */
export function markStdioOnlyMcpCodec<T extends object>(codec: T, stdioOnlyMcp = true): T {
  if (stdioOnlyMcp) stdioOnly.add(codec);
  return codec;
}

export function isStdioOnlyMcpCodec(codec: unknown): boolean {
  return typeof codec === 'object' && codec !== null && stdioOnly.has(codec);
}
