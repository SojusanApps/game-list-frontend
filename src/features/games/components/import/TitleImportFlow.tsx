import { Box, Stack, Text, Stepper, Group } from "@mantine/core";
import { IconCheck, IconInfoCircle, IconListSearch } from "@tabler/icons-react";
import { useBlocker } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { StoreEntry, StoreUnmatchedEntry } from "@/client";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/hooks/useConfirm";

import { useGetListedGameIds, useStoreLink, useStoreNotAGame } from "../../hooks/gameQueries";
import {
  certainSuggestion,
  countPickedGames,
  DuplicateGroup,
  entryKey,
  EntryPick,
  findDuplicateGroups,
  mergeStoreEntries,
  storeLinksForPicks,
  toMappingRef,
} from "../../utils/titleImport";
import { GameListLinkButton } from "./GameListLinkButton";
import { ImportEntryList } from "./ImportEntryList";
import { PlatformSyncButtons } from "./PlatformSyncButtons";
import { StoreSyncSummaryList } from "./StoreSyncSummaryList";
import { SuccessStep } from "./SuccessStep";
import { TitleMatchStep } from "./TitleMatchStep";
import { TitleMergeStep } from "./TitleMergeStep";
import { ImportedGame, Resolutions, StoreSyncSummary } from "./types";

import styles from "./TitleImportFlow.module.css";

// Stepper indices for the title flow.
const STEP_INPUT = 0;
const STEP_MATCH = 1;
const STEP_MERGE = 2;
const STEP_DONE = 3;

