import * as React from "react";

import type { DuelChoice } from "../types";

/** How long the chosen game stays highlighted before the next pair shows up. */
const FEEDBACK_MS = 180;

interface DuelControlsOptions {
  /** Whether the keyboard shortcuts work right now. */
  hasShortcuts: boolean;
  onChoice: (choice: DuelChoice) => void;
  onSkip: () => void;
  onUndo: () => void;
}

/** The actions of a duel, with their keyboard shortcuts and a moment to see which game was chosen. */
export function useDuelControls({ hasShortcuts, onChoice, onSkip, onUndo }: DuelControlsOptions) {
  const [picked, setPicked] = React.useState<DuelChoice | null>(null);
  const pendingRef = React.useRef<{ timer: ReturnType<typeof setTimeout>; submit: () => void } | null>(null);

  /** Records a choice that is still highlighted, so leaving the duel at that moment does not lose it. */
  const flush = () => {
    const pending = pendingRef.current;
    if (pending) {
      clearTimeout(pending.timer);
      pendingRef.current = null;
      setPicked(null);
      pending.submit();
    }
  };

  const choose = (choice: DuelChoice) => {
    if (pendingRef.current) return;
    setPicked(choice);
    pendingRef.current = { timer: setTimeout(flush, FEEDBACK_MS), submit: () => onChoice(choice) };
  };

  const skip = () => {
    if (!pendingRef.current) onSkip();
  };

  const undo = () => {
    if (pendingRef.current) {
      clearTimeout(pendingRef.current.timer);
      pendingRef.current = null;
      setPicked(null);
    } else {
      onUndo();
    }
  };

  const handleKey = React.useEffectEvent((event: KeyboardEvent) => {
    // A held key must not decide one duel after another, and Ctrl+S and the like belong to the browser.
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;

    const actions: Record<string, () => void> = {
      ArrowLeft: () => choose("A"),
      "1": () => choose("A"),
      ArrowRight: () => choose("B"),
      "2": () => choose("B"),
      ArrowDown: () => choose("tie"),
      "3": () => choose("tie"),
      s: skip,
      z: undo,
    };
    const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  });

  React.useEffect(() => {
    if (!hasShortcuts) return;
    globalThis.addEventListener("keydown", handleKey);
    return () => globalThis.removeEventListener("keydown", handleKey);
  }, [hasShortcuts]);

  return { picked, choose, skip, undo, flush };
}
