import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FIRE_STOPS,
  POLICE_BLUE,
  POLICE_RED,
  RGB_CYCLE_COLORS,
  SPLIT_CYAN,
  SPLIT_GREEN,
  SPLIT_MAGENTA,
  SPLIT_RED,
  resolveStrobePanelHex,
} from './strobeColor';

test('solid mode always returns the chosen strobeColor', () => {
  const hex = resolveStrobePanelHex(4, 1.25, {
    mode: 'solid',
    strobeColor: '#06b6d4',
    primaryColor: '#ff0000',
    secondaryColor: '#00ff00',
  });
  assert.equal(hex, '#06b6d4');
});

test('dual mode alternates cleanly between primaryColor and secondaryColor across adjacent panels', () => {
  const a = resolveStrobePanelHex(0, 0, {
    mode: 'dual',
    strobeColor: '#ffffff',
    primaryColor: '#f59e0b',
    secondaryColor: '#3b82f6',
  });
  const b = resolveStrobePanelHex(1, 0, {
    mode: 'dual',
    strobeColor: '#ffffff',
    primaryColor: '#f59e0b',
    secondaryColor: '#3b82f6',
  });
  assert.notEqual(a, b);
  assert.ok([a, b].includes('#f59e0b'));
  assert.ok([a, b].includes('#3b82f6'));
});

test('police mode splits left and right 6-panel halves into red and blue', () => {
  const left = resolveStrobePanelHex(0, 0, {
    mode: 'police',
    strobeColor: '#ffffff',
    primaryColor: '#ffffff',
    secondaryColor: '#000000',
  });
  const right = resolveStrobePanelHex(11, 0, {
    mode: 'police',
    strobeColor: '#ffffff',
    primaryColor: '#ffffff',
    secondaryColor: '#000000',
  });
  assert.equal(left, POLICE_RED);
  assert.equal(right, POLICE_BLUE);
});

test('rainbow and rgb-cycle return valid 6-digit hex colors', () => {
  const rain = resolveStrobePanelHex(3, 0.7, {
    mode: 'rainbow',
    strobeColor: '#ffffff',
    primaryColor: '#ffffff',
    secondaryColor: '#000000',
  });
  assert.match(rain, /^#[0-9a-f]{6}$/i);

  const rgb = resolveStrobePanelHex(2, 0.5, {
    mode: 'rgb-cycle',
    strobeColor: '#ffffff',
    primaryColor: '#ffffff',
    secondaryColor: '#000000',
  });
  assert.ok((RGB_CYCLE_COLORS as readonly string[]).includes(rgb));
});

test('split-rg, split-cm, and fire return expected strobe colors', () => {
  const rgLeft = resolveStrobePanelHex(1, 0, {
    mode: 'split-rg',
    strobeColor: '#ffffff',
    primaryColor: '#000000',
    secondaryColor: '#000000',
  });
  const rgRight = resolveStrobePanelHex(10, 0, {
    mode: 'split-rg',
    strobeColor: '#ffffff',
    primaryColor: '#000000',
    secondaryColor: '#000000',
  });
  assert.equal(rgLeft, SPLIT_RED);
  assert.equal(rgRight, SPLIT_GREEN);

  const cmLeft = resolveStrobePanelHex(0, 0, {
    mode: 'split-cm',
    strobeColor: '#ffffff',
    primaryColor: '#000000',
    secondaryColor: '#000000',
  });
  const cmRight = resolveStrobePanelHex(9, 0, {
    mode: 'split-cm',
    strobeColor: '#ffffff',
    primaryColor: '#000000',
    secondaryColor: '#000000',
  });
  assert.equal(cmLeft, SPLIT_CYAN);
  assert.equal(cmRight, SPLIT_MAGENTA);

  const fire = resolveStrobePanelHex(5, 0.4, {
    mode: 'fire',
    strobeColor: '#ffffff',
    primaryColor: '#000000',
    secondaryColor: '#000000',
  });
  assert.ok((FIRE_STOPS as readonly string[]).includes(fire));
});
