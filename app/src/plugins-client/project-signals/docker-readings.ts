/**
 * The containers of a project, as the card, the panel and the health read
 * them. Moved here from the agents grid and the project panel.
 */

import { t } from '@/lib/i18n';
import type { Docker } from '@/lib/docker-status';
import type { SignalTone as PastilleTone } from '@/app/agents-grid/project-health';
import type { Signal } from './signal';

/** `null` when the project has no containers: the absence of Docker is not a gap to show. */
export function dockerSignal(docker: Docker | null): Signal | null {
  if (!docker || docker.state === 'no-cwd' || docker.state === 'none') return null;
  if (docker.state === 'no-docker') return { tone: 'idle', text: t('agentsGrid.daemonUnreachable') };
  const total = docker.containers.length;
  const up = docker.containers.filter((c) => c.state === 'running').length;
  if (docker.state === 'running') {
    const host = docker.url?.replace(/^https?:\/\//, '') ?? null;
    return { tone: 'ok', text: t('agentsGrid.dockerRunning', { host: host ?? t('agentsGrid.containerCount', { count: total }) }) };
  }
  if (docker.state === 'partial') return { tone: 'warn', text: t('agentsGrid.dockerPartial', { up, total }) };
  return { tone: 'idle', text: t('agentsGrid.dockerStopped', { count: total }) };
}

export function dockerDetail(docker: Docker): string {
  if (docker.state === 'no-docker') return t('agentsGrid.daemonUnreachable');
  const total = docker.containers.length;
  const up = docker.containers.filter((c) => c.state === 'running').length;
  const host = docker.url?.replace(/^https?:\/\//, '') ?? null;
  if (docker.state === 'running') {
    return t('agentsGrid.dockerRunning', { host: host ?? t('agentsGrid.containerCount', { count: total }) });
  }
  return docker.state === 'partial'
    ? t('agentsGrid.dockerPartial', { up, total })
    : t('agentsGrid.dockerStopped', { count: total });
}

export function dockerTone(docker: Docker | null): PastilleTone | null {
  if (!docker || docker.state === 'none' || docker.state === 'no-cwd') return null;
  if (docker.state === 'no-docker') return 'neutral';
  return docker.state === 'running' ? 'ok' : 'warn';
}
