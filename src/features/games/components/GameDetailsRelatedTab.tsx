import { Box, Group, Stack } from "@mantine/core";
import { useViewportSize } from "@mantine/hooks";
import { useTranslation } from "react-i18next";

import { Game, CompanyGame } from "@/client";
import { CollapsibleSection } from "@/components/ui/CollapsibleSection";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { ListViewModeToggle } from "@/components/ui/ListViewModeToggle";
import { Panel } from "@/components/ui/Panel";
import { resolveColumnCount } from "@/components/ui/VirtualGridList";

import { useGamePreviewDrawer } from "../hooks/useGamePreviewDrawer";
import IGDBImageSize, { getIGDBImageURL } from "../utils/IGDBIntegration";
import { CompanyGamesList } from "./CompanyGamesList";

// Related games are browsed, not scanned, so the covers are large enough to read titles: at most five per row.
const RELATED_COLUMNS = 5;
// A row of covers is about 300px at these sizes; the grid adds its own padding around the rows.
const ROW_HEIGHT_PX = 320;
const GRID_PADDING_PX = 60;
/** Rows shown before the list scrolls inside its section. */
const MAX_VISIBLE_ROWS = 2;

interface GameDetailsRelatedTabProps {
  gameDetails?: Game;
}

export default function GameDetailsRelatedTab({ gameDetails }: Readonly<GameDetailsRelatedTabProps>) {
  const { t } = useTranslation("games");
  const { openPreview, previewDrawer } = useGamePreviewDrawer();
  const { width: viewportWidth } = useViewportSize();

  // Fit the grid to its rows (up to two) so a short list isn't followed by empty space.
  const gridHeight = (gameCount: number) => {
    const columnCount = resolveColumnCount(viewportWidth, RELATED_COLUMNS);
    const rows = Math.min(Math.ceil(gameCount / columnCount), MAX_VISIBLE_ROWS);
    return `${rows * ROW_HEIGHT_PX + GRID_PADDING_PX}px`;
  };

  const sections: { title: string; games: CompanyGame[] | undefined }[] = [
    { title: t("related.dlcs"), games: gameDetails?.dlcs },
    { title: t("related.expansions"), games: gameDetails?.expansions },
    { title: t("related.standaloneExpansions"), games: gameDetails?.standalone_expansions },
    { title: t("related.bundles"), games: gameDetails?.bundles },
    { title: t("related.expandedGames"), games: gameDetails?.expanded_games },
    { title: t("related.forks"), games: gameDetails?.forks },
    { title: t("related.ports"), games: gameDetails?.ports },
  ];

  const parentGame = gameDetails?.parent_game;
  const firstFilled = sections.find(section => section.games && section.games.length > 0);
  const hasAnyList = firstFilled !== undefined;

  const renderSection = ({ title, games }: { title: string; games: CompanyGame[] | undefined }) => {
    if (!games || games.length === 0) {
      return null;
    }
    return (
      <CollapsibleSection key={title} title={title} count={games.length} defaultOpen={title === firstFilled?.title}>
        <CompanyGamesList
          games={games}
          gridHeight={gridHeight(games.length)}
          columnCount={RELATED_COLUMNS}
          onPreview={openPreview}
        />
      </CollapsibleSection>
    );
  };

  return (
    <Stack gap={16}>
      {hasAnyList && (
        <Group justify="flex-end">
          <ListViewModeToggle />
        </Group>
      )}

      {parentGame && (
        <CollapsibleSection title={t("related.parentGame")} defaultOpen={true}>
          <Box maw={200}>
            <ItemOverlay
              itemPageUrl={`/game/${parentGame.id}/${parentGame.slug}`}
              onPreview={() => openPreview(parentGame.id, [])}
              itemCoverUrl={
                parentGame.cover_image_id
                  ? getIGDBImageURL(parentGame.cover_image_id, IGDBImageSize.COVER_BIG_264_374)
                  : null
              }
              name={parentGame.title}
            />
          </Box>
        </CollapsibleSection>
      )}

      {sections.map(section => renderSection(section))}

      {!parentGame && !hasAnyList && (
        <Panel
          p={"32px"}
          style={{
            textAlign: "center",
            color: "var(--color-text-500)",
            fontStyle: "italic",
          }}
        >
          {t("related.noRelatedGames")}
        </Panel>
      )}
      {previewDrawer}
    </Stack>
  );
}
