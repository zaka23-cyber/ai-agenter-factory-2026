import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, legalDestinations, move, promote } from './game.mjs';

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

const castlePosition = {
  a1: white('tårn'), e1: white('konge'), h1: white('tårn'),
  a8: black('tårn'), e8: black('konge'), h8: black('tårn'),
};
const castleRights = createGame().castlingRights;

for (const [color, rank, piece] of [['hvid', '1', white], ['sort', '8', black]]) {
  for (const [kingFile, rookFile, corner] of [['g', 'f', 'h'], ['c', 'd', 'a']]) {
    test(`${color} kan rokere til ${kingFile}${rank}`, () => {
      const game = createGame(castlePosition, color, { castlingRights: castleRights });
      const from = 'e' + rank;
      const to = kingFile + rank;
      assert.ok(legalDestinations(game.position, color, from, game).includes(to));
      const next = move(game, from, to);
      assert.deepEqual(next.position[to], piece('konge'));
      assert.deepEqual(next.position[rookFile + rank], piece('tårn'));
      assert.equal(next.position[from], undefined);
      assert.equal(next.position[corner + rank], undefined);
      assert.equal(next.castlingRights['a' + rank], undefined);
      assert.equal(next.castlingRights['h' + rank], undefined);
      assert.notEqual(next.turn, color);
    });
  }
}

test('Rokade kræver den rigtige brik, en fri vej og tre sikre kongefelter', () => {
  const position = { e1: white('konge'), a1: white('tårn'), h1: white('tårn'), a8: black('konge') };
  for (const changes of [
    { h1: undefined }, { h1: white('springer') }, { h1: black('tårn') },
    { f1: white('løber') }, { e8: black('tårn') }, { f8: black('tårn') },
    { g8: black('tårn') }, { g2: black('bonde') },
  ]) {
    const blocked = { ...position, ...changes };
    if (!blocked.h1) delete blocked.h1;
    const game = createGame(blocked, 'hvid', { castlingRights: castleRights });
    assert.equal(move(game, 'e1', 'g1'), game);
  }
  const blockedLong = createGame({ ...position, b1: white('springer') }, 'hvid',
    { castlingRights: castleRights });
  assert.equal(move(blockedLong, 'e1', 'c1'), blockedLong);
  const attackedB1 = createGame({ ...position, b8: black('tårn') }, 'hvid',
    { castlingRights: castleRights });
  assert.notEqual(move(attackedB1, 'e1', 'c1'), attackedB1);
});

test('Konge og tårn får ikke rokaderet tilbage ved at vende hjem', () => {
  const position = { e1: white('konge'), a1: white('tårn'), h1: white('tårn'), e8: black('konge') };
  for (const [from, to] of [['e1', 'e2'], ['h1', 'h2']]) {
    let game = createGame(position, 'hvid', { castlingRights: castleRights });
    for (const [start, end] of [[from, to], ['e8', 'e7'], [to, from], ['e7', 'e8']]) {
      const next = move(game, start, end);
      assert.notEqual(next, game);
      game = next;
    }
    assert.equal(move(game, 'e1', 'g1'), game);
    assert.equal(move(game, 'e1', 'c1') === game, from === 'e1');
  }
});

test('Slag af tårnet fjerner kun rokaderetten knyttet til det tårn', () => {
  const game = createGame({ ...castlePosition, g2: black('løber') }, 'sort',
    { castlingRights: castleRights });
  const next = move(game, 'g2', 'h1');
  assert.equal(next.castlingRights.h1, undefined);
  assert.equal(next.castlingRights.a1, true);
  assert.equal(next.castlingRights.h8, true);
  assert.equal(next.castlingRights.a8, true);
  assert.equal(game.castlingRights.h1, true);
});

