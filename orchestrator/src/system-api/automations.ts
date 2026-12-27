/**
 * System area `automations`: what every work without a person shares, however
 * it starts. Its life told to the plugins, and the rule on what an agent sets up.
 */
import { automationOriginOf, emitAutomationEvent } from '../plugins/automation-events.js';
import { bypassMission, missionBypasses, traceUnattended, unattendedMessage } from '../triggers/unattended.js';

export function open() {
  return {
    automationOriginOf, emitAutomationEvent,
    /** The mission of a request that runs with no safeguards, and the trace such a mission leaves. */
    bypassMission, missionBypasses, traceUnattended, unattendedMessage,
  };
}
