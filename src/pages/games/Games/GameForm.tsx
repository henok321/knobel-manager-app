import {
  Button,
  Group,
  Modal,
  NumberInput,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import type { SubmitEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { backendErrorMessage } from '../../../utils/apiError.ts';
import { notifyError } from '../../../utils/notifyError';

interface GameFormData {
  name: string;
  teamSize: number;
  tableSize: number;
  numberOfRounds: number;
}

interface GameFormProps {
  isOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  createGame: (game: GameFormData) => Promise<unknown>;
}

const GameForm = ({
  isOpen,
  isSubmitting,
  onClose,
  createGame,
}: GameFormProps) => {
  const { t } = useTranslation();

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const game: GameFormData = {
      name: formData.get('name') as string,
      teamSize: Number(formData.get('teamSize')),
      tableSize: Number(formData.get('tableSize')),
      numberOfRounds: Number(formData.get('numberOfRounds')),
    };
    try {
      await createGame(game);
    } catch (error) {
      notifyError(backendErrorMessage(error));
      return;
    }
    notifications.show({
      title: t('common:actions.success'),
      message: t('games:card.gameCreated', { name: game.name }),
      color: 'green',
    });
    onClose();
  };

  return (
    <Modal
      centered
      opened={isOpen}
      title={
        <Text fw={600} size="xl">
          {t('games:form.heading')}
        </Text>
      }
      onClose={onClose}
    >
      <form onSubmit={(event) => void submit(event)}>
        <Stack gap="md">
          <TextInput
            autoFocus
            autoComplete={'off'}
            data-1p-ignore
            data-form-type="other"
            data-lpignore="true"
            required
            id="name"
            label={t('games:form.label.name')}
            name="name"
          />
          <NumberInput
            required
            allowDecimal={false}
            id="teamSize"
            label={t('games:form.label.teamSize')}
            max={20}
            min={1}
            name="teamSize"
          />
          <NumberInput
            required
            allowDecimal={false}
            id="tableSize"
            label={t('games:form.label.tableSize')}
            max={20}
            min={1}
            name="tableSize"
          />
          <NumberInput
            required
            allowDecimal={false}
            id="numberOfRounds"
            label={t('games:form.label.numberOfRounds')}
            max={50}
            min={1}
            name="numberOfRounds"
          />
          <Group justify="flex-end" mt="md">
            <Button loading={isSubmitting} type="submit">
              {t('games:form.submit')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
};

export default GameForm;
