/** System area `projects`: the registered projects, their folder, what is recorded of each, whether work already happens in a folder, and which of them a caller may see. */
import { listAgents, missionTurnActive } from '../agent.js';
import { isKnownCwd } from '../known-cwd.js';
import { parseTimeBound } from '../mission-search.js';
import { projectDir } from '../paths.js';
import { projectUsage } from '../project-usage.js';
import { reportOf, resolveProjectCwd } from '../project-cwd.js';
import { autoColorFor, listProjects, readMeta, writeMeta } from '../projects.js';
import { dbApi } from '../db.js';
import { visibleProjectSlugs } from '../users/project-access.js';
import { listWorkspaceRecords } from '../workspaces.js';
import { boundMethods } from './bound.js';

export function open() {
  return {
    autoColorFor, isKnownCwd, listProjects, projectDir, readMeta, reportOf, resolveProjectCwd,
    visibleProjectSlugs, writeMeta,
    /** What happens on them: the agents filed under each, their missions, and the workspaces that group them. */
    ...boundMethods(dbApi, ['lastActivityByAgent', 'listActiveMissions', 'listProjectRows', 'missionStartsByDay']),
    listAgents, listWorkspaceRecords, missionTurnActive,
    /** What the missions of one consumed since a date, and the reading of that date (`7d`, an ISO date, an epoch). */
    parseTimeBound, projectUsage,
  };
}