test('En passant kan udføres af begge farver umiddelbart efter dobbelttrækket', () => {
  for (const [turn, position, from, to, start, end, piece] of [
    ['sort', { d7: black('bonde'), e5: white('bonde') }, 'e5', 'd6', 'd7', 'd5', white],
    ['hvid', { d2: white('bonde'), e4: black('bonde') }, 'e4', 'd3', 'd2', 'd4', black],
  ]) {
    const afterDouble = move(createGame({ ...kings, ...position }, turn), start, end);
    assert.ok(legalDestinations(afterDouble.position, afterDouble.turn, from, afterDouble).includes(to));
    const next = move(afterDouble, from, to);
    assert.deepEqual(next.position[to], piece('bonde'));
    assert.equal(next.position[from], undefined);
    assert.equal(next.position[end], undefined);
  }
});

test('En passant udløber, og et almindeligt bondetræk giver ingen ret', () => {
  const game = createGame({ ...kings, e5: white('bonde'), d7: black('bonde') }, 'sort');
  const double = move(game, 'd7', 'd5');
  const expired = move(move(double, 'a1', 'b1'), 'h8', 'g8');
  assert.equal(expired.turn, 'hvid');
  assert.equal(move(expired, 'e5', 'd6'), expired);

  const single = move(createGame({ ...kings, e5: white('bonde'), d6: black('bonde') }, 'sort'),
    'd6', 'd5');
  assert.equal(single.turn, 'hvid');
  assert.equal(move(single, 'e5', 'd6'), single);
});

test('En passant er ulovlig, når begge bønder fjernes fra tårnets angrebslinje', () => {
  const game = createGame({
    h5: white('konge'), g5: white('bonde'), f7: black('bonde'),
    a5: black('tårn'), h8: black('konge'),
  }, 'sort');
  const next = move(game, 'f7', 'f5');
  assert.equal(next.turn, 'hvid');
  assert.equal(next.inCheck, false);
  assert.equal(move(next, 'g5', 'f6'), next);
});

for (const type of ['dronning', 'tårn', 'løber', 'springer']) {
  test(`Forvandling til ${type} afslutter først trækket efter det gyldige valg`, () => {
    const game = createGame({ ...kings, e7: white('bonde') });
    const pending = move(game, 'e7', 'e8');
    assert.ok(pending.pendingPromotion);
    assert.equal(pending.turn, 'hvid');
    assert.equal(pending.position, game.position);
    assert.equal(pending.lastMove, null);
    assert.equal(move(pending, 'a1', 'a2'), pending);
    assert.equal(promote(pending, 'konge'), pending);
    const next = promote(pending, type);
    assert.deepEqual(next.position.e8, white(type));
    assert.equal(next.position.e7, undefined);
    assert.equal(next.turn, 'sort');
    assert.equal(next.inCheck, ['dronning', 'tårn'].includes(type));
    assert.equal(promote(next, type), next);
  });
}

test('Sort kan forvandle med et slag, som fjerner det ramte tårns rokaderet', () => {
  const game = createGame({ e1: white('konge'), h1: white('tårn'), g2: black('bonde'),
    a8: black('konge') }, 'sort', { castlingRights: castleRights });
  const pending = move(game, 'g2', 'h1');
  assert.equal(pending.castlingRights.h1, true);
  const next = promote(pending, 'springer');
  assert.deepEqual(next.position.h1, black('springer'));
  assert.equal(next.castlingRights.h1, undefined);
  assert.equal(next.turn, 'hvid');
});

test('Et nyt spil gendanner rokaderettigheder og rydder sidste træk', () => {
  const game = createGame(castlePosition, 'hvid', { castlingRights: castleRights });
  const played = move(game, 'e1', 'g1');
  assert.equal(played.castlingRights.h1, undefined);
  assert.deepEqual(played.lastMove, { from: 'e1', to: 'g1' });
  assert.deepEqual(createGame().castlingRights, { a1: true, h1: true, a8: true, h8: true });
  assert.equal(createGame().lastMove, null);
});
