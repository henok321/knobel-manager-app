import { Button, Group, Modal, NumberInput, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { Table, Team } from '../../../../store/api.gen.ts';
import { isTableScored } from '../../../../utils/gameProgress.ts';
import { teamName } from '../../../../utils/teamName.ts';

interface ScoreEntryModalProps {
  table: Table | null;
  teams: Team[];
  roundNumber: number;
  onClose: () => void;
  onSubmit: (scores: { playerId: number; score: number }[]) => Promise<void>;
}

const ScoreEntryModal = ({
  table,
  teams,
  roundNumber,
  onClose,
  onSubmit,
}: ScoreEntryModalProps) => {
  const { t } = useTranslation();
  const [scores, setScores] = useState<Record<number, number>>({});

  if (!table) {
    return null;
  }

  const players = table.players || [];

  const initialScores: Record<number, number> = {};
  for (const player of players) {
    const existingScore = table.scores?.find((s) => s.playerId === player.id);
    initialScores[player.id] = existingScore?.score || 0;
  }

  const hasScores = isTableScored(table);
  const title = hasScores
    ? t('gameDetail:rounds.editScoresTitle', { table: table.tableNumber })
    : t('gameDetail:rounds.enterScoresTitle', { table: table.tableNumber });

  const handleSubmit = async () => {
    const scoresArray = players.map((player) => ({
      playerId: player.id,
      score: scores[player.id] ?? initialScores[player.id] ?? 0,
    }));
    try {
      await onSubmit(scoresArray);
    } catch {
      return;
    }
    notifications.show({
      title: t('common:actions.success'),
      message: t('gameDetail:rounds.scoresSaved', {
        table: table.tableNumber,
      }),
      color: 'green',
    });
    onClose();
  };

  return (
    <Modal
      centered
      opened
      size="md"
      title={
        <Text fw={600} size="xl">
          {title}
        </Text>
      }
      onClose={onClose}
    >
      <Stack gap="md">
        <Text c="dimmed" size="sm">
          {t('gameDetail:rounds.round')} {roundNumber}
        </Text>

        {players.map((player) => (
          <NumberInput
            key={player.id}
            defaultValue={initialScores[player.id]}
            label={`${player.name} (${teamName(teams, player.teamId)})`}
            allowDecimal={false}
            max={2147483647}
            min={0}
            placeholder={t('gameDetail:rounds.scorePlaceholder')}
            onChange={(value) =>
              setScores((prev) => ({
                ...prev,
                [player.id]: typeof value === 'number' ? value : 0,
              }))
            }
          />
        ))}

        <Group justify="flex-end" mt="md">
          <Button color="gray" variant="subtle" onClick={onClose}>
            {t('common:actions.cancel')}
          </Button>
          <Button onClick={() => void handleSubmit()}>
            {t('gameDetail:rounds.saveScores')}
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
};

export default ScoreEntryModal;