export const TitleImportFlow = () => {
  const { t } = useTranslation("games");

  const [activeStep, setActiveStep] = React.useState(STEP_INPUT);

  // Matching dozens of store titles by hand is the slowest task in the app: ask before leaving it half-done
  // (in-app navigation) and let the browser warn on refresh/close. Not persisted, in line with ADR 0006.
  const { confirm, confirmModal } = useConfirm();
  const isInProgress = activeStep > STEP_INPUT && activeStep < STEP_DONE;
  useBlocker({
    shouldBlockFn: async () => {
      if (!isInProgress) return false;
      const leave = await confirm({
        title: t("import.leaveTitle"),
        message: t("import.leaveMessage"),
        confirmLabel: t("import.leaveConfirm"),
        cancelLabel: t("import.stay"),
        isDestructive: true,
      });
      return !leave;
    },
    enableBeforeUnload: () => isInProgress,
  });
  // Store games waiting to be matched. Filled by the Platform Sync buttons.
  const [pendingEntries, setPendingEntries] = React.useState<StoreUnmatchedEntry[]>([]);
  // What reading each store ended with, in the order the stores were first read.
  const [summaries, setSummaries] = React.useState<StoreSyncSummary[]>([]);
  // Match-step result per store entry; an entry without one is skipped from the import. Kept when the user goes back
  // to the first step, so reading one more store does not undo the matching.
  const [resolutions, setResolutions] = React.useState<Resolutions>({});
  const [duplicateGroups, setDuplicateGroups] = React.useState<Array<DuplicateGroup<ImportedGame>>>([]);
  const [importedCounts, setImportedCounts] = React.useState({ added: 0, alreadyAdded: 0 });

  const { mutateAsync: linkGames, isPending: isLinking } = useStoreLink();
  const { mutateAsync: submitNotAGame, isPending: isSubmittingNotAGame } = useStoreNotAGame();
  const isImporting = isLinking || isSubmittingNotAGame;

  // Games already on the user's list can still be matched to a store id; they only get the store added to "owned on".
  const { data: listedIds } = useGetListedGameIds();
  const listedGameIds = React.useMemo(() => new Set(listedIds), [listedIds]);
  const isListed = React.useCallback((game: ImportedGame) => listedGameIds.has(game.id), [listedGameIds]);

  // ── Data derived from resolutions ───────────────────────────────────────
  const picks: Array<EntryPick<ImportedGame>> = React.useMemo(
    () =>
      pendingEntries.flatMap(entry => {
        const resolution = resolutions[entryKey(entry)];
        return resolution?.kind === "game" ? [{ entry, game: resolution.game }] : [];
      }),
    [pendingEntries, resolutions],
  );
  const importCount = React.useMemo(() => countPickedGames(picks), [picks]);

  // A new step is a new page: start it from the top, as the Next/Back buttons sit at the bottom.
  React.useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [activeStep]);

  // ── First step ──────────────────────────────────────────────────────────
  const handleSynced = (summary: StoreSyncSummary, unmatched: StoreUnmatchedEntry[]) => {
    setSummaries(prev =>
      prev.some(other => other.platform === summary.platform)
        ? prev.map(other => (other.platform === summary.platform ? summary : other))
        : [...prev, summary],
    );
    setPendingEntries(prev => mergeStoreEntries(prev, unmatched));
  };

  const handleRemoveEntry = (entry: StoreEntry) => {
    setPendingEntries(prev => prev.filter(other => entryKey(other) !== entryKey(entry)));
  };

  // ── Resolution handlers ─────────────────────────────────────────────────
  const handlePick = React.useCallback((key: string, game: ImportedGame) => {
    setResolutions(prev => ({ ...prev, [key]: { kind: "game", game } }));
  }, []);

  const handleClear = React.useCallback((key: string) => {
    setResolutions(prev => {
      const { [key]: _removed, ...rest } = prev;
      return rest;
    });
  }, []);

  const handleToggleNotAGame = React.useCallback((key: string) => {
    setResolutions(prev => {
      if (prev[key]?.kind === "not-a-game") {
        const { [key]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [key]: { kind: "not-a-game" } };
    });
  }, []);

  const handleAcceptCertain = () => {
    setResolutions(prev => {
      const next = { ...prev };
      for (const entry of pendingEntries) {
        const game = certainSuggestion(entry);
        if (game) next[entryKey(entry)] ??= { kind: "game", game };
      }
      return next;
    });
  };

  // ── Final import ────────────────────────────────────────────────────────
  // One request applies all picks or none, so after an error it is safe to just try again.
  const handleImport = async () => {
    try {
      if (picks.length > 0) {
        const { added, already_added } = await linkGames(storeLinksForPicks(picks));
        setImportedCounts({ added, alreadyAdded: already_added });
      }
      setActiveStep(STEP_DONE);
    } catch {
      // handled by useAppMutation
    }
  };

  // Entries marked as not a game are proposed to the backend before moving on; a failure only shows a toast.
  const handleMatchContinue = async () => {
    const markedEntries = pendingEntries.filter(entry => resolutions[entryKey(entry)]?.kind === "not-a-game");
    if (markedEntries.length > 0) {
      try {
        await submitNotAGame(markedEntries.map(entry => toMappingRef(entry)));
      } catch {
        // toast shown by useAppMutation
      }
    }
    const groups = findDuplicateGroups(picks);
    setDuplicateGroups(groups);
    if (groups.length > 0) {
      setActiveStep(STEP_MERGE);
    } else {
      await handleImport();
    }
  };

  // Everything the stores returned was recognised, so the import is already finished.
  const isAllRecognised =
    pendingEntries.length === 0 && summaries.some(summary => summary.added + summary.alreadyAdded > 0);

  return (
    <>
      {confirmModal}
      <Stepper active={activeStep} size="sm" className={styles.stepperWrapper}>
        <Stepper.Step label={t("import.stepTitles")} completedIcon={<IconCheck size={16} />} />
        <Stepper.Step label={t("import.stepMatch")} completedIcon={<IconCheck size={16} />} />
        <Stepper.Step label={t("import.stepDuplicates")} completedIcon={<IconCheck size={16} />} />
        <Stepper.Step label={t("import.stepDone")} completedIcon={<IconCheck size={16} />} />
      </Stepper>

      {/* ── Step 0: Titles input ────────────────────────── */}
      {activeStep === STEP_INPUT && (
        <Box className={styles.card}>
          <Stack gap={24}>
            <PlatformSyncButtons onSynced={handleSynced} />

            <StoreSyncSummaryList summaries={summaries} pendingEntries={pendingEntries} />

            <ImportEntryList
              entries={pendingEntries}
              onRemove={handleRemoveEntry}
              onClear={() => setPendingEntries([])}
              emptyMessage={t(isAllRecognised ? "import.entriesAllRecognised" : "import.entriesEmpty")}
            />

            <div className={styles.noticeBox}>
              <IconInfoCircle size={20} style={{ color: "var(--color-link)", flexShrink: 0 }} />
              <Text fz="sm" className={styles.noticeText}>
                {t("import.titlesNotice")}
              </Text>
            </div>

            <Group justify="flex-end">
              {isAllRecognised ? (
                <GameListLinkButton />
              ) : (
                <Button
                  type="button"
                  leftSection={<IconListSearch size={16} />}
                  disabled={pendingEntries.length === 0}
                  onClick={() => setActiveStep(STEP_MATCH)}
                >
                  {t("import.matchButton")}
                </Button>
              )}
            </Group>
          </Stack>
        </Box>
      )}

      {/* ── Step 1: Match titles to catalogue games ─────── */}
      {activeStep === STEP_MATCH && (
        <TitleMatchStep
          entries={pendingEntries}
          resolutions={resolutions}
          isListed={isListed}
          importCount={importCount}
          isImporting={isImporting}
          onPick={handlePick}
          onAcceptCertain={handleAcceptCertain}
          onClear={handleClear}
          onToggleNotAGame={handleToggleNotAGame}
          onBack={() => setActiveStep(STEP_INPUT)}
          onContinue={() => handleMatchContinue()}
        />
      )}

      {/* ── Step 2: Duplicate merge ─────────────────────── */}
      {activeStep === STEP_MERGE && (
        <TitleMergeStep
          groups={duplicateGroups}
          importCount={importCount}
          isImporting={isImporting}
          onBack={() => setActiveStep(STEP_MATCH)}
          onConfirm={() => handleImport()}
        />
      )}

      {/* ── Step 3: Success ─────────────────────────────── */}
      {activeStep === STEP_DONE && (
        <SuccessStep importedCount={importedCounts.added} alreadyAddedCount={importedCounts.alreadyAdded} />
      )}
    </>
  );
};
