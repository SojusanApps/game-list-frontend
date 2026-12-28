import { Anchor } from "@mantine/core";
import { useTranslation } from "react-i18next";

import { StoreEntry } from "@/client";

import { PLATFORM_LABELS, PLATFORM_LOGIN_URLS } from "../../extension/contract";
import { PLATFORM_ENUMS, PlatformLogo } from "./platformDisplay";
import { StoreSyncSummary } from "./types";

import styles from "./StoreSyncSummaryList.module.css";

interface StoreSyncSummaryListProps {
  summaries: readonly StoreSyncSummary[];
  /** Entries still waiting to be matched, of all stores. */
  pendingEntries: readonly StoreEntry[];
}

/** What reading each store ended with. It stays on the page, unlike a notification. */
export const StoreSyncSummaryList = ({ summaries, pendingEntries }: StoreSyncSummaryListProps) => {
  const { t } = useTranslation("games");

  const renderOutcome = (summary: StoreSyncSummary) => {
    const platform = PLATFORM_LABELS[summary.platform];
    if (summary.status === "not_logged_in") {
      return (
        <span className={styles.counts}>
          <span>
            {t("import.platformSync.notLoggedIn", { platform })}{" "}
            <Anchor href={PLATFORM_LOGIN_URLS[summary.platform]} target="_blank" rel="noreferrer" fz="sm">
              {t("import.platformSync.loginLink")}
            </Anchor>
          </span>
        </span>
      );
    }
    if (summary.status === "ok" && summary.total === 0) {
      return <span className={styles.counts}>{t("import.summary.emptyLibrary")}</span>;
    }
    const toMatch = pendingEntries.filter(entry => entry.platform === PLATFORM_ENUMS[summary.platform]).length;
    const hasCounts = summary.status === "ok" || summary.added + summary.alreadyAdded + summary.skipped + toMatch > 0;
    return (
      <>
        {hasCounts && (
          <span className={styles.counts}>
            <span className={summary.added > 0 ? styles.added : undefined}>
              {t("import.summary.added", { count: summary.added })}
            </span>
            <span>{t("import.summary.alreadyAdded", { count: summary.alreadyAdded })}</span>
            {summary.skipped > 0 && <span>{t("import.summary.skipped", { count: summary.skipped })}</span>}
            <span>{t("import.summary.toMatch", { count: toMatch })}</span>
          </span>
        )}
        {summary.status === "error" && <span className={styles.error}>{summary.error}</span>}
      </>
    );
  };

  return (
    <output className={styles.root}>
      {summaries.length > 0 && (
        <ul className={styles.list} aria-label={t("import.summary.label")}>
          {summaries.map(summary => (
            <li key={summary.platform} className={styles.item}>
              <span className={styles.store}>
                <PlatformLogo platform={summary.platform} />
                {PLATFORM_LABELS[summary.platform]}
              </span>
              {renderOutcome(summary)}
            </li>
          ))}
        </ul>
      )}
    </output>
  );
};
