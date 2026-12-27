/** System area `identity`: who is behind a request, and what they may do. */
import type { Request } from 'express';
import { reauthenticate } from '../plugins-bundled/http/auth.js';
import { delegationRefusal, UNKNOWN_CALLER } from '../delegation-guard.js';
import { dbApi } from '../db.js';
import { auditRequest } from '../users/audit-actor.js';
import { isMissionToken } from '../users/conversion-mission.js';
import { placeVisibility, type SharedPlace } from '../users/agent-access.js';
import { trackDeviceConnection } from '../users/device-connections.js';
import {
  forbidden, forbiddenBody, isPersonAuth, isSessionAuth, rejectIfDenied, rejectIfNotDaemonToken, rejectIfProjectDenied, rejectUnlessAny, requestHasPermission, requireAuth, viewerFromRequest,
} from '../users/identity.js';
import { trackLiveConnection } from '../users/live-connections.js';
import { userAllows } from '../users/permissions.js';
import { llmChoiceRefusal, missionOverrideAuthority, overrideAuthority, rejectOverride, spawnWideningDenied } from '../users/privileged-overrides.js';
import { rejectIfAgentDenied } from '../users/sharing-gate.js';
import { allOf, teamPlaceVisibility } from '../users/team-access.js';

type SeesPlace = (place: SharedPlace) => boolean;

export function open() {
  return {
    forbidden, forbiddenBody, isPersonAuth, isSessionAuth, rejectIfDenied, rejectIfNotDaemonToken, rejectUnlessAny, requestHasPermission, requireAuth,
    viewerFromRequest,
    /** Project sharing: true once the request was refused, for a project or for an agent of one. */
    rejectIfProjectDenied, rejectIfAgentDenied,
    /** What a mission may see beyond its team; `null` when nothing is hidden. */
    teamPlaceVisibility,
    /** The projects and agents a request may see: sharing for its account, and the team of a mission. `null` when nothing is hidden. */
    placesVisibleTo: (req: Request): SeesPlace | null => allOf(placeVisibility(viewerFromRequest(req)), teamPlaceVisibility(req)),
    auditRequest,
    /** Whether a mission speaks, for a gesture kept to people; and the logged refusal of a write beyond the caller's rights. */
    isMissionToken, rejectOverride,
    /** Whether an agent may hand work to another, and whether that work would hold more than its author. */
    delegationRefusal, spawnWideningDenied,
    /** What a caller, or the account a mission works for, may choose of a model, and the refusal of a choice beyond it. */
    llmChoiceRefusal, missionOverrideAuthority, overrideAuthority,
    /** The name of an account, for a list that says whose a thing is. */
    userName: (id: string): string | null => dbApi.getUserById(id)?.name ?? null,
    /** What `agents.delegatingAgent` answers when the mission of a caller is gone. */
    UNKNOWN_CALLER,
    /** What the account itself holds, whatever the credential of the request. */
    accountAllows: (user: { id: string; is_superadmin: boolean }, permission: string): boolean => (
      userAllows(user, dbApi.listPermissionsForUser(user.id), permission)),
    /** For a connection that outlives its request: who it is now, and closing it when its access or its device goes. */
    reauthenticate, trackDeviceConnection, trackLiveConnection,
  };
}
