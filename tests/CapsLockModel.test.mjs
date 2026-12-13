import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../CapsLockModel.js', import.meta.url), 'utf8');
const model = vm.runInNewContext(source.replace('.pragma library', '')
    + '; ({ ledPaths, capsLockOn, screenIndexAt, placeCard })');

test('ledPaths drops blank lines and an unmatched glob', () => {
    assert.deepEqual([...model.ledPaths('/sys/class/leds/input3::capslock/brightness\n\n')],
        ['/sys/class/leds/input3::capslock/brightness']);
    assert.deepEqual([...model.ledPaths('/sys/class/leds/*::capslock/brightness\n')], []);
});

test('capsLockOn is on when any keyboard LED is lit and unknown with no readable LED', () => {
    assert.equal(model.capsLockOn(['0\n', '1\n']), true);
    assert.equal(model.capsLockOn(['0\n', '0\n']), false);
    // An unplugged keyboard reads empty; the other LED still decides.
    assert.equal(model.capsLockOn(['', '1\n']), true);
    assert.equal(model.capsLockOn(['', 'garbage']), null);
    assert.equal(model.capsLockOn([]), null);
});

test('screenIndexAt finds the screen under the cursor across uneven monitors', () => {
    const screens = [
        { x: 0, y: 0, width: 1920, height: 1080 },
        { x: 1920, y: -200, width: 1280, height: 1600 },
    ];
    assert.equal(model.screenIndexAt({ x: 1919, y: 500 }, screens), 0);
    assert.equal(model.screenIndexAt({ x: 1920, y: 500 }, screens), 1);
    // Above the first screen but inside the taller second one's span only.
    assert.equal(model.screenIndexAt({ x: 2000, y: -100 }, screens), 1);
    assert.equal(model.screenIndexAt({ x: 100, y: -100 }, screens), -1);
});

test('placeCard sits below-right of the cursor and flips at the far edges', () => {
    const size = { width: 200, height: 40 };
    const screen = { width: 1000, height: 600 };
    assert.deepEqual({ ...model.placeCard({ x: 100, y: 100 }, size, screen, 18, 8) }, { x: 118, y: 118 });
    // Near the right edge only x flips, to the cursor's left.
    assert.deepEqual({ ...model.placeCard({ x: 900, y: 100 }, size, screen, 18, 8) }, { x: 682, y: 118 });
    // In the bottom-right corner both flip.
    assert.deepEqual({ ...model.placeCard({ x: 990, y: 590 }, size, screen, 18, 8) }, { x: 772, y: 532 });
});

test('placeCard clamps inside the margin when neither side fits', () => {
    const size = { width: 300, height: 40 };
    const screen = { width: 320, height: 600 };
    assert.deepEqual({ ...model.placeCard({ x: 160, y: 0 }, size, screen, 18, 8) }, { x: 8, y: 18 });
});
