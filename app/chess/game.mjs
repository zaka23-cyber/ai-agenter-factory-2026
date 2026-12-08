import { coordinateAt, createStartingPosition, files, ranks } from './board.mjs';

const straight = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const diagonal = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const adjacent = [...straight, ...diagonal];
const patterns = {
  tårn: straight,
  løber: diagonal,
  dronning: adjacent,
  konge: adjacent,
  springer: [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]],
};

function opposite(color) {
  return color === 'hvid' ? 'sort' : 'hvid';
}

function destinations(position, from, attacks = false) {
  const { color, type } = position[from];
  const row = ranks.indexOf(from[1]);
  const column = files.indexOf(from[0]);

  if (type === 'bonde') {
    const step = color === 'hvid' ? -1 : 1;
    const start = color === 'hvid' ? 6 : 1;
    const captures = [-1, 1].map(offset => coordinateAt(row + step, column + offset))
      .filter(to => to && (attacks || position[to]?.color === opposite(color)));
    if (attacks) return captures;

    const ahead = coordinateAt(row + step, column);
    const double = coordinateAt(row + 2 * step, column);
    if (ahead && !position[ahead]) {
      captures.push(ahead);
      if (row === start && !position[double]) captures.push(double);
    }
    return captures;
  }

  const result = [];
  const limit = type === 'konge' || type === 'springer' ? 1 : 7;
  for (const [dr, dc] of patterns[type]) {
    for (let distance = 1; distance <= limit; distance++) {
      const to = coordinateAt(row + dr * distance, column + dc * distance);
      if (!to) break;

      const target = position[to];
      if (attacks || target?.color !== color) result.push(to);
      if (target) break;
    }
  }
  return result;
}

function isInCheck(position, color) {
  const pieces = Object.entries(position);
  const king = pieces.find(([, piece]) => piece.color === color && piece.type === 'konge')?.[0];
  return pieces.some(([from, piece]) =>
    piece.color !== color && destinations(position, from, true).includes(king));
}

function afterMove(position, from, to) {
  const next = { ...position, [to]: position[from] };
  delete next[from];
  return next;
}

export function legalDestinations(position, turn, from) {
  if (position[from]?.color !== turn) return [];

  return destinations(position, from).filter(to =>
    position[to]?.type !== 'konge' && !isInCheck(afterMove(position, from, to), turn));
}

export function createGame(position = createStartingPosition(), turn = 'hvid') {
  const inCheck = isInCheck(position, turn);
  const canMove = Object.keys(position).some(from => legalDestinations(position, turn, from).length > 0);
  const end = canMove ? null : inCheck ? 'skakmat' : 'pat';
  return { position, turn, inCheck, end };
}

export function move(game, from, to) {
  const { position, turn, end } = game;
  if (end || !legalDestinations(position, turn, from).includes(to)) return game;

  return createGame(afterMove(position, from, to), opposite(turn));
}
