// src/relative.ts
import { formatRelativeTime } from "@timon/ui";
function formatRelative(ms) {
  if (!ms) return "—";
  return formatRelativeTime(ms);
}

// src/types.ts
import { formatDuration, formatTokens, safeJson } from "@timon/system";
var MAX_LOOP_ITERATIONS = 100;
var EMPTY_DEFINITION = {
  schemaVersion: 1,
  nodes: [{ id: "start", type: "trigger.manual", label: "Manual start", position: { x: 80, y: 180 }, config: {} }],
  edges: [],
  variables: [],
  settings: { maxParallel: 3, onError: "fail", overlap: "skip" }
};
function parseDefinition(value) {
  if (!value) return EMPTY_DEFINITION;
  if (typeof value !== "string") return normalizeDefinition(value);
  try {
    return normalizeDefinition(JSON.parse(value));
  } catch {
    return EMPTY_DEFINITION;
  }
}
function normalizeDefinition(value) {
  return {
    schemaVersion: 1,
    nodes: Array.isArray(value.nodes) ? value.nodes.map((node) => ({ ...node, config: node.config ?? {} })) : [],
    edges: Array.isArray(value.edges) ? value.edges : [],
    variables: Array.isArray(value.variables) ? value.variables : [],
    settings: value.settings && typeof value.settings === "object" ? value.settings : {}
  };
}
function sameJson(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}
function outPortsFor(node, spec) {
  const base = spec?.ports.out ?? [];
  const extra = [];
  if ((node.type === "agent" || node.type === "skill") && Array.isArray(node.config.routes)) {
    for (const route of node.config.routes) if (typeof route === "string" && route && !base.includes(route)) extra.push(route);
  }
  if (node.type === "switch" && Array.isArray(node.config.cases)) {
    for (const item of node.config.cases) {
      const port = item && typeof item === "object" ? item.port : void 0;
      if (typeof port === "string" && port && !base.includes(port) && !extra.includes(port)) extra.push(port);
    }
  }
  return [...extra, ...base];
}
function newNodeId(type, definition) {
  const stem = type.replace(/^trigger\./, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
  const taken = new Set(definition.nodes.map((node) => node.id));
  let index = 1;
  while (taken.has(`${stem}-${index}`)) index += 1;
  return `${stem}-${index}`;
}
function updateNode(definition, id, patch) {
  return { ...definition, nodes: definition.nodes.map((node) => node.id === id ? { ...node, ...patch } : node) };
}
function removeNodes(definition, ids) {
  const gone = new Set(ids);
  return {
    ...definition,
    nodes: definition.nodes.filter((node) => !gone.has(node.id)),
    edges: definition.edges.filter((edge) => !gone.has(edge.from) && !gone.has(edge.to))
  };
}
function removeEdges(definition, ids) {
  const gone = new Set(ids);
  return { ...definition, edges: definition.edges.filter((edge) => !gone.has(edge.id)) };
}
function updateEdge(definition, id, patch) {
  return { ...definition, edges: definition.edges.map((edge) => edge.id === id ? { ...edge, ...patch } : edge) };
}
function diffWorkflow(current, proposed) {
  const before = new Map(current.nodes.map((node) => [node.id, node]));
  const after = new Map(proposed.nodes.map((node) => [node.id, node]));
  const added = [];
  const removed = [];
  const modified = [];
  for (const id of after.keys()) {
    const previous = before.get(id);
    if (!previous) added.push(id);
    else if (!sameJson(previous, after.get(id))) modified.push(id);
  }
  for (const id of before.keys()) if (!after.has(id)) removed.push(id);
  return { added, removed, modified };
}
var COLUMN_GAP = 320;
var ROW_GAP = 190;
function tidyDefinition(definition) {
  const depth = new Map(definition.nodes.map((node) => [node.id, 0]));
  const forward = definition.edges.filter((edge) => !edge.loop);
  for (let i = 0; i < definition.nodes.length; i += 1) {
    for (const edge of forward) depth.set(edge.to, Math.max(depth.get(edge.to) ?? 0, (depth.get(edge.from) ?? 0) + 1));
  }
  const columns = /* @__PURE__ */ new Map();
  for (const node of definition.nodes) {
    const column = depth.get(node.id) ?? 0;
    columns.set(column, [...columns.get(column) ?? [], node.id]);
  }
  const tallest = Math.max(1, ...[...columns.values()].map((ids) => ids.length));
  const positions = /* @__PURE__ */ new Map();
  const firstEdge = /* @__PURE__ */ new Map();
  forward.forEach((edge, index) => {
    if (!firstEdge.has(edge.to)) firstEdge.set(edge.to, index);
  });
  const definitionIndex = new Map(definition.nodes.map((node, index) => [node.id, index]));
  for (const column of [...columns.keys()].sort((a, b) => a - b)) {
    const centre = (id) => {
      const rows = forward.filter((edge) => edge.to === id).flatMap((edge) => {
        const at = positions.get(edge.from);
        return at ? [at.y] : [];
      });
      return rows.length ? rows.reduce((sum, y) => sum + y, 0) / rows.length : Number.POSITIVE_INFINITY;
    };
    const ids = [...columns.get(column)].sort((a, b) => centre(a) - centre(b) || (firstEdge.get(a) ?? Number.MAX_SAFE_INTEGER) - (firstEdge.get(b) ?? Number.MAX_SAFE_INTEGER) || (definitionIndex.get(a) ?? 0) - (definitionIndex.get(b) ?? 0));
    const offset = (tallest - ids.length) * ROW_GAP / 2;
    ids.forEach((id, row) => positions.set(id, { x: 80 + column * COLUMN_GAP, y: 80 + offset + row * ROW_GAP }));
  }
  return { ...definition, nodes: definition.nodes.map((node) => ({ ...node, position: positions.get(node.id) ?? node.position })) };
}
function placeUnpositioned(definition) {
  if (definition.nodes.every((node) => node.position)) return definition;
  const laid = new Map(tidyDefinition(definition).nodes.map((node) => [node.id, node.position]));
  const placed = definition.nodes.filter((node) => node.position);
  const loose = definition.nodes.filter((node) => !node.position).map((node) => laid.get(node.id).y);
  const shift = placed.length ? Math.max(...placed.map((node) => node.position.y)) + ROW_GAP - Math.min(...loose) : 0;
  return {
    ...definition,
    nodes: definition.nodes.map((node) => {
      if (node.position) return node;
      const at = laid.get(node.id);
      return { ...node, position: { x: at.x, y: at.y + shift } };
    })
  };
}
function runDuration(run) {
  return (run.ended_at ?? Date.now()) - run.started_at;
}
function spansByNode(spans) {
  const byNode = /* @__PURE__ */ new Map();
  const orphan = [];
  for (const span of spans) {
    if (span.kind === "workflow") continue;
    if (!span.workflow_node_id) {
      orphan.push(span);
      continue;
    }
    const list = byNode.get(span.workflow_node_id);
    if (list) list.push(span);
    else byNode.set(span.workflow_node_id, [span]);
  }
  return { byNode, orphan };
}

export {
  formatRelative,
  MAX_LOOP_ITERATIONS,
  EMPTY_DEFINITION,
  parseDefinition,
  sameJson,
  outPortsFor,
  newNodeId,
  updateNode,
  removeNodes,
  removeEdges,
  updateEdge,
  diffWorkflow,
  tidyDefinition,
  placeUnpositioned,
  runDuration,
  spansByNode,
  formatDuration,
  formatTokens,
  safeJson
};
