/**
 * System area `triggers`: what a trigger is, what is stored of each, and the
 * engine that runs one. They stay in the daemon: the routines are triggers too,
 * and plugins make and follow some (`ctx.triggers`, `ctx.businessEvents`).
 * Nothing fires until somebody starts the sources.
 */
import { moduleActive } from '../kernel/module-state.js';
import { registerTriggerWebhook, unauthenticatedHooksPossible } from '../triggers/webhook.js';
import { ACTION_UNAVAILABLE, actionProvider, grantsAllow } from '../triggers/actions.js';
import { eventTriggerUnavailable, listBusinessEvents, startBusinessEventSource } from '../triggers/business-events.js';
import { armSchedules, nextScheduleAt, stopCoalescing, tickSchedules } from '../triggers/engine.js';
import { createEventDispatcher } from '../triggers/events.js';
import { startWebhookOutbox, webhookUrlRefusal } from '../triggers/outbound.js';
import {
  ACTION_PERMISSION, actionSchema, providedSecretSchema, scheduleCadenceProblem, testTriggerSchema, TRIGGER_SOURCES, triggerDefinitionSchema,
  updateTriggerSchema,
} from '../triggers/schema.js';
import { pinScripts, scriptApprovalState, scriptCwd, stopScripts } from '../triggers/script-run.js';
import { generateSecret } from '../triggers/signature.js';
import {
  deleteTrigger, disableUnapprovedAgentTriggers, getScriptPins, getTriggerRow, insertTrigger, listDeliveries, listTriggerRows, parseTrigger,
  sealLegacyTriggerSecrets, setScriptPins, setTriggerOutboundSecret, setTriggerSecret, updateTriggerRow,
} from '../triggers/store.js';
import { runTriggerTest } from '../triggers/test-run.js';
import { PLUGIN_OWNER_PREFIX } from '../users/api-tokens.js';
import { thirdPartyPluginVisible } from '../users/surfaces.js';

export type { TriggerAction, TriggerDefinition, TriggerSource } from '../triggers/schema.js';
export type { ScriptPin, TriggerRow, UnapprovedTrigger } from '../triggers/store.js';

type Viewer = Parameters<typeof thirdPartyPluginVisible>[0];

export function open() {
  return {
    ACTION_PERMISSION, TRIGGER_SOURCES, actionSchema, providedSecretSchema, scheduleCadenceProblem, testTriggerSchema, triggerDefinitionSchema,
    updateTriggerSchema,
    deleteTrigger, getScriptPins, getTriggerRow, insertTrigger, listDeliveries, listTriggerRows, parseTrigger, setScriptPins,
    setTriggerOutboundSecret, setTriggerSecret, updateTriggerRow,
    /** Rows written before a rule: their secrets sealed, an agent's own that nobody switched on put off. */
    sealLegacyTriggerSecrets, disableUnapprovedAgentTriggers,
    ACTION_UNAVAILABLE, actionProvider, grantsAllow, generateSecret, nextScheduleAt, pinScripts, runTriggerTest, scriptApprovalState, scriptCwd,
    unauthenticatedHooksPossible, webhookUrlRefusal,
    eventTriggerUnavailable,
    /** The plugin events this viewer may name in a trigger: those of the plugins they may use. */
    businessEventsFor: (viewer: Viewer) => listBusinessEvents((id) => thirdPartyPluginVisible(viewer, id)),
    ownedByPlugin: (row: { owner_user_id: string | null }): boolean => row.owner_user_id?.startsWith(PLUGIN_OWNER_PREFIX) === true,
    /** Whether the triggers run: the package may be off or uninstalled. */
    triggersOn: (): boolean => moduleActive('@timon/triggers'),
    /** The public entry of the webhooks, which checks each call itself. */
    registerTriggerWebhook,
    /** The sources and what they leave running; each `start` returns its stop. */
    armSchedules, tickSchedules, createEventDispatcher, startBusinessEventSource, startWebhookOutbox, stopCoalescing, stopScripts,
  };
}
