import { Anchor, Table, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';

import { isMedalRank, type RankingsRow } from '../utils/rankings.ts';

const MEDALS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

interface RankingsTableProps {
  nameLabel: string;
  rankings: RankingsRow[];
  showTeamColumn?: boolean;
  onRowSelect?: (row: RankingsRow) => void;
}

const RankingsTable = ({
  nameLabel,
  rankings,
  showTeamColumn = false,
  onRowSelect,
}: RankingsTableProps) => {
  const { t } = useTranslation();

  if (rankings.length === 0) {
    return (
      <Text c="dimmed" fs="italic" ta="center">
        {t('common:rankings.noData')}
      </Text>
    );
  }

  return (
    <Table
      striped
      withColumnBorders
      withTableBorder
      highlightOnHover={Boolean(onRowSelect)}
      style={{ overflowWrap: 'anywhere' }}
    >
      <Table.Thead>
        <Table.Tr>
          <Table.Th style={{ whiteSpace: 'nowrap' }}>
            {t('common:rankings.rank')}
          </Table.Th>
          <Table.Th>{nameLabel}</Table.Th>
          {showTeamColumn && <Table.Th>{t('common:rankings.team')}</Table.Th>}
          <Table.Th style={{ textAlign: 'right' }}>
            {t('common:rankings.totalScore')}
          </Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {rankings.map((row) => {
          const medal = isMedalRank(row) ? MEDALS[row.rank] : undefined;
          const fw = isMedalRank(row) && row.rank === 1 ? 700 : 400;

          return (
            <Table.Tr
              key={row.id}
              style={onRowSelect ? { cursor: 'pointer' } : undefined}
              onClick={onRowSelect ? () => onRowSelect(row) : undefined}
            >
              <Table.Td>
                <Text fw={fw}>{medal ? `${row.rank} ${medal}` : row.rank}</Text>
              </Table.Td>
              <Table.Td>
                {onRowSelect ? (
                  <Anchor
                    aria-label={t('common:rankings.showDetails', {
                      name: row.name,
                    })}
                    component="button"
                    fw={fw}
                    type="button"
                    underline="hover"
                  >
                    {row.name}
                  </Anchor>
                ) : (
                  <Text fw={fw}>{row.name}</Text>
                )}
              </Table.Td>
              {showTeamColumn && (
                <Table.Td>
                  <Text c="dimmed" size="sm">
                    {row.teamName}
                  </Text>
                </Table.Td>
              )}
              <Table.Td style={{ textAlign: 'right' }}>
                <Text fw={fw}>{row.totalScore}</Text>
              </Table.Td>
            </Table.Tr>
          );
        })}
      </Table.Tbody>
    </Table>
  );
};

export default RankingsTable;
