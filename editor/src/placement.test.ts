import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeAbove, placeAside, placeBeside } from './placement.ts';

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

test('tooltips open above an element or beside a row, and elsewhere when there is no room', () => {
  const tooltip = { width: 200, height: 60 };
  assert.deepEqual(placeAbove(box(100, 300), tooltip, desktop), { left: 100, top: 232 });
  assert.deepEqual(placeAbove(box(1150, 20), tooltip, desktop), { left: 992, top: 48 });
  assert.deepEqual(placeAbove(box(50, 40, 200, 740), tooltip, desktop), { left: 258, top: 40 });
  assert.deepEqual(placeAside(box(900, 300, 280), tooltip, desktop), { left: 692, top: 300 });
});

test('tooltips never cover their element, wherever it is', () => {
  const tooltip = { width: 250, height: 80 };
  const sizes = [[10, 18], [60, 18], [280, 30], [740, 24], [500, 320], [200, 540]];
  for (const place of [placeAbove, placeAside]) {
    for (const [width, height] of sizes) {
      for (let left = 0; left <= desktop.width - width; left += 37) {
        for (let top = 0; top <= desktop.height - height; top += 29) {
          const anchor = box(left, top, width, height);
          const p = place(anchor, tooltip, desktop);
          const isOutside = p.left + tooltip.width <= anchor.left || p.left >= anchor.right
            || p.top + tooltip.height <= anchor.top || p.top >= anchor.bottom;
          const isOnScreen = p.left >= 0 && p.top >= 0 && p.left + tooltip.width <= desktop.width && p.top + tooltip.height <= desktop.height;
          assert.ok(isOutside && isOnScreen, JSON.stringify({ anchor, p }));
        }
      }
    }
  }
});
