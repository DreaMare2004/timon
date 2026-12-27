/** The daemon half: what a messaging plugin imports in its `src/index.ts`. */
export { installMessaging, type Messaging, type MessagingOptions } from './plugin.js';
export {
  DriverError, isDriverError,
  type BotIdentity, type Button, type Driver, type DriverErrorCode, type DriverSession, type InboundEvent, type MessagingMode, type MessagingPlatform,
  type OfficialMode, type OutgoingFile, type OutgoingMessage, type OwnMode, type ReactionState, type RemoteFile, type Reply,
} from './driver.js';
export { discordDialect, escapeHtml, slackDialect, telegramDialect } from './dialects.js';
export { blockMassMentions, renderMarkdown, type Dialect } from './render.js';
export { patiently, sleep } from './pace.js';
