import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../CapsLockModel.js', import.meta.url), 'utf8');
const model = vm.runInNewContext(source.replace('.pragma library', '')
    + '; ({ ledPaths, capsLockOn, screenIndexAt, placeBadge })');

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

test('placeBadge centers under the cursor and flips above it at the bottom edge', () => {
    const size = { width: 60, height: 40 };
    const screen = { width: 1000, height: 600 };
    assert.deepEqual({ ...model.placeBadge({ x: 500, y: 100 }, size, screen, 18, 8) }, { x: 470, y: 118 });
    // 560 + 18 + 40 runs past 600 - 8, so the badge goes above the pointer.
    assert.deepEqual({ ...model.placeBadge({ x: 500, y: 560 }, size, screen, 18, 8) }, { x: 470, y: 502 });
});

test('placeBadge stays inside the side margins next to a screen edge', () => {
    const size = { width: 60, height: 40 };
    const screen = { width: 1000, height: 600 };
    assert.deepEqual({ ...model.placeBadge({ x: 5, y: 100 }, size, screen, 18, 8) }, { x: 8, y: 118 });
    assert.deepEqual({ ...model.placeBadge({ x: 998, y: 100 }, size, screen, 18, 8) }, { x: 932, y: 118 });
});
