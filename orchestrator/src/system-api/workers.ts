/**
 * System area `workers`: keeping a process of the app alive beside the daemon.
 * Where the app is, the Node it runs on and how its entry points start are the
 * web server's own answers (`web-app`), so a worker follows it on every install.
 */
import { config } from '../config/load.js';
import { daemonMessage } from '../daemon-message.js';
import { MAX_RESTARTS, RESTART_WINDOW_MS, superviseChild } from '../kernel/child-supervisor.js';
import { CHANNELS_DIR, TIMON_HOME } from '../paths.js';
import { nodeRuntime } from '../host/node-runtime.js';
import { channelChats, channelCursor, channelImported, importChannel, type ChannelImport } from '../plugins/channel-import.js';
import { appDirOf } from '../web-app/control.js';
import { appEntryArgs, appEntryRunnable } from '../web-app/launch.js';
import { daemonSecretEnv } from '../secrets/daemon-secret.js';
import type { SystemScope } from './index.js';

export type { TimonConfig } from '../config/schema.js';
export type { NodeRuntime } from '../host/node-runtime.js';

export function open({ pluginId }: SystemScope) {
  return {
    /** What the app's own channel worker left, for the package that takes its bots over (`plugins/channel-import.ts`). */
    channelCursor, channelChats, channelImported,
    importChannel: (channel: ChannelImport) => importChannel(pluginId, channel),
    config, home: TIMON_HOME, channelsDir: CHANNELS_DIR,
    appDirOf, appEntryArgs, appEntryRunnable, nodeRuntime,
    /** Restarts the child when it falls, and alerts when it keeps falling. Returns its stop: the caller owns it. */
    supervise: superviseChild, MAX_RESTARTS, RESTART_WINDOW_MS, daemonMessage,
    /** The one secret of the daemon a channel worker needs; the others stay closed. */
    botSecretEnv: () => daemonSecretEnv(['TELEGRAM_BOT_TOKEN']),
  };
}
