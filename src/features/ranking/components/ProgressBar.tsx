import { useTranslation } from "react-i18next";

import type { RankingProgress } from "../types";

import styles from "./ProgressBar.module.css";

interface ProgressBarProps {
  progress: RankingProgress;
}

/** One segment per round, filled as its duels are done, with the number of duels left. */
export function ProgressBar({ progress }: Readonly<ProgressBarProps>) {
  const { t } = useTranslation("ranking");
  const { currentRound, totalRounds, plannedRounds, roundCompletion, duelsLeft } = progress;

  const getFill = (round: number): number => {
    if (round === currentRound) return roundCompletion;
    return round < currentRound ? 1 : 0;
  };

  return (
    <div>
      <div className={styles.segments} aria-hidden>
        {Array.from({ length: totalRounds }, (_, index) => (
          <span key={index} className={styles.segment}>
            <span className={styles.fill} style={{ width: `${Math.round(getFill(index + 1) * 100)}%` }} />
          </span>
        ))}
      </div>
      <div className={styles.labels}>
        <span>
          {currentRound > plannedRounds
            ? t("progress.bonusRound", { round: currentRound - plannedRounds })
            : t("progress.round", { current: currentRound, total: totalRounds })}
        </span>
        <span aria-live="polite">{t("progress.duelsLeft", { count: duelsLeft })}</span>
      </div>
    </div>
  );
}
