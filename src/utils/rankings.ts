import type { Table, Team } from '../store/api.gen.ts';
import type { RoundTable } from './rounds.ts';

export interface RankingsRow {
  id: number;
  name: string;
  teamName?: string;
  totalScore: number;
  rank: number;
}

type UnrankedRow = Omit<RankingsRow, 'rank'>;

const byScoreDescending = (a: UnrankedRow, b: UnrankedRow) =>
  b.totalScore - a.totalScore;

const withRanks = (rows: UnrankedRow[]): RankingsRow[] =>
  rows.sort(byScoreDescending).map((row) => ({
    ...row,
    rank: 1 + rows.filter((other) => other.totalScore > row.totalScore).length,
  }));

export const isMedalRank = (row: RankingsRow) =>
  row.totalScore > 0 && row.rank <= 3;

export const mapPlayersToRankings = (
  teams: Team[],
  scoresByPlayer: Record<number, number>,
): RankingsRow[] =>
  withRanks(
    teams.flatMap((team) =>
      (team.players ?? []).map((player) => ({
        id: player.id,
        name: player.name,
        teamName: team.name,
        totalScore: scoresByPlayer[player.id] ?? 0,
      })),
    ),
  );

export const mapTeamsToRankings = (
  teams: Team[],
  scoresByPlayer: Record<number, number>,
): RankingsRow[] =>
  withRanks(
    teams.map((team) => ({
      id: team.id,
      name: team.name,
      totalScore: (team.players ?? []).reduce(
        (sum, player) => sum + (scoresByPlayer[player.id] ?? 0),
        0,
      ),
    })),
  );

export const tablesForRound = (
  tables: RoundTable[],
  roundNumber?: number,
): Table[] =>
  roundNumber === undefined
    ? tables
    : tables.filter((table) => table.roundNumber === roundNumber);

export const aggregateScoresFromTables = (
  tables: Table[],
): Record<number, number> => {
  const scoresByPlayer: Record<number, number> = {};

  for (const { playerId, score } of tables.flatMap(
    (table) => table.scores ?? [],
  )) {
    scoresByPlayer[playerId] = (scoresByPlayer[playerId] ?? 0) + score;
  }

  return scoresByPlayer;
};
