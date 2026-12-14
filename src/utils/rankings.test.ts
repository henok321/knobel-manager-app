import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Player, Score, Table, Team } from '../store/api.gen.ts';
import {
  aggregateScoresFromTables,
  isMedalRank,
  mapPlayersToRankings,
  mapTeamsToRankings,
  tablesForRound,
} from './rankings.ts';
import { withRoundNumbers } from './rounds.ts';

const player = (id: number, teamId: number, name: string): Player => ({
  id,
  name,
  teamId: teamId,
});

const score = (id: number, playerId: number, value: number): Score => ({
  id,
  playerId: playerId,
  tableId: 0,
  score: value,
});

const table = (id: number, roundId: number, scores: Score[]): Table => ({
  id,
  tableNumber: id,
  roundId: roundId,
  scores,
});

const team = (id: number, name: string, players: Player[]): Team => ({
  id,
  name,
  gameId: 1,
  players,
});

describe('aggregateScoresFromTables', () => {
  type Case = {
    name: string;
    tables: Table[];
    expected: Record<number, number>;
  };

  const cases: Case[] = [
    {
      name: 'empty tables produce no scores',
      tables: [],
      expected: {},
    },
    {
      name: 'single table sums per player',
      tables: [table(1, 10, [score(1, 100, 5), score(2, 200, 3)])],
      expected: { 100: 5, 200: 3 },
    },
    {
      name: 'aggregates the same player across multiple tables and rounds',
      tables: [
        table(1, 10, [score(1, 100, 5), score(2, 200, 3)]),
        table(2, 20, [score(3, 100, 7), score(4, 200, 1)]),
      ],
      expected: { 100: 12, 200: 4 },
    },
    {
      name: 'treats missing/zero score values as zero',
      tables: [
        table(1, 10, [
          { id: 1, playerId: 100, tableId: 0, score: 0 },
          score(2, 200, 4),
        ]),
      ],
      expected: { 100: 0, 200: 4 },
    },
    {
      name: 'ignores tables without a scores array',
      tables: [
        { id: 1, tableNumber: 1, roundId: 10 },
        table(2, 10, [score(1, 100, 9)]),
      ],
      expected: { 100: 9 },
    },
  ];

  for (const { name, tables, expected } of cases) {
    it(name, () => {
      assert.deepStrictEqual(aggregateScoresFromTables(tables), expected);
    });
  }
});

describe('mapPlayersToRankings', () => {
  const teamA = team(1, 'Alpha', [
    player(100, 1, 'Ann'),
    player(101, 1, 'Bob'),
  ]);
  const teamB = team(2, 'Beta', [player(200, 2, 'Cara')]);

  it('builds one ranking per team player with scores resolved (default 0) and sorted descending', () => {
    const result = mapPlayersToRankings([teamA, teamB], {
      100: 8,
      200: 12,
    });

    assert.deepStrictEqual(result, [
      { id: 200, name: 'Cara', teamName: 'Beta', totalScore: 12, rank: 1 },
      { id: 100, name: 'Ann', teamName: 'Alpha', totalScore: 8, rank: 2 },
      { id: 101, name: 'Bob', teamName: 'Alpha', totalScore: 0, rank: 3 },
    ]);
  });

  it('returns an empty list when there are no teams', () => {
    assert.deepStrictEqual(mapPlayersToRankings([], {}), []);
  });

  it('skips teams with no players', () => {
    const emptyTeam = team(3, 'Empty', []);
    assert.deepStrictEqual(mapPlayersToRankings([emptyTeam], {}), []);
  });
});

describe('mapTeamsToRankings', () => {
  const teamA = team(1, 'Alpha', [
    player(100, 1, 'Ann'),
    player(101, 1, 'Bob'),
  ]);
  const teamB = team(2, 'Beta', [player(200, 2, 'Cara')]);
  const teamC = team(3, 'Gamma', [player(300, 3, 'Dan')]);

  it('sums player scores per team and sorts descending', () => {
    assert.deepStrictEqual(
      mapTeamsToRankings([teamA, teamB], { 100: 4, 101: 3, 200: 10 }),
      [
        { id: 2, name: 'Beta', totalScore: 10, rank: 1 },
        { id: 1, name: 'Alpha', totalScore: 7, rank: 2 },
      ],
    );
  });

  it('includes teams with zero score (no scored players)', () => {
    assert.deepStrictEqual(
      mapTeamsToRankings([teamA, teamC], { 100: 5, 101: 2 }),
      [
        { id: 1, name: 'Alpha', totalScore: 7, rank: 1 },
        { id: 3, name: 'Gamma', totalScore: 0, rank: 2 },
      ],
    );
  });

  it('returns an empty list when there are no teams', () => {
    assert.deepStrictEqual(mapTeamsToRankings([], {}), []);
  });
});

describe('ranks', () => {
  it('gives tied teams the same rank and skips the next one', () => {
    const teamA = team(1, 'Alpha', [player(100, 1, 'Ann')]);
    const teamB = team(2, 'Beta', [player(200, 2, 'Cara')]);
    const teamC = team(3, 'Gamma', [player(300, 3, 'Dan')]);

    const rows = mapTeamsToRankings([teamA, teamB, teamC], {
      100: 5,
      200: 5,
      300: 1,
    });

    assert.deepStrictEqual(
      rows.map((row) => [row.name, row.rank]),
      [
        ['Alpha', 1],
        ['Beta', 1],
        ['Gamma', 3],
      ],
    );
  });

  it('awards no medals when nobody scored', () => {
    const teamA = team(1, 'Alpha', [player(100, 1, 'Ann')]);
    const teamB = team(2, 'Beta', [player(200, 2, 'Cara')]);

    const rows = mapTeamsToRankings([teamA, teamB], {});

    assert.deepStrictEqual(
      rows.map((row) => row.rank),
      [1, 1],
    );
    assert.deepStrictEqual(rows.map(isMedalRank), [false, false]);
  });

  it('medals the top three rows of a scored ranking', () => {
    const teams = [1, 2, 3, 4].map((id) =>
      team(id, `Team ${id}`, [player(id * 100, id, `Player ${id}`)]),
    );

    const rows = mapTeamsToRankings(teams, { 100: 9, 200: 7, 300: 5, 400: 3 });

    assert.deepStrictEqual(rows.map(isMedalRank), [true, true, true, false]);
  });
});

describe('tablesForRound', () => {
  const rounds = [
    { id: 10, gameId: 1, roundNumber: 1, status: 'completed' as const },
    { id: 20, gameId: 1, roundNumber: 2, status: 'completed' as const },
  ];
  const tables = withRoundNumbers(
    [
      { id: 1, tableNumber: 1, roundId: 10 },
      { id: 2, tableNumber: 1, roundId: 20 },
    ],
    rounds,
  );

  it('keeps every table without a round filter', () => {
    assert.equal(tablesForRound(tables).length, 2);
  });

  it('filters by round number', () => {
    assert.deepStrictEqual(
      tablesForRound(tables, 2).map((table) => table.id),
      [2],
    );
  });
});
