export const files = 'abcdefgh';
export const ranks = '87654321';

const backRank = ['tårn', 'springer', 'løber', 'dronning', 'konge', 'løber', 'springer', 'tårn'];

export function coordinateAt(row, column) {
  if (!Number.isInteger(row) || !Number.isInteger(column) ||
      row < 0 || column < 0 || row >= ranks.length || column >= files.length) {
    return null;
  }

  return files[column] + ranks[row];
}

export function createStartingPosition() {
  const position = {};

  for (const [backRow, pawnRow, color] of [[0, 1, 'sort'], [7, 6, 'hvid']]) {
    backRank.forEach((type, column) => {
      position[coordinateAt(backRow, column)] = { color, type };
      position[coordinateAt(pawnRow, column)] = { color, type: 'bonde' };
    });
  }

  return position;
}
