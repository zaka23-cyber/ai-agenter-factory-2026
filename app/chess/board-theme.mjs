const storageKey = 'chess.boardTheme';
const themes = ['classic', 'blue', 'walnut'];

export function loadBoardTheme(browser = globalThis) {
  try {
    const theme = browser.localStorage?.getItem(storageKey);
    if (themes.includes(theme)) return theme;
  } catch {
    // Browseren kan afvise både adgang til lageret og læsning.
  }
  return 'classic';
}

export function saveBoardTheme(theme, browser = globalThis) {
  try {
    browser.localStorage?.setItem(storageKey, theme);
  } catch {
    // Farven virker i det åbne spil, selv når browseren afviser lagring.
  }
}
