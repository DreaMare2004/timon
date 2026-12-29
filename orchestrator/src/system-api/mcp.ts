/** System area `mcp`: the MCP servers of this machine, as the Connectors space lists them. */
import { deleteMcp, getMcp, listMcp, upsertMcp } from '../mcp.js';
import { mcpGlobalRefusal } from '../users/skills-mcp-guard.js';

export function open() {
  return {
    listMcp, getMcp, upsertMcp, deleteMcp,
    /** Why this caller may not write a server every agent uses; `null` when they may. */
    globalRefusal: mcpGlobalRefusal,
  };
}
