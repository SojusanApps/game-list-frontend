import { Loader, UnstyledButton } from "@mantine/core";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/utils/cn";

import type { AddGameState } from "../hooks/useAddGamesToCollection";

import styles from "./AddToCollectionCardButton.module.css";

interface AddToCollectionCardButtonProps {
  title: string;
  state: AddGameState;
  onAdd: () => void;
}

/**
 * Top-right corner of a game card (`ItemOverlay`'s `actionSlot`) in the window for adding games to a collection. It has
 * a label, because a bare "+" in that corner means "add to my game list" on every other card.
 */
export function AddToCollectionCardButton({
  title,
  state,
  onAdd,
}: Readonly<AddToCollectionCardButtonProps>): React.JSX.Element {
  const { t } = useTranslation("collections");
  const isAdded = state === "added";

  const renderLabel = () => {
    if (state === "adding") {
      return <Loader size={14} color="currentColor" />;
    }
    return (
      <>
        {isAdded ? <IconCheck size={16} aria-hidden /> : <IconPlus size={16} aria-hidden />}
        {isAdded ? t("addGame.addedButton") : t("addGame.addButton")}
      </>
    );
  };

  return (
    <UnstyledButton
      type="button"
      className={cn(styles.button, isAdded && styles.added)}
      // Not `disabled`, which would throw the keyboard focus out of the results after every added game.
      aria-disabled={state !== "idle"}
      aria-busy={state === "adding"}
      aria-label={isAdded ? t("addGame.addedNamed", { title }) : t("addGame.addNamed", { title })}
      onClick={() => state === "idle" && onAdd()}
    >
      {renderLabel()}
    </UnstyledButton>
  );
}
