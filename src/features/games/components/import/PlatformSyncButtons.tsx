import { Group, Progress, Stack, Text } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import chromeLogo from "@/assets/browsers/chrome.svg";
import firefoxLogo from "@/assets/browsers/firefox.svg";
import { StoreEntry, StoreUnmatchedEntry } from "@/client";
import { Button } from "@/components/ui/Button";

import {
  CHROME_EXTENSION_URL,
  FIREFOX_EXTENSION_URL,
  PLATFORM_LABELS,
  SYNC_PLATFORMS,
  type LibraryEntry,
  type SyncPlatform,
  type SyncProgress,
  type SyncProgressStage,
} from "../../extension/contract";
import {
  detectExtension,
  type ExtensionStatus,
  requestPlatformSync,
  SYNC_TIMEOUT_ERROR,
} from "../../extension/extensionClient";
import { useStoreImport } from "../../hooks/gameQueries";
import { chunkStoreEntries } from "../../utils/titleImport";
import { PLATFORM_ENUMS, PlatformLogo } from "./platformDisplay";
import { StoreSyncSummary } from "./types";

interface ExtensionStoreButtonProps {
  logo: string;
  storeName: string;
  url: string;
}

/** Store badge: "Get it on" over the store name, opening the extension listing in a new tab. */
const ExtensionStoreButton = ({ logo, storeName, url }: ExtensionStoreButtonProps) => {
  const { t } = useTranslation("games");
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
      leftSection={<img src={logo} alt="" width={28} height={28} />}
      style={{ height: "auto", paddingBlock: 8 }}
    >
      <Stack gap={0} align="flex-start">
        <Text fz={12} lh={1.2} fw={400}>
          {t("import.platformSync.getItOn")}
        </Text>
        <Text fz="md" lh={1.2} fw={500}>
          {storeName}
        </Text>
      </Stack>
    </Button>
  );
};

interface PlatformSyncButtonsProps {
  /**
   * Called when a store has been read, successfully or not, with what was saved and with the entries the backend
   * could not match by store id; the caller sends them through title matching.
   */
  onSynced: (summary: StoreSyncSummary, unmatched: StoreUnmatchedEntry[]) => void;
}

/** What the running sync is busy with: a stage of the extension, or saving what it has read. */
interface CurrentProgress extends Pick<SyncProgress, "done" | "total"> {
  stage: SyncProgressStage | "adding";
}

