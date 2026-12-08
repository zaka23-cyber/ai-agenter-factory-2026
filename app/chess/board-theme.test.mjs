import assert from 'node:assert/strict';
import test from 'node:test';
import { loadBoardTheme, saveBoardTheme } from './board-theme.mjs';

test('Alle tre brætfarver kan gemmes og læses igen', () => {
  const values = new Map();
  const browser = {
    localStorage: {
      getItem: key => values.get(key),
      setItem: (key, value) => values.set(key, value),
    },
  };

  for (const theme of ['blue', 'walnut', 'classic']) {
    saveBoardTheme(theme, browser);
    assert.deepEqual([...values.values()], [theme]);
    assert.equal(loadBoardTheme(browser), theme);
  }
});

test('Manglende, tom eller ukendt præference giver klassisk brætfarve', () => {
  assert.equal(loadBoardTheme({}), 'classic');
  assert.doesNotThrow(() => saveBoardTheme('blue', {}));
  for (const value of [null, '', 'green']) {
    assert.equal(loadBoardTheme({ localStorage: { getItem: () => value } }), 'classic');
  }
});

test('Afvist adgang, læsning og skrivning giver ingen fejl i spillet', () => {
  const reject = () => { throw new Error('Lager afvist'); };
  const blockedAccess = { get localStorage() { return reject(); } };
  const blockedOperations = { localStorage: { getItem: reject, setItem: reject } };

  for (const browser of [blockedAccess, blockedOperations]) {
    assert.equal(loadBoardTheme(browser), 'classic');
    assert.doesNotThrow(() => saveBoardTheme('walnut', browser));
  }
});
