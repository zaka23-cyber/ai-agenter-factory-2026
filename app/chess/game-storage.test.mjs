import assert from 'node:assert/strict';
import test from 'node:test';
import { loadBoardTheme, saveBoardTheme } from './board-theme.mjs';
import { createGame, legalDestinations, move } from './game.mjs';
import { loadGame, saveGame } from './game-storage.mjs';

const key = 'chess.savedGame';

function browserWithStorage() {
  const values = new Map();
  return {
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  };
}

function play(moves) {
  return moves.reduce((game, [from, to]) => {
    const next = move(game, from, to);
    assert.notEqual(next, game, `${from}–${to}`);
    return next;
  }, createGame());
}

test('gem og hent efter træk bevarer rokaderettigheder og en passant', () => {
  const browser = browserWithStorage();
  const game = play([
    ['h2', 'h4'], ['a7', 'a6'], ['h1', 'h3'], ['a6', 'a5'],
    ['e2', 'e4'], ['b7', 'b6'], ['e4', 'e5'], ['d7', 'd5'],
  ]);
  saveBoardTheme('blue', browser);
  assert.equal(saveGame(createGame(), browser), 'Spil gemt.');
  assert.equal(saveGame(game, browser), 'Spil gemt.');
  const { game: restored, message } = loadGame(browser);
  assert.equal(message, 'Gemt spil hentet.');
  assert.deepEqual(restored, game);
  assert.deepEqual(restored.castlingRights, { a1: true, a8: true, h8: true });
  assert.ok(legalDestinations(restored.position, restored.turn, 'e5', restored).includes('d6'));
  const next = move(restored, 'e5', 'd6');
  assert.equal(next.position.d5, undefined);
  assert.deepEqual(next.position.d6, { color: 'hvid', type: 'bonde' });
  assert.equal(loadBoardTheme(browser), 'blue');
});

test('hent beregner skak, skakmat og pat fra stillingen', () => {
  const browser = browserWithStorage();
  const mate = play([['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]);
  saveGame(mate, browser);
  const loadedMate = loadGame(browser).game;
  assert.equal(loadedMate.turn, 'hvid');
  assert.equal(loadedMate.inCheck, true);
  assert.equal(loadedMate.end, 'skakmat');

  const pat = createGame({
    a8: { color: 'sort', type: 'konge' },
    c6: { color: 'hvid', type: 'konge' },
    b6: { color: 'hvid', type: 'dronning' },
  }, 'sort');
  saveGame(pat, browser);
  const loadedPat = loadGame(browser).game;
  assert.equal(loadedPat.turn, 'sort');
  assert.equal(loadedPat.inCheck, false);
  assert.equal(loadedPat.end, 'pat');
});

test('hent afviser ugyldig JSON og ugyldigt skema', () => {
  const browser = browserWithStorage();
  assert.deepEqual(loadGame(browser), { message: 'Der er intet gemt spil.' });
  saveGame(createGame(), browser);
  const valid = browser.localStorage.getItem(key);

  browser.localStorage.setItem(key, '{');
  assert.deepEqual(loadGame(browser), { message: 'Det gemte spil er ugyldigt.' });
  for (const corrupt of [
    data => { data.version = 2; },
    data => { data.position.i9 = data.position.a1; },
    data => { data.position.a1.type = 'ukendt'; },
    data => { data.position.a3 = data.position.e1; },
    data => { data.position.e8.color = 'hvid'; },
    data => { data.turn = 'blå'; },
    data => { delete data.position.a1; },
    data => { data.castlingRights.g1 = true; },
    data => { data.castlingRights.h1 = 'true'; },
    data => { delete data.lastMove; },
    data => { data.lastMove = { from: 'd7', to: 'd5' }; },
  ]) {
    const data = JSON.parse(valid);
    corrupt(data);
    browser.localStorage.setItem(key, JSON.stringify(data));
    assert.deepEqual(loadGame(browser), { message: 'Det gemte spil er ugyldigt.' });
  }
});

test('gem og hent håndterer afvist lageradgang', () => {
  function denied() {
    throw new Error('Afvist');
  }

  for (const browser of [
    { get localStorage() { return denied(); } },
    { localStorage: { getItem: denied, setItem: denied } },
  ]) {
    const game = createGame();
    const before = structuredClone(game);
    const message = 'Browseren afviste adgang til lageret.';
    assert.equal(saveGame(game, browser), message);
    assert.deepEqual(loadGame(browser), { message });
    assert.deepEqual(game, before);
  }
});

test('gem under forvandling overskriver ikke det gemte spil', () => {
  const browser = browserWithStorage();
  saveGame(createGame(), browser);
  const saved = browser.localStorage.getItem(key);
  const game = createGame({
    a7: { color: 'hvid', type: 'bonde' },
    e1: { color: 'hvid', type: 'konge' },
    e8: { color: 'sort', type: 'konge' },
  });
  const pending = move(game, 'a7', 'a8');
  assert.ok(pending.pendingPromotion);
  assert.equal(saveGame(pending, browser), 'Vælg en brik til forvandling først.');
  assert.equal(browser.localStorage.getItem(key), saved);
});