/** One button per platform that imports the store library through the GameList browser extension. */
export const PlatformSyncButtons = ({ onSynced }: PlatformSyncButtonsProps) => {
  const { t } = useTranslation("games");
  const [extension, setExtension] = React.useState<ExtensionStatus | null>(null);
  const { mutateAsync: storeImport } = useStoreImport();
  const [syncing, setSyncing] = React.useState<SyncPlatform | null>(null);
  const [progress, setProgress] = React.useState<CurrentProgress | null>(null);

  React.useEffect(() => {
    let active = true;
    void detectExtension().then(result => {
      if (active) {
        setExtension(result);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  /** Saves the library in chunks. A failed chunk ends it; what the earlier ones saved is still reported. */
  const saveLibrary = async (platform: SyncPlatform, library: LibraryEntry[]) => {
    const entries: StoreEntry[] = library.map(entry => ({
      platform: PLATFORM_ENUMS[platform],
      store_id: entry.storeId,
      title: entry.title,
      wishlisted: entry.wishlisted,
    }));
    // Sets of games, as several store items (editions, for example) can be one game.
    const added = new Set<number>();
    const alreadyAdded = new Set<number>();
    const unmatched: StoreUnmatchedEntry[] = [];
    let skipped = 0;
    let done = 0;
    let hasFailed = false;
    try {
      for (const chunk of chunkStoreEntries(entries)) {
        setProgress({ stage: "adding", done, total: entries.length });
        // Chunks are sent sequentially on purpose to avoid flooding the backend.
        const response = await storeImport(chunk); // NOSONAR
        for (const { game } of response.imported) added.add(game.id);
        for (const { game } of response.already_added) {
          // A game added by an earlier chunk comes back as already added.
          if (!added.has(game.id)) alreadyAdded.add(game.id);
        }
        unmatched.push(...response.unmatched);
        skipped += response.skipped.length;
        done += chunk.length;
      }
    } catch {
      // The reason is in the toast from useAppMutation.
      hasFailed = true;
    }
    const summary: StoreSyncSummary = {
      platform,
      status: hasFailed ? "error" : "ok",
      added: added.size,
      alreadyAdded: alreadyAdded.size,
      skipped,
      total: entries.length,
      error: hasFailed ? t("import.platformSync.errorSaving", { done, total: entries.length }) : undefined,
    };
    onSynced(summary, unmatched);
  };

  const describeError = (error: string | undefined) => {
    if (error === SYNC_TIMEOUT_ERROR) return t("import.platformSync.errorTimeout");
    return error ?? t("import.platformSync.errorUnknown");
  };

  const handleSync = async (platform: SyncPlatform) => {
    setSyncing(platform);
    setProgress(null);
    const result = await requestPlatformSync(platform, undefined, undefined, setProgress);
    if (result.status === "ok") {
      await saveLibrary(platform, result.entries);
    } else {
      const error = result.status === "error" ? describeError(result.error) : undefined;
      onSynced({ platform, status: result.status, added: 0, alreadyAdded: 0, skipped: 0, total: 0, error }, []);
    }
    setSyncing(null);
    setProgress(null);
  };

  const needsExtension = extension === "missing" || extension === "outdated";
  const hasTotal = progress?.total !== undefined && progress.total > 0 && progress.done !== undefined;

  return (
    <Stack gap={8}>
      {needsExtension && (
        <Stack gap={8} mb={16}>
          <Text fw={600}>
            {t(extension === "outdated" ? "import.platformSync.updateStep" : "import.platformSync.installStep")}
          </Text>
          <Text fz="sm" c="var(--color-text-700)">
            {t("import.platformSync.installHint")}
          </Text>
          <Group gap={8}>
            <ExtensionStoreButton
              logo={chromeLogo}
              storeName={t("import.platformSync.chromeStore")}
              url={CHROME_EXTENSION_URL}
            />
            <ExtensionStoreButton
              logo={firefoxLogo}
              storeName={t("import.platformSync.firefoxStore")}
              url={FIREFOX_EXTENSION_URL}
            />
          </Group>
        </Stack>
      )}
      <Text fw={600}>{t(needsExtension ? "import.platformSync.chooseStep" : "import.platformSync.label")}</Text>
      <Group gap={8}>
        {SYNC_PLATFORMS.map(platform => (
          <Button
            key={platform}
            type="button"
            variant="outline"
            size="sm"
            disabled={extension !== "ready" || (syncing !== null && syncing !== platform)}
            isLoading={syncing === platform}
            leftSection={<PlatformLogo platform={platform} />}
            onClick={() => handleSync(platform)}
          >
            {PLATFORM_LABELS[platform]}
          </Button>
        ))}
      </Group>
      {syncing !== null && (
        <Stack gap={4} component="output" aria-live="polite">
          <Text fz="sm">
            {PLATFORM_LABELS[syncing]}: {t(`import.platformSync.stage.${progress?.stage ?? "starting"}`)}
            {progress?.done !== undefined && (hasTotal ? ` ${progress.done}/${progress.total}` : ` ${progress.done}`)}
          </Text>
          {/* A full, animated bar when the extension cannot say how many items there will be. */}
          <Progress
            value={hasTotal ? Math.min(100, (progress.done! / progress.total!) * 100) : 100}
            animated={!hasTotal}
            size="sm"
            aria-label={t("import.platformSync.progressLabel", { platform: PLATFORM_LABELS[syncing] })}
          />
        </Stack>
      )}
    </Stack>
  );
};
