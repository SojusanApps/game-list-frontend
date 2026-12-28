import { ActionIcon, Box, Menu, NumberInput, Text, Tooltip, UnstyledButton, VisuallyHidden } from "@mantine/core";
import {
  IconArrowBarToDown,
  IconArrowBarToUp,
  IconArrowDown,
  IconArrowUp,
  IconDotsVertical,
  IconExternalLink,
  IconGripVertical,
  IconHash,
  IconNote,
  IconTrash,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { type CollectionItem, type GameList, TargetTypeEnum } from "@/client";
import { SafeImage } from "@/components/ui/SafeImage";
import { CardStatusControl } from "@/features/games/components/CardStatusControl";
import { ScoreBadge } from "@/features/games/components/ScoreBadge";
import { getGameTypeBadge } from "@/features/games/utils/gameType";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { ReportButton } from "@/features/moderation/components/ReportButton";
import { WarnAndRemoveButton } from "@/features/moderation/components/WarnAndRemoveButton";
import { cn } from "@/utils/cn";
import { handlePreviewClick } from "@/utils/previewClick";
import { hasScore } from "@/utils/ratingUtils";

import { RankingNote } from "./RankingNote";

import styles from "./RankingRow.module.css";

interface RankInputProps {
  rank: number;
  total: number;
  gameTitle: string;
  onSubmit: (rank: number) => void;
  onClose: () => void;
}

function RankInput({ rank, total, gameTitle, onSubmit, onClose }: Readonly<RankInputProps>): React.JSX.Element {
  const { t } = useTranslation("collections");
  const [value, setValue] = React.useState<number | string>(rank);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    inputRef.current?.focus({ preventScroll: true });
    inputRef.current?.select();
  }, []);

  const submit = () => {
    if (typeof value === "number" && value >= 1) onSubmit(Math.min(value, total));
    onClose();
  };

  return (
    <NumberInput
      ref={inputRef}
      aria-label={t("rankingRow.newRank", { title: gameTitle, total })}
      classNames={{ input: styles.rankInput }}
      hideControls
      allowDecimal={false}
      allowNegative={false}
      value={value}
      onChange={setValue}
      onBlur={submit}
      onKeyDown={event => {
        if (event.key === "Enter") submit();
        if (event.key === "Escape") onClose();
      }}
    />
  );
}

interface RowMenuProps {
  item: CollectionItem;
  rank: number;
  total: number;
  onMove: (toRank: number) => void;
  onEditRank: () => void;
  onEditNote: () => void;
  onRemove: () => void;
}

