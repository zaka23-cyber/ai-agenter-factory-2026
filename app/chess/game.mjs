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

export const promotionTypes = ['dronning', 'tårn', 'løber', 'springer'];

const startingRights = { a1: true, h1: true, a8: true, h8: true };

function castleOptions(position, turn, from, castlingRights) {
  const rank = turn === 'hvid' ? '1' : '8';
  if (!castlingRights || from !== 'e' + rank || position[from].type !== 'konge' ||
      isInCheck(position, turn)) return [];

  return [
    { rook: 'h' + rank, through: 'f' + rank, to: 'g' + rank, clear: ['f', 'g'] },
    { rook: 'a' + rank, through: 'd' + rank, to: 'c' + rank, clear: ['d', 'c', 'b'] },
  ].filter(({ rook, through, clear }) =>
    castlingRights[rook] && position[rook]?.type === 'tårn' && position[rook].color === turn &&
    clear.every(file => !position[file + rank]) && !isInCheck(afterMove(position, from, through), turn));
}

function enPassantTarget(position, from, lastMove) {
  const pawn = position[from];
  if (pawn.type !== 'bonde' || !lastMove) return null;

  const { from: start, to: end } = lastMove;
  const [startRank, endRank, targetRank] = pawn.color === 'hvid' ? ['7', '5', '6'] : ['2', '4', '3'];
  const file = end[0];
  const target = file + targetRank;
  if (start !== file + startRank || end !== file + endRank || from[1] !== endRank ||
      Math.abs(files.indexOf(from[0]) - files.indexOf(file)) !== 1 || position[target] ||
      position[end]?.type !== 'bonde' || position[end].color === pawn.color) return null;

  return target;
}

function legalMoves(position, turn, from, { castlingRights, lastMove } = {}) {
  if (position[from]?.color !== turn) return [];

  const candidates = destinations(position, from).map(to => ({ to }));
  const target = enPassantTarget(position, from, lastMove);
  if (target) candidates.push({ to: target, capture: lastMove.to });
  candidates.push(...castleOptions(position, turn, from, castlingRights));

  return candidates.filter(({ to }) => position[to]?.type !== 'konge')
    .map(({ to, capture, rook, through }) => {
      let next = afterMove(position, from, to);
      if (capture) delete next[capture];
      if (rook) next = afterMove(next, rook, through);
      return { to, position: next };
    })
    .filter(candidate => !isInCheck(candidate.position, turn));
}

export function legalDestinations(position, turn, from, state) {
  if (state?.pendingPromotion) return [];
  return legalMoves(position, turn, from, state).map(({ to }) => to);
}

export function createGame(position, turn = 'hvid', state = {}) {
  const { castlingRights = position ? {} : { ...startingRights }, lastMove = null } = state;
  position ??= createStartingPosition();
  const inCheck = isInCheck(position, turn);
  const canMove = Object.keys(position).some(from =>
    legalMoves(position, turn, from, { castlingRights, lastMove }).length > 0);
  const end = canMove ? null : inCheck ? 'skakmat' : 'pat';
  return { position, turn, inCheck, end, castlingRights, lastMove };
}

function finishMove(game, from, to, position) {
  const piece = game.position[from];
  const castlingRights = { ...game.castlingRights };
  if (piece.type === 'konge') {
    const rank = piece.color === 'hvid' ? '1' : '8';
    delete castlingRights['a' + rank];
    delete castlingRights['h' + rank];
  }
  if (piece.type === 'tårn') delete castlingRights[from];
  if (game.position[to]?.type === 'tårn') delete castlingRights[to];

  return createGame(position, opposite(game.turn), { castlingRights, lastMove: { from, to } });
}

export function move(game, from, to) {
  const { position, turn, end, pendingPromotion } = game;
  if (end || pendingPromotion) return game;

  const candidate = legalMoves(position, turn, from, game).find(move => move.to === to);
  if (!candidate) return game;

  if (position[from].type === 'bonde' && to[1] === (turn === 'hvid' ? '8' : '1')) {
    return { ...game, pendingPromotion: { from, to, position: candidate.position } };
  }
  return finishMove(game, from, to, candidate.position);
}

export function promote(game, type) {
  const pending = game.pendingPromotion;
  if (!pending || !promotionTypes.includes(type)) return game;

  const { from, to, position } = pending;
  return finishMove(game, from, to, { ...position, [to]: { color: game.turn, type } });
}
