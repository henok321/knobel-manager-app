import { Anchor, Breadcrumbs, Container, Stack, Text } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';

import CenterLoader from '../../../shared/CenterLoader';
import Layout from '../../../shared/layout/Layout.tsx';
import { useGetGameQuery, useGetGameTablesQuery } from '../../../store/api.ts';
import { httpStatus } from '../../../utils/apiError.ts';
import GameViewContent from './GameViewContent';

const GameDetail = () => {
  const { gameId: gameIdParam } = useParams<{ gameId: string }>();
  const { t } = useTranslation();
  const gameId = Number(gameIdParam);

  const { data, isLoading, error } = useGetGameQuery(
    { gameId },
    {
      skip: Number.isNaN(gameId),
    },
  );
  const game = data?.game;
  useGetGameTablesQuery({ gameId }, { skip: Number.isNaN(gameId) });

  if (isLoading) {
    return <CenterLoader />;
  }

  if (!game) {
    const notFound = Number.isNaN(gameId) || httpStatus(error) === 404;

    return (
      <Layout>
        <Container py="md">
          <Text c="red" size="xl">
            {notFound
              ? t('gameDetail:notFound')
              : t('common:actions.errorOccurred')}
          </Text>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout>
      <Container py="md" size="xl">
        <Stack gap="lg">
          <Breadcrumbs>
            <Anchor component={Link} to="/games">
              {t('common:header.nav.games')}
            </Anchor>
            <Text c="dimmed">{game.name}</Text>
          </Breadcrumbs>
          <GameViewContent game={game} />
        </Stack>
      </Container>
    </Layout>
  );
};

export default GameDetail;
