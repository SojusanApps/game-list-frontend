import { Text } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import type { CollectionDetail } from "@/client";
import { AppModal } from "@/components/ui/AppModal";
import { Button } from "@/components/ui/Button";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { GameCatalogueSearch } from "@/features/games/components/GameCatalogueSearch";
import { useGamePreviewDrawer } from "@/features/games/hooks/useGamePreviewDrawer";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { MODAL_UNDER_PREVIEW_Z_INDEX, type PreviewGame } from "@/features/games/utils/previewGames";
import { fireAndForget } from "@/utils/promiseUtils";

import { useAddGamesToCollection } from "../hooks/useAddGamesToCollection";
import { AddToCollectionCardButton } from "./AddToCollectionCardButton";

const COLUMN_COUNT = 5;
/** What is left of the window under its title and the search field; on phones it takes the whole screen. */
const GRID_HEIGHT = "calc(90dvh - 230px)";
const GRID_HEIGHT_MOBILE = "calc(100dvh - 170px)";

interface AddGameToCollectionModalProps {
  onClose: () => void;
  collection: CollectionDetail;
}

/** Finds games in the catalogue and adds any number of them to the collection; it stays open until the user closes it. */
export default function AddGameToCollectionModal({
  onClose,
  collection,
}: Readonly<AddGameToCollectionModalProps>): React.JSX.Element {
  const { t } = useTranslation("collections");
  const isMobile = useMediaQuery("(max-width: 36em)");
  const [search, setSearch] = React.useState("");
  const [filters, setFilters] = React.useState<Record<string, unknown>>({});
  const [areFiltersOpen, setAreFiltersOpen] = React.useState(false);
  const { getState, addGame } = useAddGamesToCollection(collection);

  const renderPreviewAction = (game: PreviewGame) => {
    const state = getState(game.id);
    const isAdded = state === "added";
    return (
      <Button
        variant={isAdded ? "light" : "default"}
        disabled={isAdded}
        isLoading={state === "adding"}
        leftSection={isAdded ? <IconCheck size={16} aria-hidden /> : <IconPlus size={16} aria-hidden />}
        onClick={() => fireAndForget(addGame(game))}
      >
        {isAdded ? t("addGame.inCollection") : t("addGame.addToCollection")}
      </Button>
    );
  };
  const { previewId, openPreview, previewDrawer } = useGamePreviewDrawer({ renderAction: renderPreviewAction });

  return (
    <>
      <AppModal
        opened
        onClose={onClose}
        zIndex={MODAL_UNDER_PREVIEW_Z_INDEX}
        closeOnEscape={previewId === undefined && !areFiltersOpen}
        fullScreenOnMobile
        centered
        size={1200}
        title={
          <>
            {t("addGame.titlePrefix")}{" "}
            <Text span inherit c="var(--color-link)">
              {t("addGame.titleHighlight")}
            </Text>
          </>
        }
      >
        <GameCatalogueSearch
          search={search}
          onSearchChange={setSearch}
          filters={filters}
          onFiltersChange={setFilters}
          onFiltersToggle={setAreFiltersOpen}
          placeholder={t("addGame.searchPlaceholder")}
          columnCount={COLUMN_COUNT}
          gridHeight={isMobile ? GRID_HEIGHT_MOBILE : GRID_HEIGHT}
          renderGame={(game, results) => (
            <ItemOverlay
              name={game.title}
              itemPageUrl={`/game/${game.id}/${game.slug}`}
              onPreview={() => openPreview(game.id, results)}
              itemCoverUrl={
                game.cover_image_id ? getIGDBImageURL(game.cover_image_id, IGDBImageSize.COVER_BIG_264_374) : null
              }
              gameType={game.game_type}
              releaseDate={game.release_date}
              rating={game.average_score}
              actionSlot={
                <AddToCollectionCardButton
                  title={game.title}
                  state={getState(game.id)}
                  onAdd={() => fireAndForget(addGame(game))}
                />
              }
            />
          )}
        />
      </AppModal>
      {previewDrawer}
    </>
  );
}
