/** `_main` and the workspace hubs `_main.<ws>`: never attached to a project, so
 *  never a card. They stay reachable in the /agents constellation. */
export const isGlobalAgent = (name: string) => name === '_main' || name.startsWith('_main.');
