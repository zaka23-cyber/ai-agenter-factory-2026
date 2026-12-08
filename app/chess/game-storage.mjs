import { createGame, promotionTypes } from './game.mjs';

const storageKey = 'chess.savedGame';
const colors = ['hvid', 'sort'];
const pieceTypes = ['konge', 'bonde', ...promotionTypes];
const homeRooks = { a1: 'hvid', h1: 'hvid', a8: 'sort', h8: 'sort' };

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isSquare(value) {
  return typeof value === 'string' && value.length === 2 && /^[a-h][1-8]$/.test(value);
}

function hasPiece(position, square, color, type) {
  return position[square]?.color === color && position[square].type === type;
}

// Kun et dobbelt bondetræk fra modstanderen kan påvirke næste træk.
function isEnPassantMove(position, turn, lastMove) {
  if (!isRecord(lastMove)) return false;

  const { from, to } = lastMove;
  if (!isSquare(from) || !isSquare(to)) return false;

  const [color, start, middle, end] = turn === 'hvid'
    ? ['sort', '7', '6', '5']
    : ['hvid', '2', '3', '4'];
  const file = to[0];
  return from === file + start && to === file + end &&
    !position[from] && !position[file + middle] && hasPiece(position, to, color, 'bonde');
}

function restoreGame(data) {
  if (!isRecord(data) || data.version !== 1 || !colors.includes(data.turn)) return null;

  // Motorens bræt bruger kun besatte felter med koordinater fra a1 til h8.
  const { position, turn, castlingRights, lastMove } = data;
  if (!isRecord(position) || !isRecord(castlingRights)) return null;

  const kings = new Set();
  for (const [square, piece] of Object.entries(position)) {
    if (!isSquare(square) || !isRecord(piece) ||
        !colors.includes(piece.color) || !pieceTypes.includes(piece.type)) return null;
    if (piece.type === 'bonde' && ['1', '8'].includes(square[1])) return null;
    if (piece.type === 'konge') {
      if (kings.has(piece.color)) return null;
      kings.add(piece.color);
    }
  }
  if (kings.size !== colors.length) return null;

  for (const [square, right] of Object.entries(castlingRights)) {
    if (!Object.hasOwn(homeRooks, square) || right !== true) return null;
    const color = homeRooks[square];
    if (!hasPiece(position, square, color, 'tårn') ||
        !hasPiece(position, 'e' + square[1], color, 'konge')) return null;
  }

  if (lastMove !== null && !isEnPassantMove(position, turn, lastMove)) return null;
  return createGame(position, turn, { castlingRights, lastMove });
}

export function saveGame(game, browser = globalThis) {
  if (game.pendingPromotion) return 'Vælg en brik til forvandling først.';

  const { position, turn, castlingRights, lastMove } = game;
  const data = {
    version: 1,
    position,
    turn,
    castlingRights,
    lastMove: isEnPassantMove(position, turn, lastMove) ? lastMove : null,
  };

  try {
    browser.localStorage.setItem(storageKey, JSON.stringify(data));
    return 'Spil gemt.';
  } catch {
    return 'Browseren afviste adgang til lageret.';
  }
}

export function loadGame(browser = globalThis) {
  let saved;
  try {
    saved = browser.localStorage.getItem(storageKey);
  } catch {
    return { message: 'Browseren afviste adgang til lageret.' };
  }

  if (saved === null) return { message: 'Der er intet gemt spil.' };

  let data;
  try {
    data = JSON.parse(saved);
  } catch {
    return { message: 'Det gemte spil er ugyldigt.' };
  }

  const game = restoreGame(data);
  return game ? { game, message: 'Gemt spil hentet.' } : { message: 'Det gemte spil er ugyldigt.' };
}
