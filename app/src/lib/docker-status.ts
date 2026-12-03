/**
 * The containers of a project, as the daemon's Docker supervision reports
 * them. Moved here from the agents grid.
 */

import type { CwdReport } from '@/app/agents-grid/types';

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

export type Docker = CwdReport & {
  slug: string;
  state: DockerState;
  cwd: string | null;
  project: string | null;
  containers: DockerContainer[];
  url: string | null;
};
