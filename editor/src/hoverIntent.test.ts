import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { createHoverIntent, SHOW_DELAY, SWITCH_DELAY } from './hoverIntent.ts';

let shown: (string | null)[];
let intent: ReturnType<typeof createHoverIntent<string>>;

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout'] });
  shown = [];
  intent = createHoverIntent((target) => shown.push(target));
});

test('shows after a delay, then switches faster', () => {
  intent.enter('a');
  mock.timers.tick(SHOW_DELAY - 1);
  assert.deepEqual(shown, []);
  mock.timers.tick(1);
  intent.enter('b');
  mock.timers.tick(SWITCH_DELAY);
  assert.deepEqual(shown, ['a', 'b']);
});

test('passing over targets shows nothing', () => {
  for (const target of ['a', 'b', 'c', null]) {
    intent.enter(target);
    mock.timers.tick(SHOW_DELAY / 2);
  }
  mock.timers.tick(SHOW_DELAY);
  assert.deepEqual(shown, []);
});

test('moving around within a target does not restart the delay', () => {
  for (let i = 0; i < 5; i++) {
    intent.enter('a');
    mock.timers.tick(SHOW_DELAY / 5);
  }
  assert.deepEqual(shown, ['a']);
});

test('a dismissed target stays hidden until it is entered again', () => {
  intent.enter('a');
  mock.timers.tick(SHOW_DELAY);
  intent.dismiss();
  intent.enter('a');
  mock.timers.tick(SHOW_DELAY);
  assert.deepEqual(shown, ['a', null]);
  intent.enter(null);
  intent.enter('a');
  mock.timers.tick(SHOW_DELAY);
  assert.deepEqual(shown, ['a', null, 'a']);
});

test('clicking before the delay is over prevents showing', () => {
  intent.enter('a');
  intent.dismiss();
  mock.timers.tick(SHOW_DELAY);
  assert.deepEqual(shown, []);
});

test('stays while the pointer is on the tooltip, even after crossing something on the way', () => {
  intent.enter('a');
  mock.timers.tick(SHOW_DELAY);
  intent.enter('b');
  intent.hold();
  mock.timers.tick(SHOW_DELAY);
  assert.deepEqual(shown, ['a']);
  intent.enter('b');
  mock.timers.tick(SWITCH_DELAY);
  assert.deepEqual(shown, ['a', 'b']);
});

test('scrolling hides the old target but not one that was just focused', () => {
  intent.enter('a');
  mock.timers.tick(SHOW_DELAY);
  intent.enter('b');
  intent.hide();
  mock.timers.tick(SWITCH_DELAY);
  assert.deepEqual(shown, ['a', null, 'b']);
});
