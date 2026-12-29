/** A span of a mission's timeline, and how the trace writes what it measures. */

export type TraceSpan = {
  id: string;
  trace_id: string;
  mission_id: string;
  parent_span_id: string | null;
  workflow_run_id: string | null;
  workflow_node_id: string | null;
  seq: number;
  kind: string;
  name: string;
  status: string;
  started_at: number;
  ended_at: number | null;
  duration_ms: number | null;
  /** Absent (not null) on a timeline row: the list routes leave the wide
   *  columns out and the opened span fetches them (`SpanDetail`). */
  input?: string | null;
  output?: string | null;
  error?: string | null;
  tokens_in: number | null;
  tokens_out: number | null;
  cost_usd: number | null;
  /** Position in the mission's timeline, set by the paginated spans route. */
  cursor?: string;
  /** Where the opened span reads its payloads when the row carries none; the
   *  mission's span route by default. A workflow run's spans read theirs
   *  through the run, which is what its viewer may see. */
  payload_url?: string;
};

export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.round((ms % 60_000) / 1000);
  if (minutes < 60) return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

export function formatTokens(total: number | null | undefined): string {
  if (!total) return '0';
  if (total < 1000) return String(total);
  if (total < 1_000_000) return `${(total / 1000).toFixed(total < 10_000 ? 1 : 0)}k`;
  return `${(total / 1_000_000).toFixed(1)}M`;
}

export function safeJson(value: string | null | undefined): unknown {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

export function prettyJson(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}
