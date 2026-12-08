import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, legalDestinations, move } from './game.mjs';

const white = type => ({ color: 'hvid', type });
const black = type => ({ color: 'sort', type });
const kings = { a1: white('konge'), h8: black('konge') };

test('Tårn og løber stopper ved egne brikker og efter et slag', () => {
  const position = {
    ...kings, d4: white('tårn'), d6: white('bonde'), f4: black('bonde'),
    d3: white('løber'), b5: white('bonde'), f5: black('bonde'),
  };
  assert.deepEqual(legalDestinations(position, 'hvid', 'd4').sort(),
    ['a4', 'b4', 'c4', 'd5', 'e4', 'f4']);
  assert.deepEqual(legalDestinations(position, 'hvid', 'd3').sort(),
    ['b1', 'c2', 'c4', 'e2', 'e4', 'f1', 'f5']);
});

test('Springeren hopper over brikker og lander kun på frie felter eller modstandere', () => {
  const position = {
    ...kings, e4: white('springer'), e5: white('bonde'),
    d6: white('bonde'), f6: black('bonde'),
  };
  assert.deepEqual(legalDestinations(position, 'hvid', 'e4').sort(),
    ['c3', 'c5', 'd2', 'f2', 'f6', 'g3', 'g5']);
});

test('Bønder slår diagonalt og kan kun gå to felter fra start over frie felter', () => {
  const position = { ...kings, d2: white('bonde'), c3: black('bonde'), d4: black('bonde') };
  assert.deepEqual(legalDestinations(position, 'hvid', 'd2').sort(), ['c3', 'd3']);
  delete position.d4;
  assert.deepEqual(legalDestinations(position, 'hvid', 'd2').sort(), ['c3', 'd3', 'd4']);
  position.d3 = black('bonde');
  assert.deepEqual(legalDestinations(position, 'hvid', 'd2'), ['c3']);

  const game = move(createGame(position), 'd2', 'c3');
  assert.deepEqual(game.position.c3, white('bonde'));
  assert.equal(game.position.d2, undefined);
  assert.deepEqual(legalDestinations(game.position, 'hvid', 'c3'), ['c4']);
  assert.deepEqual(legalDestinations({ ...kings, e7: black('bonde') }, 'sort', 'e7'), ['e6', 'e5']);
});

test('Forkert tur, tomt felt og ulovlig destination bevarer spiltilstanden', () => {
  const game = createGame();
  for (const [from, to] of [['e7', 'e5'], ['e3', 'e4'], ['e2', 'e5']]) {
    assert.equal(move(game, from, to), game);
  }
  const next = move(game, 'e2', 'e4');
  assert.equal(next.turn, 'sort');
  assert.deepEqual(next.position.e4, white('bonde'));
  assert.deepEqual(game.position.e2, white('bonde'));
  assert.deepEqual(createGame(), game);
});

test('En bundet brik må kun flyttes, hvis kongen stadig er beskyttet', () => {
  const game = createGame({
    e1: white('konge'), e2: white('tårn'), e8: black('tårn'), a8: black('konge'),
  });
  assert.equal(move(game, 'e2', 'f2'), game);
  assert.equal(move(game, 'e2', 'e8').turn, 'sort');
});

test('Skak skal afværges, og kongen må hverken slås eller gå ind i et angreb', () => {
  const game = createGame({
    e1: white('konge'), a2: white('bonde'), e8: black('dronning'),
    f3: black('konge'), c2: black('bonde'),
  });
  assert.equal(game.inCheck, true);
  assert.equal(move(game, 'a2', 'a3'), game);
  assert.deepEqual(legalDestinations(game.position, 'hvid', 'e1').sort(), ['d2', 'f1']);
  const position = { ...kings, h7: white('dronning') };
  assert.equal(legalDestinations(position, 'hvid', 'h7').includes('h8'), false);
});

test('Skoleeksemplet på mat i to træk afslutter spillet efter sorts sidste træk', () => {
  let game = createGame();
  for (const [from, to] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) {
    const next = move(game, from, to);
    assert.notEqual(next, game);
    game = next;
  }
  assert.equal(game.turn, 'hvid');
  assert.equal(game.inCheck, true);
  assert.equal(game.end, 'skakmat');
  assert.equal(move(game, 'a2', 'a3'), game);
});

test('Pat opstår, når den næste spiller mangler lovlige træk uden at være i skak', () => {
  const game = move(createGame({
    f7: white('konge'), g5: white('dronning'), h8: black('konge'),
  }), 'g5', 'g6');
  assert.equal(game.turn, 'sort');
  assert.equal(game.inCheck, false);
  assert.equal(game.end, 'pat');
  assert.equal(move(game, 'h8', 'h7'), game);
});
