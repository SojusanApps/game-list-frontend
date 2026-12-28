import { Group, Stack, Text, Tooltip, VisuallyHidden } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Game, GameEngine, GameMode, Genre, Platform, PlayerPerspective } from "@/client";
import { Panel } from "@/components/ui/Panel";
import { PanelHeader } from "@/components/ui/PanelHeader";
import { useLanguageStore } from "@/lib/languageStore";
import { formatDisplayDate } from "@/utils/dateUtils";

import { translateGameType } from "../utils/gameType";
import { ExternalLinksSection } from "./ExternalLinksSection";

interface GameInformationProps {
  gameDetails?: Game;
}

function GameInfoRow({
  label,
  value,
  children,
}: Readonly<{
  label: string;
  value?: React.ReactNode;
  children?: React.ReactNode;
}>) {
  // Missing data is left out rather than shown as a placeholder row.
  if (children === undefined && (value === undefined || value === null || value === "")) {
    return null;
  }
  return (
    <Group justify="space-between" align="flex-start" gap="md">
      <Text size="sm" fw={500} c="var(--color-text-600)" style={{ flexShrink: 0 }}>
        {label}
      </Text>
      <Text size="sm" ta="right" c="var(--color-text-900)" style={{ flex: 1, overflowWrap: "anywhere" }}>
        {children ?? value}
      </Text>
    </Group>
  );
}

function GameTags<T>({
  title,
  items,
  renderItem,
}: Readonly<{
  title: string;
  items?: T[];
  renderItem: (item: T) => React.ReactNode;
}>) {
  if (!items || items.length === 0) {
    return null;
  }
  return (
    <Stack gap={4}>
      <Text size="sm" fw={500} c="var(--color-text-600)">
        {title}
      </Text>
      <Group gap={8} wrap="wrap">
        {items.map(item => renderItem(item))}
      </Group>
    </Stack>
  );
}

function IgdbLink({ id, slug }: Readonly<{ id: string; slug: string }>) {
  return (
    <a
      href={`https://www.igdb.com/games/${slug}`}
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: "var(--color-link)" }}
    >
      {id}
    </a>
  );
}

export default function GameInformation({ gameDetails }: Readonly<GameInformationProps>) {
  const { t } = useTranslation("games");
  const language = useLanguageStore(state => state.language);
  const externalGames = gameDetails?.external_games || [];
  return (
    <Panel
      p={0}
      style={{
        overflow: "hidden",
      }}
    >
      <PanelHeader title={t("info.title")} />
      <Stack gap={12} p="md">
        <GameInfoRow label={t("info.releaseDate")} value={formatDisplayDate(gameDetails?.release_date) ?? undefined} />
        <GameTags
          title={t("info.platforms")}
          items={gameDetails?.platforms}
          renderItem={(platform: Platform) => (
            <Tooltip key={platform.id} label={platform.name}>
              <Text
                component="span"
                size="xs"
                fw={500}
                style={{
                  background: "var(--color-background-100)",
                  color: "var(--color-text-700)",
                  border: "1px solid var(--color-background-500)",
                  borderRadius: 6,
                  padding: "2px 8px",
                }}
              >
                {platform.abbreviation === "" ? (
                  platform.name
                ) : (
                  <>
                    <span aria-hidden>{platform.abbreviation}</span>
                    <VisuallyHidden>{platform.name}</VisuallyHidden>
                  </>
                )}
              </Text>
            </Tooltip>
          )}
        />
        <GameInfoRow label={t("info.developer")}>
          {gameDetails?.developer ? (
            <Link
              to={"/company/$id/$slug"}
              params={{ id: gameDetails.developer.id.toString(), slug: gameDetails.developer.slug || "" }}
              style={{ color: "var(--color-link)", fontWeight: 600 }}
            >
              {gameDetails.developer.name}
            </Link>
          ) : undefined}
        </GameInfoRow>
        <GameInfoRow label={t("info.publisher")}>
          {gameDetails?.publisher ? (
            <Link
              to={"/company/$id/$slug"}
              params={{ id: gameDetails.publisher.id.toString(), slug: gameDetails.publisher.slug || "" }}
              style={{ color: "var(--color-link)", fontWeight: 600 }}
            >
              {gameDetails.publisher.name}
            </Link>
          ) : undefined}
        </GameInfoRow>
        <GameTags
          title={t("info.genres")}
          items={gameDetails?.genres}
          renderItem={(genre: Genre) => (
            <Text
              component="span"
              key={genre.id}
              size="xs"
              fw={500}
              style={{
                background: "var(--color-background-100)",
                color: "var(--color-text-700)",
                border: "1px solid var(--color-background-500)",
                borderRadius: 6,
                padding: "2px 8px",
              }}
            >
              {genre.name}
            </Text>
          )}
        />
        <GameInfoRow
          label={t("info.gameType")}
          value={gameDetails?.game_type && translateGameType(gameDetails.game_type.type)}
        />
        <GameInfoRow label={t("info.gameStatus")} value={gameDetails?.game_status?.status || t("info.released")} />
        {language === "pl" && gameDetails?.title_en && (
          <GameInfoRow label={t("info.titleEn")} value={gameDetails.title_en} />
        )}
        <GameTags
          title={t("info.gameModes")}
          items={gameDetails?.game_modes}
          renderItem={(mode: GameMode) => (
            <Text
              component="span"
              key={mode.id}
              size="xs"
              fw={500}
              style={{
                background: "var(--color-background-100)",
                color: "var(--color-text-700)",
                border: "1px solid var(--color-background-500)",
                borderRadius: 6,
                padding: "2px 8px",
              }}
            >
              {mode.name}
            </Text>
          )}
        />
        <GameTags
          title={t("info.playerPerspectives")}
          items={gameDetails?.player_perspectives}
          renderItem={(perspective: PlayerPerspective) => (
            <Text
              component="span"
              key={perspective.id}
              size="xs"
              fw={500}
              style={{
                background: "var(--color-background-100)",
                color: "var(--color-text-700)",
                border: "1px solid var(--color-background-500)",
                borderRadius: 6,
                padding: "2px 8px",
              }}
            >
              {perspective.name}
            </Text>
          )}
        />
        <GameTags
          title={t("info.engines")}
          items={gameDetails?.game_engines}
          renderItem={(engine: GameEngine) => (
            <Text
              component="span"
              key={engine.id}
              size="xs"
              fw={500}
              style={{
                background: "var(--color-background-100)",
                color: "var(--color-text-700)",
                border: "1px solid var(--color-background-500)",
                borderRadius: 6,
                padding: "2px 8px",
              }}
            >
              {engine.name}
            </Text>
          )}
        />

        <ExternalLinksSection externalGames={externalGames} />
        <GameInfoRow label={t("info.igdbId")}>
          <IgdbLink id={gameDetails?.igdb_id?.toString() || ""} slug={gameDetails?.slug || ""} />
        </GameInfoRow>
      </Stack>
    </Panel>
  );
}
