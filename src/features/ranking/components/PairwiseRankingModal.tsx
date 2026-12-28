import { ActionIcon, Group, Kbd, Menu, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconArrowBackUp, IconDotsVertical, IconRefresh, IconScale, IconSwords } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import type { CollectionItem } from "@/client";
import { AppModal } from "@/components/ui/AppModal";
import { Button } from "@/components/ui/Button";
import { useBulkReorderCollectionItems } from "@/features/collections/hooks/useCollectionQueries";
import { useConfirm } from "@/hooks/useConfirm";

import { useDuelControls } from "../hooks/useDuelControls";
import { useRankingSession } from "../hooks/useRankingSession";
import { sortByCollectionOrder } from "../utils/rankingSort";
import { getTotalDuels, getTotalRounds } from "../utils/swissTournament";
import { DuelView } from "./DuelView";
import { PairwiseRankingResults } from "./PairwiseRankingResults";
import { ProgressBar } from "./ProgressBar";

import styles from "./PairwiseRankingModal.module.css";

interface PairwiseRankingModalProps {
  collectionId: number;
  collectionItems: CollectionItem[];
  onClose: () => void;
}

export default function PairwiseRankingModal({
  collectionId,
  collectionItems,
  onClose,
}: Readonly<PairwiseRankingModalProps>) {
  const { t } = useTranslation("ranking");
  const items = React.useMemo(() => sortByCollectionOrder(collectionItems), [collectionItems]);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const { confirm, confirmModal, isConfirming } = useConfirm();
  const { mutateAsync: bulkReorderItems, isPending: isApplying } = useBulkReorderCollectionItems();

  const session = useRankingSession(collectionId, items);
  const { state, currentDuel, rankedItems, progress, isFinished } = session;
  const controls = useDuelControls({
    hasShortcuts: state === "dueling" && !isMenuOpen && !isConfirming,
    onChoice: session.submitChoice,
    onSkip: session.skip,
    onUndo: session.undo,
  });

  const handleApply = async () => {
    try {
      await bulkReorderItems({
        collectionId,
        items: rankedItems.map((item, index) => ({ id: item.itemId, position: index })),
      });
      notifications.show({ title: t("modal.successTitle"), message: t("modal.applySuccess"), color: "green" });
      onClose();
    } catch (error) {
      console.error("Failed to apply ranking:", error);
      notifications.show({ title: t("modal.errorTitle"), message: t("modal.applyFailed"), color: "red" });
    }
  };

  const handleStartFresh = async () => {
    const confirmed = await confirm({
      title: t("modal.confirmStartFreshTitle"),
      message: t("modal.confirmStartFreshMessage"),
      confirmLabel: t("modal.confirmStartFreshButton"),
      isDestructive: true,
    });
    if (confirmed) session.startNew();
  };

  // Progress is saved after every duel, so closing needs no question.
  const handleClose = () => {
    // Escape in the confirmation reaches this window too.
    if (isConfirming) return;
    controls.flush();
    onClose();
  };

  const handleViewResults = () => {
    controls.flush();
    session.viewResults();
  };

  const renderIntro = () => {
    if (items.length < 2) {
      return (
        <div className={styles.intro}>
          <IconScale size={40} stroke={1.5} aria-hidden className={styles.introIcon} />
          <h3 className={styles.introTitle}>{t("modal.notEnoughTitle")}</h3>
          <Text c="var(--color-text-600)">{t("modal.notEnoughMessage")}</Text>
        </div>
      );
    }
    return (
      <div className={styles.intro}>
        <IconSwords size={40} stroke={1.5} aria-hidden className={styles.introIcon} />
        <h3 className={styles.introTitle}>{t("modal.rankTitle")}</h3>
        <Text c="var(--color-text-600)">{t("modal.rankDescription")}</Text>
        <Text size="sm" c="var(--color-text-500)">
          {t("modal.gamesCount", { count: items.length })} &middot;{" "}
          {t("modal.roundsCount", { count: getTotalRounds(items.length) })} &middot;{" "}
          {t("modal.duelsCount", { count: getTotalDuels(items.length) })}
        </Text>
        {session.canResume && (
          <Text size="sm" fw={700} c="var(--color-text-900)">
            {t("modal.savedProgress", { count: session.savedDuels })}
          </Text>
        )}
        <Group gap={12} justify="center" mt={12}>
          {session.canResume ? (
            <>
              <Button variant="outline" onClick={handleStartFresh}>
                {t("modal.startFreshButton")}
              </Button>
              <Button onClick={session.resume}>{t("modal.resumeSession")}</Button>
            </>
          ) : (
            <Button onClick={session.startNew}>{t("modal.startRanking")}</Button>
          )}
        </Group>
      </div>
    );
  };

  const undoButton = (
    <Button
      variant="ghost"
      size="sm"
      onClick={controls.undo}
      disabled={!session.canUndo}
      leftSection={<IconArrowBackUp size={16} />}
    >
      {t("duel.undo")}
      <Kbd size="xs" ml={6} visibleFrom="sm" aria-hidden>
        Z
      </Kbd>
    </Button>
  );

  const renderFooter = () => {
    if (state === "dueling") {
      return (
        <div className={styles.footer}>
          {undoButton}
          <Button variant="ghost" size="sm" onClick={controls.skip}>
            {t("duel.skipPair")}
            <Kbd size="xs" ml={6} visibleFrom="sm" aria-hidden>
              S
            </Kbd>
          </Button>
          <Button variant="outline" size="sm" onClick={handleViewResults} className={styles.footerEnd}>
            {t("modal.viewResults")}
          </Button>
        </div>
      );
    }
    if (state === "results") {
      return (
        <div className={styles.footer}>
          <Button variant="outline" size="sm" onClick={session.continueDueling} className={styles.footerEnd}>
            {isFinished ? t("results.bonusRound") : t("results.continueDueling")}
          </Button>
          <Button size="sm" onClick={handleApply} isLoading={isApplying}>
            {t("results.applyToCollection")}
          </Button>
        </div>
      );
    }
    return null;
  };

  const menu = state !== "idle" && (
    <Menu position="bottom-end" shadow="md" opened={isMenuOpen} onChange={setIsMenuOpen}>
      <Menu.Target>
        <ActionIcon variant="subtle" color="gray" size="lg" radius="xl" aria-label={t("modal.moreOptions")}>
          <IconDotsVertical size={20} />
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        {/* The last duel leads straight to the results, so it can be taken back from here. */}
        {state === "results" && session.canUndo && (
          <Menu.Item leftSection={<IconArrowBackUp size={16} />} onClick={session.undo}>
            {t("duel.undoLast")}
          </Menu.Item>
        )}
        <Menu.Item
          c="var(--color-danger-text)"
          leftSection={<IconRefresh size={16} />}
          onClick={() => void handleStartFresh()}
        >
          {t("modal.startFreshButton")}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );

  return (
    <>
      <AppModal
        opened
        onClose={handleClose}
        title={state === "results" ? t("results.title") : t("modal.title")}
        size="48rem"
        fullScreenOnMobile
        bodyPadding="16px"
        headerActions={menu}
        footer={renderFooter()}
      >
        {state === "idle" && renderIntro()}
        {state === "dueling" && currentDuel && progress && (
          <>
            <ProgressBar progress={progress} />
            <DuelView duel={currentDuel} collectionItems={items} picked={controls.picked} onChoose={controls.choose} />
          </>
        )}
        {state === "results" && progress && (
          <PairwiseRankingResults items={rankedItems} collectionItems={items} progress={progress} />
        )}
      </AppModal>
      {confirmModal}
    </>
  );
}
