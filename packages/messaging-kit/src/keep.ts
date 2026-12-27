/**
 * What a connection keeps. Its settings hold nothing secret; its credentials
 * and the private key of its relay identity are sealed by Timon for this
 * plugin alone, and never go back to a screen.
 */
import { randomBytes } from 'node:crypto';
import type { PluginContext, PluginJsonObject, PluginJsonValue } from '../../sdk/src/index.js';
import { knownLanguage } from './chat-texts.js';
import type { BotIdentity, MessagingMode, MessagingPlatform } from './driver.js';
import { relayOrigin } from './relay/protocol.js';

export type ConnectionConfig = {
  mode: MessagingMode;
  /** Prefix of this connection's secrets. It names them, it opens nothing. */
  vault: string;
  /** Of the words said in the chat. */
  language: string;
  bot?: BotIdentity;
  /** The relay the connection was made with: its routes are there. */
  relay?: string;
  /** Changed with the credentials, so that Timon opens the connection again. */
  renewed?: number;
  /** What the platform itself keeps. */
  own: PluginJsonObject;
};

const VAULT = /^[a-f0-9]{16}$/;
export const newVault = (): string => randomBytes(8).toString('hex');

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

export function parseConfig(platform: MessagingPlatform, value: unknown): ConnectionConfig {
  if (!isObject(value) || typeof value.vault !== 'string' || !VAULT.test(value.vault)) throw new Error('Invalid connection settings');
  const { mode, vault, bot, relay, renewed } = value;
  if ((mode !== 'own' && mode !== 'official') || !platform[mode]) throw new Error('This platform has no such mode');
  if (mode === 'official' && typeof relay !== 'string') throw new Error('The relay of this connection is missing');
  const parsedBot = isObject(bot) && typeof bot.id === 'string' && typeof bot.name === 'string'
    ? { id: bot.id.slice(0, 256), name: bot.name.slice(0, 256), ...(typeof bot.url === 'string' && /^https:\/\//.test(bot.url) ? { url: bot.url.slice(0, 2_048) } : {}) }
    : undefined;
  if (mode === 'own' && !parsedBot) throw new Error('The bot of this connection is missing');
  return {
    mode, vault, language: knownLanguage(value.language),
    ...(parsedBot ? { bot: parsedBot } : {}),
    ...(typeof relay === 'string' ? { relay: relayOrigin(relay) } : {}),
    ...(typeof renewed === 'number' ? { renewed } : {}),
    own: platform.own?.parseConfig && mode === 'own' ? platform.own.parseConfig(value.own ?? {}) : {},
  };
}

/** The settings as Timon stores them. */
export const asJson = (config: ConnectionConfig): PluginJsonObject => JSON.parse(JSON.stringify(config)) as PluginJsonObject;

export const RELAY_KEY = 'relay';

export class Vault {
  constructor(private readonly secrets: PluginContext['storage']['secrets']) {}

  async write(vault: string, values: Readonly<Record<string, string>>): Promise<void> {
    for (const [name, value] of Object.entries(values)) await this.secrets.set(`${vault}.${name}`, value);
  }
  /** Throws when one is missing: a connection does not open with half of its credentials. */
  async read(vault: string, names: readonly string[]): Promise<Record<string, string>> {
    const values: Record<string, string> = {};
    for (const name of names) {
      const value = await this.secrets.get(`${vault}.${name}`);
      if (value === undefined) throw new Error('The credentials of this connection are missing: enter them again');
      values[name] = value;
    }
    return values;
  }
  async erase(vault: string, names: readonly string[]): Promise<void> {
    for (const name of names) await this.secrets.delete(`${vault}.${name}`);
  }
}

/** Takes credentials out of a text: the address of a request, quoted by an error, can hold one. */
export function scrubber(values: readonly string[]): (text: string) => string {
  const hidden = [...new Set(values.flatMap((value) => [value, encodeURIComponent(value)]))].filter((value) => value.length >= 4).sort((a, b) => b.length - a.length);
  return (text) => hidden.reduce((clean, value) => clean.replaceAll(value, '***'), text);
}

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error)).slice(0, 500);

/** The network of the plugin. A manifest without `http:outbound` is a mistake to say, not to crash on. */
export function networkOf(ctx: Pick<PluginContext, 'fetch'>): typeof globalThis.fetch {
  if (!ctx.fetch) throw new Error('The manifest of this plugin does not declare the http:outbound capability');
  return ctx.fetch;
}

/** A setting the manifest may declare: `relayUrl`. */
export const DEFAULT_RELAY = 'https://relay.timon-ai.com';

export function relayAddress(ctx: Pick<PluginContext, 'can' | 'settings'>): string {
  const set: PluginJsonValue | undefined = ctx.can('settings') ? ctx.settings.get('relayUrl') : undefined;
  return relayOrigin(typeof set === 'string' && set.trim() ? set.trim() : DEFAULT_RELAY);
}
