import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampDivisionDims,
  divideRgbaBuffer,
  pickPaletteFromCells,
  sampleCellForMover,
} from './imageDivision';

test('divideRgbaBuffer splits a 2x2 RGBA buffer into exact RGB cells and luminance', () => {
  const rgba = new Uint8ClampedArray([
    255, 0, 0, 255,   0, 255, 0, 255,
    0, 0, 255, 255,   255, 255, 255, 255,
  ]);
  const cells = divideRgbaBuffer(rgba, 2, 2, 2, 2);
  assert.equal(cells.length, 4);
  assert.equal(cells[0].hex, '#ff0000');
  assert.equal(cells[1].hex, '#00ff00');
  assert.equal(cells[2].hex, '#0000ff');
  assert.equal(cells[3].hex, '#ffffff');
  assert.equal(cells[3].luminance, 1);
  assert.ok(cells[0].luminance < cells[1].luminance);
});

test('clampDivisionDims constrains columns to 1..12 and rows to 1..6', () => {
  assert.deepEqual(clampDivisionDims(0, -3), { cols: 1, rows: 1 });
  assert.deepEqual(clampDivisionDims(40, 20), { cols: 12, rows: 6 });
  assert.deepEqual(clampDivisionDims(12, 5), { cols: 12, rows: 5 });
});

test('sampleCellForMover maps top row of truck rig (rowIndex 4) to top row of image (row 0)', () => {
  const rgba = new Uint8ClampedArray([
    255, 0, 0, 255,  0, 255, 0, 255,
    0, 0, 255, 255,  255, 255, 0, 255,
  ]);
  const cells = divideRgbaBuffer(rgba, 2, 2, 2, 2);

  const topLeft = sampleCellForMover(cells, 2, 2, 4, 0);
  const topRight = sampleCellForMover(cells, 2, 2, 4, 11);
  const botLeft = sampleCellForMover(cells, 2, 2, 0, 0);
  const botRight = sampleCellForMover(cells, 2, 2, 0, 11);

  assert.equal(topLeft?.hex, '#ff0000');
  assert.equal(topRight?.hex, '#00ff00');
  assert.equal(botLeft?.hex, '#0000ff');
  assert.equal(botRight?.hex, '#ffff00');
});

test('pickPaletteFromCells selects contrasting primary, secondary, and brightest accent', () => {
  const rgba = new Uint8ClampedArray([
    0, 200, 255, 255,  255, 0, 120, 255,
    20, 20, 20, 255,   255, 255, 255, 255,
  ]);
  const cells = divideRgbaBuffer(rgba, 2, 2, 2, 2);
  const palette = pickPaletteFromCells(cells);
  assert.equal(palette.accent, '#ffffff');
  assert.notEqual(palette.primary, palette.secondary);
});
