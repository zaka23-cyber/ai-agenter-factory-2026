import { coordinateAt, files, ranks } from './board.mjs';
import { createGame, legalDestinations, move, promote, promotionTypes } from './game.mjs';
import { loadBoardTheme, saveBoardTheme } from './board-theme.mjs';
import { loadGame, saveGame } from './game-storage.mjs';

const symbols = {
  konge: '♚', dronning: '♛', tårn: '♜', løber: '♝', springer: '♞', bonde: '♟',
};
const directions = new Map([
  ['ArrowUp', [-1, 0]],
  ['ArrowDown', [1, 0]],
  ['ArrowLeft', [0, -1]],
  ['ArrowRight', [0, 1]],
]);

const board = document.querySelector('#board');
const boardTheme = document.querySelector('#board-theme');
boardTheme.value = loadBoardTheme();
board.dataset.theme = boardTheme.value;
boardTheme.addEventListener('change', () => {
  board.dataset.theme = boardTheme.value;
  saveBoardTheme(boardTheme.value);
});

const status = document.querySelector('#status');
const selection = document.querySelector('#selection');
const saveButton = document.querySelector('#save-game');
const storageStatus = document.querySelector('#storage-status');
const promotion = document.querySelector('#promotion');
const promotionChoices = document.querySelector('#promotion-choices');
let game = createGame();
const squares = new Map();
let tabbable;
let selected;

function setTabStop(square) {
  if (tabbable) tabbable.tabIndex = -1;
  square.tabIndex = 0;
  tabbable = square;
}

for (const [axis, labels] of [['files', files], ['ranks', ranks]]) {
  const container = document.getElementById(axis);
  for (const label of labels) {
    const span = document.createElement('span');
    span.textContent = label;
    container.append(span);
  }
}

for (let row = 0; row < ranks.length; row++) {
  for (let column = 0; column < files.length; column++) {
    const coordinate = coordinateAt(row, column);
    const square = document.createElement('button');
    square.type = 'button';
    square.className = (row + column) % 2 === 0 ? 'square light' : 'square dark';
    square.tabIndex = -1;

    square.addEventListener('focus', () => setTabStop(square));
    square.addEventListener('click', () => {
      square.focus();
      chooseSquare(coordinate);
    });
    square.addEventListener('keydown', (event) => {
      const direction = directions.get(event.key);
      if (!direction) return;

      event.preventDefault();
      const [rowOffset, columnOffset] = direction;
      squares.get(coordinateAt(row + rowOffset, column + columnOffset))?.focus();
    });

    squares.set(coordinate, square);
    board.append(square);
  }
}

setTabStop(squares.get('a8'));

promotion.addEventListener('cancel', event => event.preventDefault());
for (const type of promotionTypes) {
  const choice = document.createElement('button');
  choice.type = 'button';
  choice.textContent = type;
  choice.addEventListener('click', () => {
    const next = promote(game, type);
    if (next === game) return;

    const { to } = game.pendingPromotion;
    game = next;
    promotion.close();
    render();
    squares.get(to).focus();
  });
  promotionChoices.append(choice);
}

render();

document.querySelector('#new-game').addEventListener('click', () => {
  game = createGame();
  selected = undefined;
  setTabStop(squares.get('a8'));
  storageStatus.textContent = '';
  render();
});

saveButton.addEventListener('click', () => {
  storageStatus.textContent = saveGame(game);
});

document.querySelector('#load-game').addEventListener('click', () => {
  const { game: restored, message } = loadGame();
  storageStatus.textContent = message;
  if (!restored) return;

  game = restored;
  selected = undefined;
  setTabStop(squares.get('a8'));
  render();
});

function chooseSquare(coordinate) {
  if (game.end || game.pendingPromotion) return;

  if (game.position[coordinate]?.color === game.turn) {
    selected = selected === coordinate ? undefined : coordinate;
  } else {
    if (!selected) return;

    const next = move(game, selected, coordinate);
    if (next === game) return;

    game = next;
    selected = undefined;
    storageStatus.textContent = '';
  }
  render();
  if (game.pendingPromotion) promotion.showModal();
}

function render() {
  saveButton.disabled = Boolean(game.pendingPromotion);
  const { position, turn, end, inCheck } = game;
  const player = turn === 'hvid' ? 'Hvid' : 'Sort';
  let message = `${player} i træk${inCheck ? ' · Skak!' : ''}`;
  if (end === 'skakmat') message = `Skakmat! ${turn === 'hvid' ? 'Sort' : 'Hvid'} vinder.`;
  if (end === 'pat') message = 'Pat. Spillet ender uafgjort.';
  if (status.textContent !== message) status.textContent = message;

  const legal = selected ? legalDestinations(position, turn, selected, game) : [];
  const selectionMessage = selected
    ? `Valgt: ${position[selected].color} ${position[selected].type} på ${selected}. ${legal.length ? `Lovlige felter: ${legal.join(', ')}.` : 'Ingen lovlige træk.'}`
    : '';
  if (selection.textContent !== selectionMessage) selection.textContent = selectionMessage;

  for (const [coordinate, square] of squares) {
    const piece = position[coordinate];
    const label = piece ? `${piece.color} ${piece.type}` : 'tomt felt';
    const isLegal = legal.includes(coordinate);
    square.setAttribute('aria-label', `${coordinate}, ${label}${isLegal ? ', lovligt træk' : ''}`);
    square.setAttribute('aria-pressed', String(selected === coordinate));
    square.setAttribute('aria-disabled', String(Boolean(end)));
    square.classList.toggle('legal', isLegal);
    square.classList.toggle('in-check', Boolean(inCheck && piece?.type === 'konge' && piece.color === turn));
    square.replaceChildren();

    if (piece) {
      const symbol = document.createElement('span');
      symbol.className = `piece ${piece.color}`;
      symbol.textContent = symbols[piece.type] + '\uFE0E';
      symbol.setAttribute('aria-hidden', 'true');
      square.append(symbol);
    }
  }
}
