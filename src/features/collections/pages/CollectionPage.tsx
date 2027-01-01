import { Skeleton, Stack, Box } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { getRouteApi } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { ModeEnum, TypeEnum } from "@/client";
import { ErrorState } from "@/components/ui/ErrorState";
import { PageMeta } from "@/components/ui/PageMeta";
import { PageShell } from "@/components/ui/PageShell";
import { useCurrentUserId, useIsOwner } from "@/features/auth";
import { PairwiseRankingModal } from "@/features/ranking";
import { useConfirm } from "@/hooks/useConfirm";
import { GRID_BOX_STYLE } from "@/utils/gridLayout";

import AddGameToCollectionModal from "../components/AddGameToCollectionModal";
import { CollectionGames } from "../components/CollectionGames";
import { CollectionHeader } from "../components/CollectionHeader";
import CreateCollectionModal from "../components/CreateCollectionModal";
import { RankingListView } from "../components/RankingList/RankingListView";
import { TierListView } from "../components/TierList/TierListView";
import {
  useCollectionDetail,
  useCollectionItemsInfiniteQuery,
  useRemoveCollectionItem,
} from "../hooks/useCollectionQueries";

const routeApi = getRouteApi("/collection/$id/$slug");

export default function CollectionPage(): React.JSX.Element {
  const { id } = routeApi.useParams();
  const collectionId = Number(id);

  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [isAddGameModalOpen, setIsAddGameModalOpen] = React.useState(false);
  const [isPairwiseModalOpen, setIsPairwiseModalOpen] = React.useState(false);

  const {
    data: collection,
    isLoading: isCollectionLoading,
    error: collectionError,
    refetch: refetchCollection,
  } = useCollectionDetail(collectionId);

  const isTierList = collection?.type === TypeEnum.TIE;
  // Tier lists don't report a failed load themselves; the other types do.
  const { error: itemsError, refetch: refetchItems } = useCollectionItemsInfiniteQuery(
    collectionId,
    {},
    { enabled: isTierList },
  );

  const { mutate: removeCollectionItem } = useRemoveCollectionItem();

  const isOwner = useIsOwner(collection?.user.id);
  const currentUserId = useCurrentUserId();

  const canEdit = React.useMemo(() => {
    if (isOwner) {
      return true;
    }
    if (!currentUserId || !collection) {
      return false;
    }

    return collection.mode === ModeEnum.C && collection.collaborators.some(c => Number(c.id) === currentUserId);
  }, [isOwner, currentUserId, collection]);

  const { t } = useTranslation("collections");
  const { confirm, confirmModal } = useConfirm();

  const handleDeleteItem = React.useCallback(
    async (itemId: number, gameTitle: string) => {
      if (!collectionId) {
        return;
      }
      const confirmed = await confirm({
        title: t("detail.removeTitle"),
        message: t("detail.removeConfirm", { title: gameTitle }),
        isDestructive: true,
      });
      if (confirmed) {
        removeCollectionItem(
          { itemId, collectionId },
          {
            onSuccess: () =>
              notifications.show({
                title: t("detail.successTitle"),
                message: t("detail.removeSuccess"),
                color: "green",
              }),
            onError: () =>
              notifications.show({ title: t("detail.errorTitle"), message: t("detail.removeFailed"), color: "red" }),
          },
        );
      }
    },
    [collectionId, removeCollectionItem, t, confirm],
  );

  const renderView = () => {
    if (!collection) {
      return null;
    }

    switch (collection.type) {
      case TypeEnum.TIE: {
        return (
          <Box style={GRID_BOX_STYLE}>
            <TierListView
              collectionId={collectionId}
              isOwner={canEdit}
              onRemove={handleDeleteItem}
              isPreviewPaused={isAddGameModalOpen}
            />
          </Box>
        );
      }
      case TypeEnum.RNK: {
        return (
          <RankingListView
            key={collection.id}
            collection={collection}
            canEdit={canEdit}
            onRemove={handleDeleteItem}
            isPreviewPaused={isAddGameModalOpen}
          />
        );
      }
      default: {
        return (
          <CollectionGames
            key={collection.id}
            collection={collection}
            canEdit={canEdit}
            onRemove={handleDeleteItem}
            isPreviewPaused={isAddGameModalOpen}
          />
        );
      }
    }
  };

  if (collectionError) {
    return (
      <Box p="xl" maw={560} mx="auto">
        <ErrorState title={t("detail.loadError")} onRetry={() => refetchCollection()} />
      </Box>
    );
  }

  return (
    <PageShell width="wide">
      <PageMeta title={collection?.name ?? t("detail.pageTitle")} />
      <Stack gap={24}>
        {isCollectionLoading ? (
          <Stack gap={16}>
            <Skeleton style={{ height: "24px", width: "256px", borderRadius: "9999px" }} />
            <Skeleton style={{ height: "48px", width: "384px", borderRadius: "8px" }} />
            <Skeleton style={{ height: "16px", width: "100%", maxWidth: "672px", borderRadius: "8px" }} />
          </Stack>
        ) : (
          collection && (
            <CollectionHeader
              collection={collection}
              onEdit={() => setIsModalOpen(true)}
              onAddGame={() => setIsAddGameModalOpen(true)}
              onPairwiseRank={collection.type === TypeEnum.RNK ? () => setIsPairwiseModalOpen(true) : undefined}
            />
          )
        )}

        {itemsError && isTierList ? <ErrorState onRetry={() => refetchItems()} /> : renderView()}
      </Stack>

      {isModalOpen && collection && (
        <CreateCollectionModal onClose={() => setIsModalOpen(false)} initialData={collection} mode="edit" />
      )}

      {isAddGameModalOpen && collection && (
        <AddGameToCollectionModal onClose={() => setIsAddGameModalOpen(false)} collection={collection} />
      )}

      {isPairwiseModalOpen && collection && (
        <PairwiseRankingModal
          collectionId={collection.id}
          collectionItems={collection.items}
          onClose={() => setIsPairwiseModalOpen(false)}
        />
      )}

      {confirmModal}
    </PageShell>
  );
}
