import { autoScrollForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import type { Edge } from "@atlaskit/pragmatic-drag-and-drop-hitbox/types";
import { Box, Loader } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import type { CollectionItem } from "@/client";
import type { OpenGamePreview } from "@/features/games/hooks/useGamePreviewDrawer";
import { useMyGameListEntries } from "@/features/games/hooks/useMyGameListEntries";
import { useLoadMoreRef } from "@/hooks/useLoadMoreRef";

import { useCollectionItemsByTierInfiniteQuery } from "../../hooks/useCollectionQueries";
import { type Tier, UNASSIGNED_TIER } from "../../utils/tiers";
import { SortableGameCard } from "./SortableGameCard";
import { TierDropZone } from "./TierDropZone";

import styles from "./TierSection.module.css";

interface TierSectionProps {
  collectionId: number;
  tier: Tier;
  isOwner: boolean;
  onRemove?: (itemId: number, gameTitle: string) => void;
  onItemMove: (itemId: string, sourceTierId: string, targetTierId: string) => void;
  onReorder: (
    itemId: string,
    sourceTierId: string,
    targetTierId: string,
    sourceIndex: number,
    targetIndex: number,
    edge: Edge | null,
  ) => void;
  onDescriptionChange: (itemId: number, newDescription: string) => void;
  /** Opens the viewer's own list entry for a game. */
  onEditEntry: (gameId: number) => void;
  onPreview: OpenGamePreview;
}

/** One tier with its games, or the tray with the games that have no tier yet. */
export const TierSection = React.memo(function TierSectionInner({
  collectionId,
  tier,
  isOwner,
  onRemove,
  onItemMove,
  onReorder,
  onDescriptionChange,
  onEditEntry,
  onPreview,
}: Readonly<TierSectionProps>) {
  const { t } = useTranslation("collections");
  const cardsRef = React.useRef<HTMLDivElement>(null);
  const isTray = tier.id === UNASSIGNED_TIER;

  const { data, isLoading, isFetchingNextPage, hasNextPage, fetchNextPage } = useCollectionItemsByTierInfiniteQuery(
    collectionId,
    tier.id,
  );

  const items = React.useMemo(() => data?.pages.flatMap(page => page.results) || [], [data]);
  const games = React.useMemo(() => items.map(item => item.game), [items]);
  const myEntries = useMyGameListEntries(React.useMemo(() => games.map(game => game.id), [games]));
  const totalCount = data?.pages[0]?.count ?? 0;

  const loadMoreRef = useLoadMoreRef(fetchNextPage, hasNextPage && !isFetchingNextPage);

  // The tray scrolls sideways while a card is dragged near its ends; the page scrolls for everything else.
  const hasItems = items.length > 0;
  React.useEffect(() => {
    const element = cardsRef.current;
    if (!element || !isOwner || !isTray) {
      return;
    }

    return autoScrollForElements({
      element,
      canScroll: ({ source }) => source.data.type === "tier-item",
    });
  }, [isOwner, isTray, hasItems]);

  const renderGameCard = (item: CollectionItem, index: number) => {
    return (
      <Box key={item.id} className={styles.card}>
        <SortableGameCard
          id={String(item.id)}
          collectionItemId={item.id}
          addedBy={item.added_by}
          gameId={item.game.id}
          gameSlug={item.game.slug || ""}
          tierId={tier.id}
          index={index}
          title={item.game.title}
          coverImageId={item.game.cover_image_id}
          description={item.description}
          isOwner={isOwner}
          onRemove={onRemove ? () => onRemove(item.id, item.game.title) : undefined}
          onReorder={onReorder}
          onDescriptionChange={newDesc => onDescriptionChange(item.id, newDesc)}
          onMoveToTier={targetTierId => onItemMove(String(item.id), tier.id, targetTierId)}
          myEntry={myEntries.get(item.game.id)}
          onEditEntry={onEditEntry}
          onPreview={() => onPreview(item.game.id, games)}
        />
      </Box>
    );
  };

  const renderCards = () => {
    if (isLoading) {
      return (
        <Box className={styles.hint}>
          <Loader size="sm" />
        </Box>
      );
    }
    if (!hasItems) {
      const emptyLabel = isOwner ? t("tierList.dragHint") : t("tierList.emptyTier");
      return <Box className={styles.hint}>{isTray ? t("tierList.allAssigned") : emptyLabel}</Box>;
    }
    return (
      <Box ref={cardsRef} className={styles.cards}>
        {items.map((item, index) => renderGameCard(item, index))}
        {hasNextPage && <span ref={loadMoreRef} />}
      </Box>
    );
  };

  const name = isTray ? t("tierList.unassigned") : t("tierList.tierLabel", { label: tier.label });
  const zone = (
    <TierDropZone tierId={tier.id} isEmpty={!hasItems} isOwner={isOwner} onItemMove={onItemMove}>
      {renderCards()}
    </TierDropZone>
  );

  if (isTray) {
    return (
      <Box component="section" className={styles.tray} aria-label={name}>
        <Box className={styles.trayTitle}>
          {name}
          <span className={styles.count}>{totalCount}</span>
        </Box>
        {zone}
      </Box>
    );
  }
  return (
    <Box component="section" className={styles.tier} aria-label={name}>
      <Box className={styles.label} style={{ background: tier.color }}>
        {tier.label}
        <span className={styles.count} title={t("tierList.itemCount", { count: totalCount })}>
          {totalCount}
        </span>
      </Box>
      {zone}
    </Box>
  );
});
