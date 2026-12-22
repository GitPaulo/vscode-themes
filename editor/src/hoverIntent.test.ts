import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { createHoverIntent, REST_DELAY, REST_TOLERANCE } from './hoverIntent.ts';

let shown: (string | null)[];
let intent: ReturnType<typeof createHoverIntent<string>>;
const at = (clientX: number) => ({ clientX, clientY: 0 });

beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ['setTimeout'] });
  shown = [];
  intent = createHoverIntent((target) => shown.push(target));
});

test('shows once the pointer rests, and hides as soon as it leaves', () => {
  intent.enter('a', at(0));
  mock.timers.tick(REST_DELAY - 1);
  assert.deepEqual(shown, []);
  mock.timers.tick(1);
  assert.deepEqual(shown, ['a']);
  intent.enter('b', at(50));
  assert.deepEqual(shown, ['a', null]);
  mock.timers.tick(REST_DELAY);
  assert.deepEqual(shown, ['a', null, 'b']);
});

test('shows nothing while the pointer keeps moving within a target', () => {
  intent.enter('a', at(0));
  for (let x = 10; x < 200; x += 10) {
    mock.timers.tick(REST_DELAY / 2);
    intent.move(at(x));
  }
  assert.deepEqual(shown, []);
  mock.timers.tick(REST_DELAY);
  assert.deepEqual(shown, ['a']);
});

test('a slightly shaking hand counts as resting', () => {
  intent.enter('a', at(0));
  for (let i = 0; i < 5; i++) {
    intent.enter('a', at(i));
    intent.move(at(i % 2 ? REST_TOLERANCE : 0));
    mock.timers.tick(REST_DELAY / 5);
  }
  assert.deepEqual(shown, ['a']);
});

test('moving within a target that is shown changes nothing', () => {
  intent.enter('a', at(0));
  mock.timers.tick(REST_DELAY);
  intent.move(at(100));
  mock.timers.tick(REST_DELAY);
  assert.deepEqual(shown, ['a']);
});

test('a dismissed target stays hidden until it is entered again', () => {
  intent.enter('a', at(0));
  mock.timers.tick(REST_DELAY);
  intent.dismiss();
  intent.enter('a', at(0));
  intent.move(at(100));
  mock.timers.tick(REST_DELAY);
  assert.deepEqual(shown, ['a', null]);
  intent.enter(null);
  intent.enter('a', at(0));
  mock.timers.tick(REST_DELAY);
  assert.deepEqual(shown, ['a', null, 'a']);
});

test('clicking before the pointer has rested prevents showing', () => {
  intent.enter('a', at(0));
  intent.dismiss();
  intent.move(at(100));
  mock.timers.tick(REST_DELAY);
  assert.deepEqual(shown, []);
});

test('scrolling does not cancel a target that was just focused', () => {
  intent.enter('a');
  intent.hide();
  mock.timers.tick(REST_DELAY);
  assert.deepEqual(shown, ['a']);
  intent.hide();
  assert.deepEqual(shown, ['a', null]);
});
