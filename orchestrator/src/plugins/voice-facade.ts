import type { Request } from 'express';
import { isPersonAuth } from '../users/identity.js';
import { currentPluginUser, outsidePluginRequest, pluginCallByPerson } from './als.js';
import type { VoiceHostApi, VoiceUtterance } from './sdk-contract/voice.js';

type Speaker = Parameters<VoiceHostApi['onAnswer']>[1];
type Listener = Parameters<VoiceHostApi['onCallEnded']>[0];
type Call = { person: string; pluginId: string; engineId: string; answers: Map<string, Promise<boolean>> };
const calls = new Map<string, Call>();
/** A page an agent sends its user to. `id`: the card that stands for it. */
export type CallPage = { id: string; path: string; params: Record<string, string> };
/**
 * `opened`: on the screen that holds the call. `asked`: the voice asks the person
 * first. `null`: this person holds no call with this mission.
 */
type PageHandler = (userId: string, missionId: string, page: CallPage, suggested: boolean) => 'opened' | 'asked' | null;
let pageHandler: PageHandler | null = null;

/** Offers a page to the live call of `userId` with `missionId`. The caller has checked that the person may open it. */
export function pageInCall(...offer: Parameters<PageHandler>): ReturnType<PageHandler> {
  return pageHandler?.(...offer) ?? null;
}
const speakers = new Map<string, Speaker>();
const listeners = new Set<{ pluginId: string; listener: Listener }>();
/** Answers an engine is saying. No deadline: `false` makes the page say it, so a long one would be heard twice. */
type Waiter = { callId: string; key: string; say: Speaker; release: () => void };
const waiting = new Set<Waiter>();

function release(concerns: (waiter: Waiter) => boolean) {
  for (const waiter of [...waiting]) if (concerns(waiter)) waiter.release();
}

function person(request: unknown) {
  const auth = (request as Request | null)?.auth;
  return isPersonAuth(auth) ? auth.user?.id : undefined;
}

export function voiceFor(pluginId: string, engines: readonly { id: string }[], unload: (dispose: () => void) => void): VoiceHostApi {
  const declares = (id: string) => engines.some(e => e.id === id);
  return {
    ownsCall(request, callId) {
      const call = calls.get(callId);
      return !!call && call.pluginId === pluginId && declares(call.engineId) && pluginCallByPerson()
        && currentPluginUser()?.id === call.person && person(request) === call.person;
    },
    onAnswer(engineId, say) {
      const key = pluginId + ':' + engineId;
      if (!declares(engineId) || typeof say !== 'function' || speakers.has(key)) throw new Error('Invalid or occupied voice engine');
      speakers.set(key, say);
      const dispose = () => { if (speakers.get(key) === say) speakers.delete(key); };
      // Unregistering lets a running answer finish. Unloading does not: its engine is gone.
      unload(() => {
        dispose();
        release(waiter => waiter.key === key && waiter.say === say);
      });
      return dispose;
    },
    onCallEnded(listener) {
      if (typeof listener !== 'function') throw new TypeError('Expected a call listener');
      const entry = { pluginId, listener };
      listeners.add(entry);
      const dispose = () => { listeners.delete(entry); };
      unload(dispose);
      return dispose;
    },
  };
}

/** Only the trusted call host can create calls or deliver answers. */
export function callControl() {
  const owned = new Set<string>();
  let pages: PageHandler | null = null;
  function end(callId: string) {
    if (!owned.delete(callId)) return;
    const call = calls.get(callId);
    calls.delete(callId);
    release(waiter => waiter.callId === callId);
    for (const entry of [...listeners]) {
      if (entry.pluginId !== call?.pluginId) continue;
      try { outsidePluginRequest(() => Promise.resolve(entry.listener(callId)).catch(() => {})); }
      catch { /* The call has already ended. */ }
    }
  }
  return {
    begin(request: unknown, callId: string, pluginId: string, engineId: string) {
      const owner = person(request);
      if (!owner || !callId || calls.has(callId)) return false;
      calls.set(callId, { person: owner, pluginId, engineId, answers: new Map() });
      owned.add(callId);
      return true;
    },
    /** `false`: the engine did not say it, or the call is over. Lasts as long as the engine speaks. */
    async answer(callId: string, utterance: VoiceUtterance): Promise<boolean> {
      const call = calls.get(callId);
      if (!call || !owned.has(callId)) return false;
      const prior = call.answers.get(utterance.id);
      if (prior) return prior;
      const key = call.pluginId + ':' + call.engineId;
      const say = speakers.get(key);
      if (!say) return false;
      const result = outsidePluginRequest(async () => {
        const waiter: Waiter = { callId, key, say, release() {} };
        const over = new Promise<false>(resolve => { waiter.release = () => resolve(false); });
        waiting.add(waiter);
        try {
          return await Promise.race([say(callId, { ...utterance }), over]) === true;
        } catch { return false; }
        finally { waiting.delete(waiter); }
      });
      call.answers.set(utterance.id, result);
      return result;
    },
    end,
    /** The host decides what becomes of a page during a call. */
    onPage(handler: PageHandler): void { pages = pageHandler = handler; },
    dispose() {
      for (const id of owned) end(id);
      if (pageHandler === pages) pageHandler = null;
    },
  };
}
