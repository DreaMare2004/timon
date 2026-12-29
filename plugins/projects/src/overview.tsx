/** The card: every project the account sees, and the way to create the first one. */
import { createElement, useEffect, useState } from 'react';
import { ChatLink } from '@timon/system';
import { t } from './strings.js';

type Project = { slug: string; name?: string };

export function ProjectsOverview() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/ui/projects', { cache: 'no-store', signal: abort.signal });
        if (!response.ok) throw new Error();
        const body = await response.json() as { projects?: unknown };
        setProjects(Array.isArray(body.projects) ? body.projects as Project[] : []);
        setState('ready');
      } catch { if (!abort.signal.aborted) setState('error'); }
    }
    void load();
    const timer = setInterval(() => void load(), 30_000);
    return () => { abort.abort(); clearInterval(timer); };
  }, []);
  return <div className="h-full overflow-y-auto p-3 text-sm">
    {state !== 'ready' ? <p role="status" className="text-muted-foreground">{t(state === 'loading' ? 'loading' : 'failed')}</p>
      : projects.length === 0 ? <ChatLink href="/projects" className="text-muted-foreground underline">{t('empty')}</ChatLink>
      : <ul className="space-y-0.5">{projects.map((project) => (
        <li key={project.slug}><ChatLink className="block truncate rounded px-1.5 py-2.5 hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" href={`/agents?project=${encodeURIComponent(project.slug)}`}>{project.name || project.slug}</ChatLink></li>
      ))}</ul>}
  </div>;
}
