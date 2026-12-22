import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeAbove, placeBeside } from './placement.ts';

const popover = { width: 300, height: 400 };
const desktop = { width: 1200, height: 800 };
const phone = { width: 375, height: 700 };
const box = (left: number, top: number, width = 50, height = 20) => ({ left, top, right: left + width, bottom: top + height });

test('opens to the right, or to the left when there is no room', () => {
  assert.deepEqual(placeBeside(box(100, 300), popover, desktop), { left: 158, top: 244 });
  assert.deepEqual(placeBeside(box(1000, 300), popover, desktop), { left: 692, top: 244 });
});

test('stays on screen next to anchors at the edges', () => {
  assert.equal(placeBeside(box(100, 5), popover, desktop).top, 8);
  assert.equal(placeBeside(box(100, 780), popover, desktop).top, 392);
});

test('opens below or above when neither side has room', () => {
  assert.deepEqual(placeBeside(box(100, 100), popover, phone), { left: 67, top: 128 });
  assert.deepEqual(placeBeside(box(100, 600), popover, phone), { left: 67, top: 192 });
});

test('stays on screen when it fits nowhere', () => {
  assert.deepEqual(placeBeside(box(100, 150), popover, { width: 375, height: 420 }), { left: 67, top: 12 });
  assert.deepEqual(placeBeside(box(10, 10), { width: 359, height: 384 }, { width: 375, height: 400 }), { left: 8, top: 8 });
});

test('tooltips open above, or below at the top of the screen', () => {
  const tooltip = { width: 200, height: 60 };
  assert.deepEqual(placeAbove(box(100, 300), tooltip, desktop), { left: 100, top: 232 });
  assert.deepEqual(placeAbove(box(1150, 20), tooltip, desktop), { left: 992, top: 48 });
});
