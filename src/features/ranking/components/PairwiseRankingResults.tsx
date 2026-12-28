import { VisuallyHidden } from "@mantine/core";
import { IconArrowDown, IconArrowUp } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

import type { CollectionItem } from "@/client";
import { SafeImage } from "@/components/ui/SafeImage";
import { TruncatedText } from "@/components/ui/TruncatedText";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { cn } from "@/utils/cn";

import type { RankedItem, RankingProgress } from "../types";

import styles from "./PairwiseRankingResults.module.css";

/** How many places a game goes up (positive) or down (negative) when the new order is applied. */
function RankChange({ places }: Readonly<{ places: number }>) {
  const { t } = useTranslation("ranking");
  if (places === 0) {
    return <span className={styles.change}>{t("results.unchanged")}</span>;
  }
  const isUp = places > 0;
  const Icon = isUp ? IconArrowUp : IconArrowDown;
  const count = Math.abs(places);
  const label = isUp ? t("results.placesUp", { count }) : t("results.placesDown", { count });
  return (
    <span className={cn(styles.change, isUp ? styles.up : styles.down)} title={label}>
      <Icon size={16} stroke={2} aria-hidden />
      <span aria-hidden>{count}</span>
      <VisuallyHidden>{label}</VisuallyHidden>
    </span>
  );
}

interface PairwiseRankingResultsProps {
  items: RankedItem[];
  /** The games in the order the collection has now. */
  collectionItems: CollectionItem[];
  progress: RankingProgress;
}

export function PairwiseRankingResults({ items, collectionItems, progress }: Readonly<PairwiseRankingResultsProps>) {
  const { t } = useTranslation("ranking");
  const currentIndexes = new Map(collectionItems.map((item, index) => [item.id, index]));
  const { duelsCompleted, duelsLeft } = progress;

  const describeRecord = ({ wins, losses, draws }: RankedItem): string => {
    const parts = [
      wins > 0 && t("results.wins", { count: wins }),
      draws > 0 && t("results.draws", { count: draws }),
      losses > 0 && t("results.losses", { count: losses }),
    ].filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : t("results.noDuels");
  };

  return (
    <div>
      <p className={styles.summary}>
        {t("results.played", { count: duelsCompleted })}{" "}
        {duelsLeft > 0 ? t("results.preliminary", { count: duelsLeft }) : t("results.complete")}
      </p>
      <ol className={styles.list}>
        {items.map((item, index) => (
          <li key={item.itemId} className={styles.row}>
            <span className={styles.rank}>{index + 1}</span>
            <span className={styles.cover}>
              <SafeImage
                src={getIGDBImageURL(item.coverImageId ?? "", IGDBImageSize.COVER_SMALL_90_128)}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </span>
            <TruncatedText span lineClamp={1} className={styles.title}>
              {item.title}
            </TruncatedText>
            <span className={styles.record}>{describeRecord(item)}</span>
            <RankChange places={(currentIndexes.get(item.itemId) ?? index) - index} />
          </li>
        ))}
      </ol>
    </div>
  );
}
