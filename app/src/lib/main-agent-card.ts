/**
 * What the widget host persists the card of a fresh install under: the main
 * agent's chat, in the cockpit centre.
 *
 * The card is the package `agent-chat`'s, which keeps its own copy of the id
 * (`plugins/agent-chat/src/instances.ts`), as the daemon does for the row it
 * seeds at the end of onboarding (`orchestrator/src/onboarding-main-agent.ts`).
 *
 * `main` and not a UUID: the starter placement (`widget-defaults.ts`) has to
 * name the widget before the instance exists, so its id is a constant.
 */
export const MAIN_AGENT_WIDGET_ID = 'plugin:agent-chat:main';
