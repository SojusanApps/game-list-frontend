import { Group, Spoiler, Text, Textarea, UnstyledButton } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/Button";
import { cn } from "@/utils/cn";

import styles from "./RankingNote.module.css";

/** The limit of the API. */
const MAX_NOTE_LENGTH = 500;
/** Three lines of the note. */
const COLLAPSED_HEIGHT = 69;

interface NoteEditorProps {
  gameTitle: string;
  note: string;
  /** Rejects when the note could not be saved. */
  onSave: (note: string) => Promise<unknown>;
  onClose: () => void;
}

/** Saves when the user leaves the field, so a note cannot be lost by scrolling or clicking away. Esc drops changes. */
function NoteEditor({ gameTitle, note, onSave, onClose }: Readonly<NoteEditorProps>): React.JSX.Element {
  const { t } = useTranslation("collections");
  const [text, setText] = React.useState(note);
  const [isSaving, setIsSaving] = React.useState(false);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  // What to save if the editor disappears while in use: the list only renders rows near the screen.
  const unsavedRef = React.useRef<(() => void) | null>(null);

  const change = (value: string) => {
    setText(value);
    unsavedRef.current =
      value.trim() === note
        ? null
        : () => {
            // The error message is shown by the mutation.
            onSave(value.trim()).catch(() => null);
          };
  };

  React.useEffect(() => {
    const input = inputRef.current;
    input?.focus({ preventScroll: true });
    input?.setSelectionRange(input.value.length, input.value.length);
    return () => unsavedRef.current?.();
  }, []);

  const save = async () => {
    if (isSaving) return;
    if (!unsavedRef.current) {
      onClose();
      return;
    }
    const saveOnUnmount = unsavedRef.current;
    unsavedRef.current = null;
    setIsSaving(true);
    try {
      await onSave(text.trim());
      onClose();
    } catch {
      // Stays open with the text, so the user can try again.
      unsavedRef.current = saveOnUnmount;
      setIsSaving(false);
    }
  };

  const cancel = () => {
    unsavedRef.current = null;
    onClose();
  };

  const handleBlur = (event: React.FocusEvent<HTMLDivElement>) => {
    const isStillInside = event.currentTarget.contains(event.relatedTarget);
    // Going to another window keeps the field as the active element; coming back continues the note.
    const isOtherWindow = document.activeElement === inputRef.current;
    if (!isStillInside && !isOtherWindow) void save();
  };

  return (
    <div className={styles.editor} onBlur={handleBlur}>
      <Textarea
        ref={inputRef}
        aria-label={t("rankingNote.label", { title: gameTitle })}
        placeholder={t("rankingNote.placeholder")}
        autosize
        minRows={2}
        maxRows={12}
        maxLength={MAX_NOTE_LENGTH}
        value={text}
        readOnly={isSaving}
        onChange={event => change(event.currentTarget.value)}
        onKeyDown={event => {
          if (event.key === "Escape") {
            cancel();
          } else if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            void save();
          }
        }}
      />
      <Group justify="space-between" gap={8} mt={8}>
        <Text fz="xs" c="var(--color-text-500)">
          {t("rankingNote.hint")} · {text.length}/{MAX_NOTE_LENGTH}
        </Text>
        <Group gap={8}>
          <Button type="button" variant="outline" size="sm" onClick={cancel} disabled={isSaving}>
            {t("rankingNote.cancel")}
          </Button>
          <Button type="button" size="sm" onClick={() => void save()} isLoading={isSaving}>
            {t("rankingNote.save")}
          </Button>
        </Group>
      </Group>
    </div>
  );
}

interface RankingNoteProps extends NoteEditorProps {
  canEdit: boolean;
  isEditing: boolean;
  onEdit: () => void;
  /** Buttons under the note, e.g. for reporting it. */
  actions?: React.ReactNode;
}

/** The note on a game in a ranking: readable by everyone, edited in place by whoever may change the ranking. */
export function RankingNote({
  canEdit,
  isEditing,
  onEdit,
  actions,
  ...editorProps
}: Readonly<RankingNoteProps>): React.JSX.Element | null {
  const { t } = useTranslation("collections");
  const { gameTitle, note } = editorProps;

  if (isEditing) {
    return <NoteEditor {...editorProps} />;
  }
  if (!note) {
    return canEdit ? (
      <UnstyledButton className={styles.add} onClick={onEdit} aria-label={t("rankingNote.addTo", { title: gameTitle })}>
        <IconPlus size={14} aria-hidden /> {t("rankingRow.addNote")}
      </UnstyledButton>
    ) : null;
  }
  return (
    <div>
      <Spoiler
        maxHeight={COLLAPSED_HEIGHT}
        showLabel={t("rankingNote.showAll")}
        hideLabel={t("rankingNote.collapse")}
        transitionDuration={0}
        classNames={{ control: styles.toggle }}
      >
        {canEdit ? (
          <UnstyledButton
            className={cn(styles.note, styles.editable)}
            onClick={onEdit}
            title={t("rankingRow.editNote")}
          >
            {note}
          </UnstyledButton>
        ) : (
          <p className={styles.note}>{note}</p>
        )}
      </Spoiler>
      {actions}
    </div>
  );
}
