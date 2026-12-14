import type { Game, Table } from '../store/api.gen.ts';

export const isTableScored = (table: Table) => (table.scores?.length ?? 0) > 0;

export const gameProgress = (game: Game, tables: Table[]) => {
  const completed = tables.filter(isTableScored).length;

  return {
    completed,
    total: tables.length,
    percentage: tables.length ? (100 * completed) / tables.length : 0,
    canComplete:
      game.status === 'in_progress' &&
      completed > 0 &&
      completed === tables.length,
  };
};

export const canStart = (game: Game) =>
  game.status === 'setup' &&
  game.numberOfRounds > 0 &&
  (game.rounds?.length ?? 0) === game.numberOfRounds;
