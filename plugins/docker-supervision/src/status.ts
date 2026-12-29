/**
 * The containers of a project, as the daemon's Docker supervision reports
 * them, read once for every project and shared by its line and its panel.
 */

import { apiErrorMessage } from '@timon/ui';
import { createProjectStatusStore, postProjectAction } from '@timon/system';

export type DockerState =
  | 'no-cwd'
  | 'no-docker'
  | 'none'
  | 'running'
  | 'partial'
  | 'stopped';

export type DockerContainer = {
  id: string;
  name: string;
  service: string | null;
  state: string;
  health: string | null;
  started_at: number | null;
  url: string | null;
  ports: string[];
};

export type Docker = {
  slug: string;
  state: DockerState;
  cwd: string | null;
  project: string | null;
  containers: DockerContainer[];
  url: string | null;
};

/** Container state rarely changes on its own: no need to scan docker as often as the index. */
const DOCKER_POLL_MS = 10_000;

/**
 * Every project's containers, from one scan: the daemon reads docker once
 * and splits by project; one call per card would rerun a full `docker inspect`.
 */
export const dockerStatus = createProjectStatusStore<Docker>({
  url: '/api/ui/docker',
  read: (body) => {
    const services = (body as { services?: unknown } | null)?.services;
    return Array.isArray(services) ? services as Docker[] : null;
  },
  pollMs: DOCKER_POLL_MS,
});

/** Starts, stops or restarts a project's containers; the new state is shown at once. */
export async function runDockerAction(slug: string, action: 'start' | 'stop' | 'restart'): Promise<void> {
  const body = await postProjectAction(`/api/ui/docker/${encodeURIComponent(slug)}/${action}`, (j, status) => apiErrorMessage(j, { status }));
  if (body.docker) dockerStatus.set(body.docker as Docker);
}
