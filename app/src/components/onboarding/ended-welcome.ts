'use client';

/**
 * Which conversation the main TIM shows: its welcome, the welcome as it ended,
 * or the plain chat. Apart from the welcome's own screen
 * (`main-agent-welcome.tsx`), which loads only when one of the first two shows.
 */
import { useEffect, useRef, useState } from 'react';
import type { Fetcher } from './agent-create';
import { welcomeSkipped } from './setup-entry';

/** The main TIM's welcome conversation, over: what a later visit reopens. */
export type EndedWelcome = { agent: string; missionId: string };

/**
 * Which chat the page shows for the selected TIM, pure: the welcome for the
 * main TIM while the daemon holds it (`mainAgentOnboarding`), and for the rest
 * of the visit once it was on screen — the plain chat leaves the setup
 * conversation out, and the TIM would seem to forget what it just said. A
 * later visit shows that conversation as it ended (`ended`) while it is the
 * TIM's latest. `hold`: capabilities not read yet, or the ended welcome still
 * looked up (`ended` undefined), the main TIM's chat waits rather than flash
 * the wrong conversation first.
 */
export function mainAgentChatMode(input: {
  selected: string | null;
  main: string | null;
  caps: { firstRun?: boolean; mainAgentOnboarding?: boolean } | null;
  welcomeAgent: string | null;
  ended?: EndedWelcome | null;
}): 'welcome' | 'ended' | 'chat' | 'hold' {
  const { selected, main, caps } = input;
  if (!selected) return 'chat';
  if (input.welcomeAgent === selected) return 'welcome';
  if (caps === null) return selected === main ? 'hold' : 'chat';
  if (selected !== main || caps.firstRun !== false) return 'chat';
  if (caps.mainAgentOnboarding === true) return 'welcome';
  if (input.ended === undefined) return 'hold';
  return input.ended?.agent === selected ? 'ended' : 'chat';
}

/** Enough of the TIM's conversations to tell whether the welcome is still the one it last had. */
const ENDED_LOOKUP_LIMIT = 20;

type MissionRow = { id: string; agent_name: string; source_channel: string | null; started_at: number; last_event_at: number | null };

function isMissionRow(row: unknown): row is MissionRow {
  const r = row as Partial<MissionRow> | null;
  return typeof r?.id === 'string' && typeof r.agent_name === 'string' && typeof r.started_at === 'number';
}

/**
 * The welcome a later visit reopens: the TIM's most recently active
 * conversation, when it is the setup one and the reader did not skip it. A
 * conversation had since takes over (the plain chat opens it). `null` on any
 * doubt — the daemon down, a list it cannot read.
 */
export async function fetchEndedWelcome(agent: string, fetcher: Fetcher = fetch): Promise<EndedWelcome | null> {
  try {
    const query = new URLSearchParams({ agent, limit: String(ENDED_LOOKUP_LIMIT) });
    const res = await fetcher(`/api/ui/missions?${query}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const body = await res.json() as { missions?: unknown };
    const rows = Array.isArray(body.missions) ? body.missions.filter(isMissionRow) : [];
    const activity = (row: MissionRow): number => row.last_event_at ?? row.started_at;
    const latest = rows.sort((a, b) => activity(b) - activity(a))[0];
    if (!latest || latest.agent_name !== agent || latest.source_channel !== 'setup' || welcomeSkipped(latest.id)) return null;
    return { agent, missionId: latest.id };
  } catch {
    return null;
  }
}

/** `fetchEndedWelcome` for `agent`, looked up afresh at each visit of it: `undefined` until it answers. */
export function useEndedWelcome(agent: string | null, fetcher?: Fetcher): EndedWelcome | null | undefined {
  const [found, setFound] = useState<{ agent: string; welcome: EndedWelcome | null } | null>(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  useEffect(() => {
    // Forgotten between two visits: the person may have talked to the TIM elsewhere since.
    if (!agent) { setFound(null); return; }
    let live = true;
    void fetchEndedWelcome(agent, fetcherRef.current).then((welcome) => { if (live) setFound({ agent, welcome }); });
    return () => { live = false; };
  }, [agent]);
  if (!agent) return null;
  return found?.agent === agent ? found.welcome : undefined;
}