function RowMenu({ item, rank, total, onMove, onEditRank, onEditNote, onRemove }: Readonly<RowMenuProps>) {
  const { t } = useTranslation("collections");
  const { game } = item;
  return (
    // Focus must not go back to the button: some options move it to a field in the row.
    <Menu position="bottom-end" withArrow shadow="md" returnFocus={false}>
      <Menu.Target>
        <ActionIcon
          className={styles.menu}
          variant="subtle"
          color="gray"
          size="lg"
          radius="md"
          aria-label={t("rankingRow.actionsFor", { title: game.title })}
        >
          <IconDotsVertical size={20} stroke={1.5} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Item leftSection={<IconNote size={16} />} onClick={onEditNote}>
          {item.description ? t("rankingRow.editNote") : t("rankingRow.addNote")}
        </Menu.Item>
        <Menu.Item component={Link} to={`/game/${game.id}/${game.slug}`} leftSection={<IconExternalLink size={16} />}>
          {t("rankingRow.gamePage")}
        </Menu.Item>
        {total > 1 && (
          <>
            <Menu.Divider />
            <Menu.Item leftSection={<IconArrowBarToUp size={16} />} disabled={rank === 1} onClick={() => onMove(1)}>
              {t("rankingRow.moveToTop")}
            </Menu.Item>
            <Menu.Item leftSection={<IconArrowUp size={16} />} disabled={rank === 1} onClick={() => onMove(rank - 1)}>
              {t("rankingRow.moveUp")}
            </Menu.Item>
            <Menu.Item
              leftSection={<IconArrowDown size={16} />}
              disabled={rank === total}
              onClick={() => onMove(rank + 1)}
            >
              {t("rankingRow.moveDown")}
            </Menu.Item>
            <Menu.Item
              leftSection={<IconArrowBarToDown size={16} />}
              disabled={rank === total}
              onClick={() => onMove(total)}
            >
              {t("rankingRow.moveToBottom")}
            </Menu.Item>
            <Menu.Item leftSection={<IconHash size={16} />} onClick={onEditRank}>
              {t("rankingRow.moveToRank")}
            </Menu.Item>
          </>
        )}
        <Menu.Divider />
        <Menu.Item color="error" leftSection={<IconTrash size={16} />} onClick={onRemove}>
          {t("rankingRow.removeGame")}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

export interface RankingRowProps {
  item: CollectionItem;
  rank: number;
  /** Number of games in the whole ranking. */
  total: number;
  /** The viewer's list entry for this game; null when it is not on their list, undefined while not known. */
  myEntry?: GameList | null;
  canEdit: boolean;
  /** Whether the row can be dragged right now. */
  canDrag: boolean;
  isCompact: boolean;
  showAddedBy: boolean;
  isEditingNote: boolean;
  onEditingNoteChange: (isEditing: boolean) => void;
  onSaveNote: (itemId: number, note: string) => Promise<unknown>;
  onMove: (item: CollectionItem, toRank: number) => void;
  onRemove: (itemId: number, gameTitle: string) => void;
  onPreview: (gameId: number) => void;
  onEditEntry: (gameId: number) => void;
}

export function RankingRow({
  item,
  rank,
  total,
  myEntry,
  canEdit,
  canDrag,
  isCompact,
  showAddedBy,
  isEditingNote,
  onEditingNoteChange,
  onSaveNote,
  onMove,
  onRemove,
  onPreview,
  onEditEntry,
}: Readonly<RankingRowProps>): React.JSX.Element {
  const { t } = useTranslation("collections");
  const [isEditingRank, setIsEditingRank] = React.useState(false);
  const { game } = item;
  const note = item.description;
  const coverUrl = game.cover_image_id && getIGDBImageURL(game.cover_image_id, IGDBImageSize.COVER_BIG_264_374);
  const meta = [
    game.release_date?.slice(0, 4),
    getGameTypeBadge(game.game_type),
    showAddedBy && item.added_by && `${t("detail.addedByLabel")} ${item.added_by.username}`,
  ].filter(Boolean);

  const linkProps = {
    to: `/game/${game.id}/${game.slug}`,
    "aria-haspopup": "dialog" as const,
    // Dragging the link would drag its address instead of the row.
    draggable: false,
    onClick: (event: React.MouseEvent) => handlePreviewClick(event, () => onPreview(game.id)),
  };

  return (
    <article
      className={cn(styles.row, canEdit && styles.editable, isCompact && styles.compact)}
      aria-label={`${rank}. ${game.title}`}
    >
      {canEdit && (
        // Decorative: the row's menu covers moving it without a mouse.
        <Box className={cn(styles.handle, !canDrag && styles.handleOff)} aria-hidden>
          <IconGripVertical size={18} stroke={1.5} />
        </Box>
      )}

      <div className={styles.rank}>
        {isEditingRank && (
          <RankInput
            rank={rank}
            total={total}
            gameTitle={game.title}
            onSubmit={toRank => toRank !== rank && onMove(item, toRank)}
            onClose={() => setIsEditingRank(false)}
          />
        )}
        {!isEditingRank && canEdit && total > 1 && (
          <Tooltip label={t("rankingRow.clickToEditRank")} withArrow>
            <UnstyledButton className={styles.rankButton} onClick={() => setIsEditingRank(true)}>
              {rank}
            </UnstyledButton>
          </Tooltip>
        )}
        {!isEditingRank && !(canEdit && total > 1) && rank}
      </div>

      <Link {...linkProps} className={styles.cover} tabIndex={-1} aria-hidden>
        <SafeImage
          containerStyle={{ width: "100%", height: "100%" }}
          src={coverUrl || undefined}
          alt=""
          loading="lazy"
          objectFit="cover"
        />
      </Link>

      <div className={styles.body}>
        <div className={styles.titleLine}>
          <Link {...linkProps} className={styles.title}>
            {game.title}
          </Link>
          {isCompact && note && (
            <Tooltip label={note} withArrow multiline maw={320}>
              <Box component="span" className={styles.noteMark}>
                <IconNote size={16} aria-hidden />
                <VisuallyHidden>{t("rankingRow.hasNote")}</VisuallyHidden>
              </Box>
            </Tooltip>
          )}
        </div>
        <div className={styles.details}>
          {meta.length > 0 && (
            <Text span fz="sm" c="var(--color-text-500)">
              {meta.join(" · ")}
            </Text>
          )}
          {myEntry !== undefined && (
            <CardStatusControl
              variant="inline"
              gameId={game.id}
              title={game.title}
              entry={myEntry}
              onEdit={myEntry ? () => onEditEntry(game.id) : undefined}
            />
          )}
          {hasScore(myEntry?.score) && <ScoreBadge score={myEntry?.score} />}
        </div>
      </div>

      {canEdit && (
        <RowMenu
          item={item}
          rank={rank}
          total={total}
          onMove={toRank => onMove(item, toRank)}
          onEditRank={() => setIsEditingRank(true)}
          onEditNote={() => onEditingNoteChange(true)}
          onRemove={() => onRemove(item.id, game.title)}
        />
      )}

      {(isEditingNote || (!isCompact && (note || canEdit))) && (
        <div className={styles.note}>
          <RankingNote
            gameTitle={game.title}
            note={note}
            canEdit={canEdit}
            isEditing={isEditingNote}
            onEdit={() => onEditingNoteChange(true)}
            onClose={() => onEditingNoteChange(false)}
            onSave={text => onSaveNote(item.id, text)}
            actions={
              !canEdit &&
              item.added_by && (
                <div className={styles.noteActions}>
                  <ReportButton
                    targetType={TargetTypeEnum.COLLECTION_ITEM_NOTE}
                    targetId={item.id}
                    ownerId={item.added_by.id}
                    ownerUsername={item.added_by.username}
                  />
                  <WarnAndRemoveButton
                    targetType={TargetTypeEnum.COLLECTION_ITEM_NOTE}
                    targetId={item.id}
                    ownerId={item.added_by.id}
                    ownerUsername={item.added_by.username}
                  />
                </div>
              )
            }
          />
        </div>
      )}
    </article>
  );
}
