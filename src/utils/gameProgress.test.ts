import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Game, Score, Table } from '../store/api.gen.ts';
import { gameProgress, isTableScored } from './gameProgress.ts';

const score = (playerId: number, value: number): Score => ({
  id: playerId,
  playerId,
  tableId: 0,
  score: value,
});

const table = (id: number, scores?: Score[]): Table => ({
  id,
  tableNumber: id,
  roundId: 1,
  ...(scores && { scores }),
});

const game = (status: Game['status']): Game => ({
  id: 1,
  name: 'Game',
  teamSize: 2,
  tableSize: 2,
  numberOfRounds: 1,
  status,
  owners: [],
});

describe('isTableScored', () => {
  it('treats a table without scores as unscored', () => {
    assert.equal(isTableScored(table(1)), false);
    assert.equal(isTableScored(table(1, [])), false);
  });

  it('treats an all-zero table as scored', () => {
    assert.equal(isTableScored(table(1, [score(10, 0), score(11, 0)])), true);
  });
});

describe('gameProgress', () => {
  it('counts an all-zero table as scored', () => {
    const progress = gameProgress(game('in_progress'), [
      table(1, [score(10, 0)]),
      table(2),
    ]);

    assert.deepEqual(progress, {
      completed: 1,
      total: 2,
      percentage: 50,
      canComplete: false,
    });
  });

  it('cannot complete a game without tables', () => {
    assert.equal(gameProgress(game('in_progress'), []).canComplete, false);
  });

  it('can complete a game once every table is scored', () => {
    assert.equal(
      gameProgress(game('in_progress'), [
        table(1, [score(10, 0)]),
        table(2, [score(11, 5)]),
      ]).canComplete,
      true,
    );
  });

  it('cannot complete a game that is not in progress', () => {
    assert.equal(
      gameProgress(game('setup'), [table(1, [score(10, 1)])]).canComplete,
      false,
    );
    assert.equal(
      gameProgress(game('completed'), [table(1, [score(10, 1)])]).canComplete,
      false,
    );
  });

  it('reports zero percent without tables', () => {
    assert.deepEqual(gameProgress(game('setup'), []), {
      completed: 0,
      total: 0,
      percentage: 0,
      canComplete: false,
    });
  });
});
