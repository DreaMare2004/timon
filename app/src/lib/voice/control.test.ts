/** What links the chat to whichever package runs the calls: nothing without one, and nothing left behind by one that goes. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  callControl, callControlView, callTurns, isCallOf, onCallControlEvent, registerCallControl, subscribeCallControl,
  type CallControl, type CallControlEvent, type CallControlView,
} from './control';
import { withJournaled, withLiveTurns, withoutTurns, type CallTurn } from './thread';

function fake(engine: string) {
  const listeners = new Set<() => void>();
  const events = new Set<(event: CallControlEvent) => void>();
  let view: CallControlView = { engine, call: null };
  const control: CallControl = {
    view: () => view, turns: () => [{ id: 'v_1', speaker: 'voice', text: engine }],
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    onEvent(listener) { events.add(listener); return () => { events.delete(listener); }; },
    start() {}, stop() {}, update() {},
  };
  return {
    control, listeners, events,
    set(next: CallControlView) { view = next; for (const listener of listeners) listener(); },
    tell(event: CallControlEvent) { for (const listener of events) listener(event); },
  };
}

test('no package, no button; one that leaves takes its call and its listeners along', () => {
  assert.equal(callControl(), null);
  assert.deepEqual(callControlView(), { engine: null, call: null });
  assert.deepEqual(callTurns(), []);
  let changes = 0;
  const heard: string[] = [];
  const offs = [subscribeCallControl(() => { changes += 1; }), onCallControlEvent((event) => { heard.push(event.type); })];
  const first = fake('Acme');
  const leaveFirst = registerCallControl(first.control);
  assert.equal(callControlView().engine, 'Acme');
  first.set({ engine: 'Acme', call: { state: 'live', missionId: null, draftKey: 'd' } });
  first.tell({ type: 'sent', missionId: 'm', draftKey: 'd' });
  assert.deepEqual([changes, heard], [2, ['sent']]);

  const second = fake('Other');
  const leaveSecond = registerCallControl(second.control);
  assert.deepEqual([first.listeners.size, first.events.size], [0, 0]);
  leaveFirst();
  assert.equal(callControlView().engine, 'Other', 'the one that left late does not take the next with it');
  leaveSecond();
  assert.equal(callControl(), null);
  for (const off of offs) off();
});

test('a call is that of a conversation by its mission, and by its thread until it has one', () => {
  const at = (missionId: string | null, draftKey = 'd'): CallControlView => ({ engine: 'A', call: { state: 'live', missionId, draftKey } });
  assert.equal(isCallOf(at(null), { missionId: null, draftKey: 'd' }), true);
  assert.equal(isCallOf(at('m'), { missionId: null, draftKey: 'd' }), true, 'the page has not taken the mission yet');
  assert.equal(isCallOf(at('m'), { missionId: 'm', draftKey: 'other' }), true, 'reopened from elsewhere');
  assert.equal(isCallOf(at('m'), { missionId: 'n', draftKey: 'd' }), false);
  assert.equal(isCallOf(at(null), { missionId: null, draftKey: 'other' }), false);
  assert.equal(isCallOf({ engine: 'A', call: null }, { missionId: null, draftKey: 'd' }), false);
});

test('spoken bubbles land once at their place: live, delegated, then written by the journal', () => {
  type Message = { id: string; content: string; role?: string };
  const create = (bubble: Message): Message => bubble;
  const turns: CallTurn[] = [{ id: 'v_1', speaker: 'user', text: 'hello' }, { id: 'v_2', speaker: 'voice', text: 'over it' }];
  const start: Message[] = [{ id: 'm1', content: 'before' }];
  const live = withLiveTurns(start, turns, (text) => text, create);
  assert.deepEqual(live.map((message) => message.id), ['m1', 'v_1', 'v_2']);
  assert.equal(withLiveTurns(live, turns, (text) => text, create), live, 'nothing new, nothing painted');
  const grown = withLiveTurns(live, [{ ...turns[0]!, text: 'hello you' }], (text) => text, create);
  assert.equal(grown[1]!.content, 'hello you');
  const sent = withoutTurns(grown, ['v_1', 'v_2']);
  assert.deepEqual(sent.map((message) => message.id), ['m1']);
  assert.equal(withoutTurns(sent, ['v_1']), sent);
  const written = withJournaled(sent, 'v_2', 'over', () => ({ id: 'v_2', content: 'over' }));
  assert.deepEqual(withJournaled(written, 'v_2', 'over it', () => ({ id: 'x', content: '' })).map((message) => message.content), ['before', 'over it']);
});
