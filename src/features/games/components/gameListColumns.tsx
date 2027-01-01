import { ActionIcon, Badge, Group, Text } from "@mantine/core";
import { IconEdit, IconDeviceGamepad2Filled } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { type ColumnDef, createColumnHelper } from "@tanstack/react-table";
import type { TFunction } from "i18next";

import { GameList, TargetTypeEnum } from "@/client";
import { type PaginatedTableFeatures } from "@/components/ui/PaginatedTable";
import { TruncatedText } from "@/components/ui/TruncatedText";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { getStatusConfig } from "@/features/games/utils/statusConfig";
import { ReportButton } from "@/features/moderation/components/ReportButton";
import { formatDisplayDate } from "@/utils/dateUtils";
import { playtimeMinutesToHours } from "@/utils/playtimeUtils";
import { handlePreviewClick } from "@/utils/previewClick";

import { CoverThumb } from "./CoverThumb";
import { ScoreBadge } from "./ScoreBadge";
import { StatusChip } from "./StatusChip";

const COVER_WIDTH = 40;
const COVER_HEIGHT = 56;
const EMPTY = "—";

const columnHelper = createColumnHelper<PaginatedTableFeatures, GameList>();

interface CreateGameListColumnsArgs {
  t: TFunction<"games">;
  isOwner: boolean;
  ownerUsername?: string;
  onPreview: (gameId: number) => void;
  onEdit: (gameListItem: GameList) => void;
}

export function createGameListColumns({
  t,
  isOwner,
  ownerUsername,
  onPreview,
  onEdit,
}: CreateGameListColumnsArgs): ColumnDef<PaginatedTableFeatures, GameList, any>[] {
  const columns: ColumnDef<PaginatedTableFeatures, GameList, any>[] = [
    columnHelper.display({
      id: "cover",
      header: "",
      cell: ({ row }) => (
        <CoverThumb
          src={
            row.original.game_cover_image
              ? getIGDBImageURL(row.original.game_cover_image, IGDBImageSize.COVER_SMALL_90_128)
              : undefined
          }
          alt={row.original.title}
          width={COVER_WIDTH}
          height={COVER_HEIGHT}
        />
      ),
    }),
    columnHelper.accessor("title", {
      id: "title",
      header: t("gameList.table.title"),
      cell: info => (
        <Group gap="xs" wrap="wrap">
          <Link
            to="/game/$id/$slug"
            params={{ id: String(info.row.original.game_id), slug: info.row.original.game_slug }}
            aria-haspopup="dialog"
            onClick={event => handlePreviewClick(event, () => onPreview(info.row.original.game_id))}
            style={{ fontWeight: 600, color: "var(--color-link)" }}
          >
            {info.getValue()}
          </Link>
          {info.row.original.owned_on.length > 0 && (
            <Badge
              variant="light"
              size="sm"
              color="green"
              leftSection={<IconDeviceGamepad2Filled size={12} aria-hidden />}
            >
              {t("gameList.table.owned")}
            </Badge>
          )}
        </Group>
      ),
    }),
    columnHelper.accessor("status_code", {
      id: "status",
      header: t("gameList.table.status"),
      cell: info => {
        const status = info.getValue();
        return getStatusConfig(status) ? <StatusChip status={status} /> : <Text fz="sm">{EMPTY}</Text>;
      },
    }),
    columnHelper.accessor("score", {
      id: "score",
      header: t("gameList.table.score"),
      cell: info => <ScoreBadge score={info.getValue()} />,
    }),
    columnHelper.accessor("playtime", {
      id: "playtime",
      header: t("gameList.table.playtime"),
      cell: info => {
        const hours = playtimeMinutesToHours(info.getValue());
        return (
          <Text fz="sm" style={{ whiteSpace: "nowrap" }}>
            {hours ? t("gameList.table.hours", { hours }) : EMPTY}
          </Text>
        );
      },
    }),
    columnHelper.accessor("started_at", {
      id: "started",
      header: t("gameList.table.started"),
      cell: info => <Text fz="sm">{formatDisplayDate(info.getValue()) ?? EMPTY}</Text>,
    }),
    columnHelper.accessor("completed_at", {
      id: "completed",
      header: t("gameList.table.completed"),
      cell: info => <Text fz="sm">{formatDisplayDate(info.getValue()) ?? EMPTY}</Text>,
    }),
    columnHelper.display({
      id: "note",
      header: t("gameList.table.note"),
      cell: ({ row }) =>
        row.original.description ? (
          <Group gap={4} wrap="nowrap">
            <TruncatedText fz="sm" maw={240} c="var(--color-text-700)">
              {row.original.description}
            </TruncatedText>
            {!isOwner && (
              <ReportButton
                targetType={TargetTypeEnum.GAME_LIST_NOTE}
                targetId={row.original.id}
                ownerId={row.original.user}
                ownerUsername={ownerUsername ?? ""}
              />
            )}
          </Group>
        ) : (
          <Text fz="sm">{EMPTY}</Text>
        ),
    }),
  ];

  if (isOwner) {
    columns.push(
      columnHelper.display({
        id: "actions",
        header: t("gameList.table.actions"),
        cell: ({ row }) => (
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            aria-label={t("gameList.table.edit")}
            onClick={event => {
              event.stopPropagation();
              onEdit(row.original);
            }}
          >
            <IconEdit size={18} />
          </ActionIcon>
        ),
      }),
    );
  }

  return columns;
}
