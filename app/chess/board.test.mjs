import assert from 'node:assert/strict';
import test from 'node:test';
import { coordinateAt, createStartingPosition } from './board.mjs';

test('Brættets 64 koordinater går fra a8 øverst til h1 nederst', () => {
  const coordinates = Array.from({ length: 64 }, (_, index) =>
    coordinateAt(Math.floor(index / 8), index % 8));

  assert.deepEqual(coordinates, [...'87654321'].flatMap(rank =>
    [...'abcdefgh'].map(file => file + rank)));
});

test('Koordinater uden for brættet afvises', () => {
  for (const [row, column] of [[-1, 0], [8, 0], [0, -1], [0, 8], [0.5, 0], [0, '1']]) {
    assert.equal(coordinateAt(row, column), null);
  }
});

test('Alle 32 brikker står på deres startfelter', () => {
  const position = createStartingPosition();
  const backRank = ['tårn', 'springer', 'løber', 'dronning', 'konge', 'løber', 'springer', 'tårn'];

  assert.equal(Object.keys(position).length, 32);
  for (const [column, file] of [...'abcdefgh'].entries()) {
    assert.deepEqual(position[file + '8'], { color: 'sort', type: backRank[column] });
    assert.deepEqual(position[file + '7'], { color: 'sort', type: 'bonde' });
    assert.deepEqual(position[file + '2'], { color: 'hvid', type: 'bonde' });
    assert.deepEqual(position[file + '1'], { color: 'hvid', type: backRank[column] });
  }
});

test('En ny startopstilling er uafhængig af tidligere opstillinger', () => {
  const position = createStartingPosition();
  position.a8.type = 'bonde';
  delete position.e1;

  const freshPosition = createStartingPosition();
  assert.equal(freshPosition.a8.type, 'tårn');
  assert.equal(freshPosition.e1.type, 'konge');
});
