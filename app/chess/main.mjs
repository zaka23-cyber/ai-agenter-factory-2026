import { coordinateAt, createStartingPosition, files, ranks } from './board.mjs';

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
const status = document.querySelector('#selection');
const position = createStartingPosition();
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
    const piece = position[coordinate];
    const label = piece ? `${piece.color} ${piece.type}` : 'tomt felt';
    const square = document.createElement('button');
    square.type = 'button';
    square.className = (row + column) % 2 === 0 ? 'square light' : 'square dark';
    square.tabIndex = -1;
    square.setAttribute('aria-label', `${coordinate}, ${label}`);
    square.setAttribute('aria-pressed', 'false');

    if (piece) {
      const symbol = document.createElement('span');
      symbol.className = `piece ${piece.color}`;
      symbol.textContent = symbols[piece.type] + '\uFE0E';
      symbol.setAttribute('aria-hidden', 'true');
      square.append(symbol);
    }

    square.addEventListener('focus', () => setTabStop(square));
    square.addEventListener('click', () => {
      square.focus();
      selected?.setAttribute('aria-pressed', 'false');
      square.setAttribute('aria-pressed', 'true');
      selected = square;
      status.textContent = `Valgt felt: ${coordinate} · ${label}`;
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
