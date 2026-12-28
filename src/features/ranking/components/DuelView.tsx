import { Kbd } from "@mantine/core";
import { useTranslation } from "react-i18next";

import type { CollectionItem } from "@/client";
import { Button } from "@/components/ui/Button";
import { useMyGameListEntries } from "@/features/games/hooks/useMyGameListEntries";
import { cn } from "@/utils/cn";

import type { DuelChoice, RankedItem } from "../types";
import { DuelGameCard } from "./DuelGameCard";

import styles from "./DuelView.module.css";

interface DuelViewProps {
  duel: { itemA: RankedItem; itemB: RankedItem };
  collectionItems: CollectionItem[];
  picked: DuelChoice | null;
  onChoose: (choice: DuelChoice) => void;
}

/** Two games side by side; clicking one says it ranks higher. */
export function DuelView({ duel, collectionItems, picked, onChoose }: Readonly<DuelViewProps>) {
  const { t } = useTranslation("ranking");
  const myEntries = useMyGameListEntries(collectionItems.map(item => item.game.id));

  const renderCard = (item: RankedItem, choice: DuelChoice, shortcut: string) => (
    <DuelGameCard
      item={item}
      year={collectionItems.find(({ id }) => id === item.itemId)?.game.release_date?.slice(0, 4)}
      entry={myEntries.get(item.gameId)}
      shortcut={shortcut}
      isPicked={picked === choice}
      onClick={() => onChoose(choice)}
    />
  );

  return (
    <div>
      <h3 className={styles.question}>{t("duel.question")}</h3>
      <div className={styles.duel}>
        {renderCard(duel.itemA, "A", "←")}
        <Button
          variant="outline"
          className={cn(styles.tie, picked === "tie" && styles.picked)}
          onClick={() => onChoose("tie")}
        >
          {t("duel.tie")}
          <Kbd size="xs" ml={6} className={styles.shortcut} aria-hidden>
            ↓
          </Kbd>
        </Button>
        {renderCard(duel.itemB, "B", "→")}
      </div>
    </div>
  );
}
