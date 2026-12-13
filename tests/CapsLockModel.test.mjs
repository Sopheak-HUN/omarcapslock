import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../CapsLockModel.js', import.meta.url), 'utf8');
const model = vm.runInNewContext(source.replace('.pragma library', '')
    + '; ({ ledPaths, capsLockOn, screenIndexAt, windowRect, placeBadge })');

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

test('windowRect reads hyprctl activewindow and rejects no window or bad output', () => {
    assert.deepEqual({ ...model.windowRect('{"at": [17, 38], "size": [1886, 1030], "title": "x"}') },
        { x: 17, y: 38, width: 1886, height: 1030 });
    assert.equal(model.windowRect('{}'), null);
    assert.equal(model.windowRect('not json'), null);
    assert.equal(model.windowRect('{"at": [0, 0], "size": [0, 500]}'), null);
});

test('placeBadge centers across the window just above its bottom edge', () => {
    const size = { width: 60, height: 40 };
    const screen = { width: 1000, height: 600 };
    // An off-center window: centered on the window, not the screen.
    assert.deepEqual({ ...model.placeBadge({ x: 100, y: 50, width: 300, height: 400 }, size, screen, 48, 8) },
        { x: 220, y: 362 });
});

test('placeBadge keeps the badge on screen for a window running off it', () => {
    const size = { width: 60, height: 40 };
    const screen = { width: 1000, height: 600 };
    // A floating window hanging past the bottom-right corner.
    assert.deepEqual({ ...model.placeBadge({ x: 900, y: 400, width: 400, height: 400 }, size, screen, 48, 8) },
        { x: 932, y: 552 });
});
