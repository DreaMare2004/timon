import { DriverError } from '../../../packages/messaging-kit/src/index.js';

/** Whose token it is: the number before the colon is public, the rest is not. */
export function botId(token: string): string {
  if (!/^[1-9]\d{0,15}:[A-Za-z0-9_-]+$/.test(token)) throw new DriverError('not_allowed', 'This is not a token of BotFather');
  return token.split(':')[0]!;
}
