import { Kbd, UnstyledButton } from "@mantine/core";

import type { GameList } from "@/client";
import { SafeImage } from "@/components/ui/SafeImage";
import { TruncatedText } from "@/components/ui/TruncatedText";
import { ScoreBadge } from "@/features/games/components/ScoreBadge";
import { StatusChip } from "@/features/games/components/StatusChip";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { cn } from "@/utils/cn";
import { hasScore } from "@/utils/ratingUtils";

import type { RankedItem } from "../types";

import styles from "./DuelView.module.css";

interface DuelGameCardProps {
  item: RankedItem;
  year?: string;
  /** The viewer's own list entry, a reminder of what they thought of the game. */
  entry?: GameList | null;
  shortcut: string;
  isPicked: boolean;
  onClick: () => void;
}

export function DuelGameCard({ item, year, entry, shortcut, isPicked, onClick }: Readonly<DuelGameCardProps>) {
  return (
    <UnstyledButton onClick={onClick} className={cn(styles.card, isPicked && styles.picked)}>
      <span className={styles.cover}>
        <SafeImage
          src={getIGDBImageURL(item.coverImageId ?? "", IGDBImageSize.COVER_BIG_264_374)}
          alt=""
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
      </span>
      <TruncatedText span lineClamp={2} className={styles.title}>
        {item.title}
      </TruncatedText>
      <span className={styles.year}>{year}</span>
      <span className={styles.entry}>
        {entry && <StatusChip status={entry.status_code} />}
        {entry && hasScore(entry.score) && <ScoreBadge score={entry.score} />}
      </span>
      <Kbd size="xs" className={styles.shortcut} aria-hidden>
        {shortcut}
      </Kbd>
    </UnstyledButton>
  );
}
