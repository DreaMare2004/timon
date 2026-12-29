import assert from 'node:assert/strict';
import test from 'node:test';
import { COLORS, creationPatch, initialDraft, lookOf, namePool, PRESETS, randomName, surprise } from './agent-draft';

const accessories = { assist: 'clipboard', code: 'coffee', watch: 'telescope', write: 'quill', custom: 'none' };
const jobs = { assist: /priorities/, code: /project/, watch: /sources/, write: /draft/, custom: /task/ };

test('custom is ready by default and each preset sends only its look and English brief', () => {
  assert.equal(initialDraft().preset, 'custom');
  assert.deepEqual(PRESETS, Object.keys(accessories));
  for (const preset of PRESETS) {
    const patch = creationPatch({ ...initialDraft(), preset });
    assert.deepEqual(Object.keys(patch).sort(), ['directives', 'look']);
    assert.equal(patch.look.acc, accessories[preset]);
    const [marker, brief, consent] = patch.directives.split('\n');
    assert.equal(marker, `Onboarding preset: ${preset}`);
    assert.match(brief!, jobs[preset]);
    assert.match(brief!, /Do not/);
    assert.equal(consent, 'Always ask before sending, publishing or buying.');
    assert.doesNotMatch(patch.directives, /mail|calendar/i);
  }
});

test('a change of job keeps a drawn name, shape and fur, replacing the eyes and accessory', () => {
  const draft = surprise({ ...initialDraft(), name: 'Nova' }, namePool('Nova, Pixel ,, Ziggy'), () => 0);
  assert.equal(draft.name, 'Pixel');
  const look = lookOf(draft);
  assert.notEqual(look.shape, lookOf(initialDraft()).shape);
  assert.notEqual(look.color, lookOf(initialDraft()).color);
  assert.ok(COLORS.some((color) => color === look.color));
  for (const preset of PRESETS) {
    const changed = { ...draft, preset };
    assert.deepEqual(creationPatch(changed).look, { ...look, eyes: preset === 'code' ? 'code' : 'pill', acc: accessories[preset] });
    assert.equal(changed.name, 'Pixel');
  }
  assert.equal(randomName(['Solo'], 'Solo'), 'Solo');
});
