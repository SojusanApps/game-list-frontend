import { autoScrollWindowForElements } from "@atlaskit/pragmatic-drag-and-drop-auto-scroll/element";
import type { Edge } from "@atlaskit/pragmatic-drag-and-drop-hitbox/types";
import { Stack } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { TierEnum, BlankEnum } from "@/client";
import { GameListModal } from "@/features/games/components/GameListModal";
import { useGamePreviewDrawer } from "@/features/games/hooks/useGamePreviewDrawer";

import { useUpdateCollectionItemTier, useUpdateCollectionItem } from "../../hooks/useCollectionQueries";
import { TIERS } from "../../utils/tiers";
import { TierSection } from "./TierSection";

interface TierListViewProps {
  collectionId: number;
  isOwner: boolean;
  onRemove?: (itemId: number, gameTitle: string) => void;
  /** The window for adding games shows the `preview` of the address itself while it is open. */
  isPreviewPaused: boolean;
}

export const TierListView = React.memo(function TierListViewInner({
  collectionId,
  isOwner,
  onRemove,
  isPreviewPaused,
}: Readonly<TierListViewProps>) {
  const { t } = useTranslation("collections");
  const [editingGameId, setEditingGameId] = React.useState<number | null>(null);
  const { openPreview, previewDrawer } = useGamePreviewDrawer();
  const { mutateAsync: updateItemTier } = useUpdateCollectionItemTier();
  const { mutateAsync: updateItem } = useUpdateCollectionItem();

  // Lets a card reach tiers that are off screen.
  React.useEffect(() => {
    if (!isOwner) {
      return;
    }
    return autoScrollWindowForElements({ canScroll: ({ source }) => source.data.type === "tier-item" });
  }, [isOwner]);

  const handleItemMove = React.useCallback(
    async (itemId: string, sourceTierId: string, targetTierId: string) => {
      if (!isOwner) {
        return;
      }

      const numericItemId = Math.trunc(Number(itemId));
      const tierConfig = TIERS.find(tier => tier.id === targetTierId);
      if (!tierConfig) {
        return;
      }

      const targetTier = tierConfig.id === "UNRANKED" ? BlankEnum[""] : tierConfig.id;

      try {
        await updateItemTier({
          collectionId,
          itemId: numericItemId,
          tier: targetTier,
          oldTier: sourceTierId as TierEnum | "UNRANKED",
        });
      } catch (error) {
        notifications.show({ title: t("tierList.errorTitle"), message: t("tierList.failedToMove"), color: "red" });
        console.error(error);
      }
    },
    [isOwner, collectionId, updateItemTier, t],
  );

  const handleReorder = React.useCallback(
    async (
      itemId: string,
      sourceTierId: string,
      targetTierId: string,
      sourceIndex: number,
      targetIndex: number,
      edge: Edge | null,
    ) => {
      if (!isOwner) {
        return;
      }

      const numericItemId = Math.trunc(Number(itemId));
      const tierConfig = TIERS.find(tier => tier.id === targetTierId);
      if (!tierConfig) {
        return;
      }

      const targetTier = tierConfig.id === "UNRANKED" ? BlankEnum[""] : tierConfig.id;

      // Calculate insertion position (0-based for API)
      let position = targetIndex;
      if (edge === "right") {
        position += 1;
      }

      // If moving within the same tier, adjust for the item being removed first
      // (sourceIndex is already absolute, calculated in SortableGameCard)
      if (sourceTierId === targetTierId && sourceIndex < position) {
        position -= 1;
      }

      try {
        await updateItemTier({
          collectionId,
          itemId: numericItemId,
          tier: targetTier,
          position,
          oldTier: sourceTierId as TierEnum | "UNRANKED",
        });
      } catch (error) {
        notifications.show({ title: t("tierList.errorTitle"), message: t("tierList.failedToReorder"), color: "red" });
        console.error(error);
      }
    },
    [isOwner, collectionId, updateItemTier, t],
  );

  const handleDescriptionChange = React.useCallback(
    async (itemId: number, newDescription: string) => {
      if (!isOwner) return;

      try {
        await updateItem({ id: itemId, body: { description: newDescription } });
        notifications.show({
          title: t("tierList.successTitle"),
          message: t("tierList.descriptionUpdated"),
          color: "green",
        });
      } catch (error) {
        notifications.show({
          title: t("tierList.errorTitle"),
          message: t("tierList.failedToUpdateDescription"),
          color: "red",
        });
        console.error(error);
      }
    },
    [isOwner, updateItem, t],
  );

  return (
    <Stack gap={8}>
      {TIERS.map(tier => (
        <TierSection
          key={tier.id}
          collectionId={collectionId}
          tier={tier}
          isOwner={isOwner}
          onRemove={onRemove}
          onItemMove={handleItemMove}
          onReorder={handleReorder}
          onDescriptionChange={handleDescriptionChange}
          onEditEntry={setEditingGameId}
          onPreview={openPreview}
        />
      ))}
      {!isPreviewPaused && previewDrawer}
      {editingGameId !== null && <GameListModal gameId={editingGameId} opened onClose={() => setEditingGameId(null)} />}
    </Stack>
  );
});
