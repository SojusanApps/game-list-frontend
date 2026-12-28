import { ActionIcon, Box, Text } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import type { TFunction } from "i18next";

import { CollectionItem, GameList } from "@/client";
import { type PaginatedTableFeatures } from "@/components/ui/PaginatedTable";
import { CardStatusControl } from "@/features/games/components/CardStatusControl";
import { CoverThumb } from "@/features/games/components/CoverThumb";
import { ScoreBadge } from "@/features/games/components/ScoreBadge";
import { translateGameType } from "@/features/games/utils/gameType";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { formatDisplayDate } from "@/utils/dateUtils";
import { handlePreviewClick } from "@/utils/previewClick";

const COVER_WIDTH = 40;
const COVER_HEIGHT = 56;
const EMPTY = "—";

/**
 * A collection item with the viewer's own list entry for its game: null when the game is not on their list, undefined
 * while that is not known. It is part of the row, so the columns stay the same when an entry changes; new columns would
 * mount every cell again and close the status menu.
 */
export interface CollectionItemRow {
  item: CollectionItem;
  myEntry?: GameList | null;
}

const columnHelper = createColumnHelper<PaginatedTableFeatures, CollectionItemRow>();

interface CreateCollectionItemColumnsArgs {
  t: TFunction<"collections">;
  tGames: TFunction<"games">;
  canEdit: boolean;
  showAddedBy: boolean;
  /** Adds the viewer's own status and score. */
  showMyEntry: boolean;
  onPreview: (gameId: number) => void;
  onEditEntry: (gameId: number) => void;
  onRemove: (itemId: number, gameTitle: string) => void;
}

export function createCollectionItemColumns({
  t,
  tGames,
  canEdit,
  showAddedBy,
  showMyEntry,
  onPreview,
  onEditEntry,
  onRemove,
}: CreateCollectionItemColumnsArgs): ColumnDef<PaginatedTableFeatures, CollectionItemRow, any>[] {
  const columns: ColumnDef<PaginatedTableFeatures, CollectionItemRow, any>[] = [
    columnHelper.display({
      id: "cover",
      header: "",
      cell: ({ row }) => (
        <CoverThumb
          src={
            getIGDBImageURL(row.original.item.game.cover_image_id ?? "", IGDBImageSize.COVER_SMALL_90_128) || undefined
          }
          alt={row.original.item.game.title}
          width={COVER_WIDTH}
          height={COVER_HEIGHT}
        />
      ),
    }),
    columnHelper.accessor(row => row.item.game.title, {
      id: "title",
      header: t("detail.table.title"),
      cell: info => {
        const { game } = info.row.original.item;
        return (
          <Link
            to="/game/$id/$slug"
            params={{ id: String(game.id), slug: game.slug ?? "" }}
            style={{ fontWeight: 600, color: "var(--color-link)" }}
            aria-haspopup="dialog"
            onClick={event => {
              // The row opens the preview as well; one click should do it once.
              event.stopPropagation();
              handlePreviewClick(event, () => onPreview(game.id));
            }}
          >
            {info.getValue()}
          </Link>
        );
      },
    }),
    columnHelper.accessor(row => row.item.game.release_date, {
      id: "releaseDate",
      header: tGames("search.table.releaseDate"),
      cell: info => <Text fz="sm">{formatDisplayDate(info.getValue()) ?? EMPTY}</Text>,
    }),
    columnHelper.accessor(row => row.item.game.game_type, {
      id: "type",
      header: tGames("search.table.type"),
      cell: info => <Text fz="sm">{info.getValue() ? translateGameType(info.getValue()) : EMPTY}</Text>,
    }),
    columnHelper.accessor(row => row.item.game.average_score, {
      id: "averageScore",
      header: t("detail.table.averageScore"),
      cell: info => <ScoreBadge score={info.getValue()} />,
    }),
  ];

  if (showMyEntry) {
    columns.push(
      columnHelper.accessor(row => row.myEntry?.score, {
        id: "myScore",
        header: t("detail.table.myScore"),
        cell: info => <ScoreBadge score={info.getValue()} />,
      }),
      columnHelper.display({
        id: "myStatus",
        header: t("detail.table.myStatus"),
        cell: ({ row }) => {
          const { item, myEntry } = row.original;
          const { game } = item;
          // Clicks in the menu bubble up to the row, which would open the preview.
          return (
            <Box w="fit-content" onClick={event => event.stopPropagation()}>
              {myEntry !== undefined && (
                <CardStatusControl
                  variant="inline"
                  gameId={game.id}
                  title={game.title}
                  entry={myEntry}
                  onEdit={myEntry ? () => onEditEntry(game.id) : undefined}
                />
              )}
            </Box>
          );
        },
      }),
    );
  }

  if (showAddedBy) {
    columns.push(
      columnHelper.accessor(row => row.item.added_by?.username, {
        id: "addedBy",
        header: t("detail.table.addedBy"),
        cell: info => (
          <Text fz="sm" c="dimmed">
            {info.getValue() ?? EMPTY}
          </Text>
        ),
      }),
    );
  }

  if (canEdit) {
    columns.push(
      columnHelper.display({
        id: "actions",
        header: t("detail.table.actions"),
        cell: ({ row }) => (
          <ActionIcon
            variant="subtle"
            color="error"
            size="lg"
            aria-label={t("detail.table.removeNamed", { title: row.original.item.game.title })}
            onClick={event => {
              event.stopPropagation();
              onRemove(row.original.item.id, row.original.item.game.title);
            }}
          >
            <IconTrash size={18} />
          </ActionIcon>
        ),
      }),
    );
  }

  return columns;
}
