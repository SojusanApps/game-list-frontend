import { Select, Group, SimpleGrid, Stack, Text, Textarea, NumberInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { schemaResolver } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import { IconArrowRight } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import React from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { type GameList, GameListStatusEnum } from "@/client";
import { AppModal } from "@/components/ui/AppModal";
import { Button } from "@/components/ui/Button";
import { DraftNotice } from "@/components/ui/DraftNotice";
import AsyncMultiSelectAutocomplete from "@/components/ui/Form/AsyncMultiSelectAutocomplete";
import { useCurrentUserId } from "@/features/auth";
import { useConfirm } from "@/hooks/useConfirm";
import { useModalDraft } from "@/hooks/useModalDraft";
import i18n from "@/lib/i18n";
import { idSchema } from "@/lib/validation";
import { formatDate, formatDisplayDateTime } from "@/utils/dateUtils";
import { playtimeHoursToMinutes, playtimeMinutesToHours } from "@/utils/playtimeUtils";

import {
  useCreateGameList,
  useDeleteGameList,
  useGetGameListByFilters,
  useGetGameMediasInfiniteQuery,
  usePartialUpdateGameList,
} from "../hooks/gameQueries";
import code_to_value_mapping from "../utils/GameListStatuses";
import { StatusIcon } from "../utils/StatusIcon";
import { ScorePicker } from "./ScorePicker";

const validationSchema = z
  .object({
    status: z.enum(GameListStatusEnum),
    score: z.coerce
      .number()
      .min(1, { message: i18n.t("validation:scoreMin") })
      .max(10, { message: i18n.t("validation:scoreMax") })
      .nullish(),
    owned_on: z.array(z.string()).optional(),
    description: z.string().max(200, i18n.t("validation:noteMax")).nullish(),
    started_at: z.string().nullish(),
    completed_at: z.string().nullish(),
    // Entered in hours (users think in hours); converted to minutes for the backend on submit.
    playtime: z.coerce.number().min(0, i18n.t("validation:playtimeMin")).nullish(),
  })
  .refine(data => !data.started_at || !data.completed_at || data.completed_at >= data.started_at, {
    message: i18n.t("validation:completedBeforeStarted"),
    path: ["completed_at"],
  });

type ValidationSchema = z.infer<typeof validationSchema>;

interface GameListModalProps {
  gameId: string | number;
  gameTitle?: string;
  /** The entry as the caller has it, shown until the current one is loaded. */
  entry?: GameList;
  /** Off on the game's own page. */
  withGamePageLink?: boolean;
  opened: boolean;
  onClose: () => void;
}

export function GameListModal({
  gameId,
  gameTitle,
  entry,
  withGamePageLink = true,
  opened,
  onClose,
}: Readonly<GameListModalProps>) {
  const { t } = useTranslation("games");
  const { confirm, confirmModal } = useConfirm();
  const currentUserId = useCurrentUserId();
  const parsedGameIdResult = idSchema.safeParse(gameId);
  const parsedGameId = parsedGameIdResult.success ? parsedGameIdResult.data : undefined;

  const { data: loadedEntry } = useGetGameListByFilters(
    parsedGameId && currentUserId ? { game: String(parsedGameId), user: String(currentUserId) } : undefined,
    { enabled: !!parsedGameId && !!currentUserId && opened },
  );

  const gameListDetails = loadedEntry === undefined ? entry : loadedEntry;

  // Saving and removing close the modal straight away: update and delete are optimistic, and the
  // hooks report failures and clear the draft once the server confirms (ADR 0008).
  const { mutate: deleteGameListItem } = useDeleteGameList();
  const { mutate: createGameListItem } = useCreateGameList();
  const { mutate: partialUpdateGameListItem } = usePartialUpdateGameList();

  const isEditing = !!gameListDetails?.id;
  const resolvedGameTitle = gameTitle ?? gameListDetails?.title;

  const baseline: ValidationSchema = gameListDetails?.id
    ? {
        status: gameListDetails.status_code as GameListStatusEnum,
        score: gameListDetails.score ?? null,
        owned_on: gameListDetails.owned_on.map(media => media.id.toString()),
        description: gameListDetails.description ?? "",
        started_at: gameListDetails.started_at?.slice(0, 10) ?? null,
        completed_at: gameListDetails.completed_at?.slice(0, 10) ?? null,
        playtime: playtimeMinutesToHours(gameListDetails.playtime),
      }
    : {
        status: GameListStatusEnum.PTP,
        score: null,
        owned_on: [],
        description: "",
        started_at: null,
        completed_at: null,
        playtime: null,
      };

  const draftKey = `game-list:${gameId}`;
  const { form, hasDraft, discardDraft } = useModalDraft<ValidationSchema>({
    draftKey,
    opened,
    baseline,
    formOptions: { validate: schemaResolver(validationSchema) },
  });

  // Autopopulate dates when status changes
  React.useEffect(() => {
    if (form.isDirty("status")) {
      const today = formatDate(new Date(), "YYYY-MM-DD");
      if (form.values.status === GameListStatusEnum.P && !form.values.started_at) {
        form.setFieldValue("started_at", today);
      } else if (form.values.status === GameListStatusEnum.C && !form.values.completed_at) {
        form.setFieldValue("completed_at", today);
      }
    }
    // Deliberately triggered only by status changes, not by started_at/completed_at themselves —
    // this is a one-time autofill, not a continuous sync, and including the date fields here would
    // re-fire on every manual edit to them and overwrite the user's own clearing of the field.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [form.values.status]);

  const onSubmitHandler = (data: ValidationSchema) => {
    if (!parsedGameId || !currentUserId) {
      notifications.show({ title: t("modal.errorTitle"), message: t("modal.invalidContext"), color: "red" });
      return;
    }

    const payload = {
      status: data.status,
      score: data.score,
      owned_on: data.owned_on?.map(Number) ?? [],
      description: data.description || undefined,
      started_at: data.started_at || null,
      completed_at: data.completed_at || null,
      playtime: playtimeHoursToMinutes(data.playtime),
    };

    if (gameListDetails?.id) {
      partialUpdateGameListItem({ id: gameListDetails.id, body: payload, title: resolvedGameTitle, draftKey });
    } else {
      createGameListItem({ body: { ...payload, game: parsedGameId }, title: resolvedGameTitle, draftKey });
    }
    onClose();
  };

  const handleRemove = async () => {
    if (gameListDetails?.id && parsedGameId) {
      const confirmed = await confirm({
        title: t("modal.removeConfirmTitle"),
        message: t("modal.removeConfirmMessage", { title: resolvedGameTitle ?? "" }),
        confirmLabel: t("modal.removeButton"),
        isDestructive: true,
      });
      if (!confirmed) {
        return;
      }
      deleteGameListItem({ id: gameListDetails.id, title: resolvedGameTitle, draftKey });
      notifications.show({
        message: t("modal.removedToast", { title: resolvedGameTitle ?? "" }),
        autoClose: 4000,
      });
      onClose();
    }
  };

  return (
    <>
      <AppModal
        fullScreenOnMobile
        opened={opened}
        onClose={onClose}
        title={isEditing ? t("modal.editTitle") : t("modal.addTitle")}
        subtitle={
          <>
            {resolvedGameTitle}
            {isEditing && (
              <Text component="span" size="xs" mt={4} style={{ display: "flex", flexWrap: "wrap", columnGap: 16 }}>
                <span>
                  {t("modal.createdAt")}: {formatDisplayDateTime(gameListDetails.created_at)}
                </span>
                <span>
                  {t("modal.lastModifiedAt")}: {formatDisplayDateTime(gameListDetails.last_modified_at)}
                </span>
              </Text>
            )}
          </>
        }
        headerActions={
          withGamePageLink &&
          isEditing && (
            <Button
              component={Link}
              to={`/game/${gameListDetails.game_id}/${gameListDetails.game_slug}`}
              variant="light"
              size="sm"
              rightSection={<IconArrowRight size={16} aria-hidden />}
            >
              {t("preview.openPage")}
            </Button>
          )
        }
        footer={
          <Group justify={isEditing ? "space-between" : "flex-end"}>
            {isEditing && (
              <Button type="button" onClick={() => handleRemove()} variant="destructive">
                {t("modal.removeButton")}
              </Button>
            )}
            <Group>
              <Button type="button" onClick={onClose} variant="outline">
                {t("modal.cancelButton")}
              </Button>
              <Button type="submit" form="game-list-form">
                {isEditing ? t("modal.saveButton") : t("modal.addButton")}
              </Button>
            </Group>
          </Group>
        }
      >
        <form id="game-list-form" onSubmit={form.onSubmit(onSubmitHandler)} noValidate>
          <Stack gap={16}>
            {hasDraft && <DraftNotice onDiscard={discardDraft} />}
            <Stack gap={16}>
              <Select
                required
                id="status"
                label={t("modal.statusLabel")}
                name="status"
                // Tall enough for all six statuses, so none hides below the fold.
                maxDropdownHeight={320}
                searchable
                leftSection={form.values.status ? <StatusIcon status={form.values.status} size={16} neon /> : undefined}
                data={code_to_value_mapping().map(item => ({
                  value: item.code,
                  label: item.value,
                }))}
                renderOption={({ option }) => (
                  <Group gap={8} wrap="nowrap">
                    <StatusIcon status={option.value} size={16} neon />
                    {option.label}
                  </Group>
                )}
                {...form.getInputProps("status")}
              />
              <ScorePicker
                label={t("modal.scoreLabel")}
                value={form.values.score}
                onChange={score => form.setFieldValue("score", score)}
                error={form.errors.score}
              />
            </Stack>

            <AsyncMultiSelectAutocomplete
              placeholder={t("modal.ownedOnPlaceholder")}
              id="owned_on"
              label={t("modal.ownedOnLabel")}
              name="owned_on"
              useInfiniteQueryHook={useGetGameMediasInfiniteQuery}
              getOptionLabel={item => item.name}
              getOptionValue={item => item.id.toString()}
              {...form.getInputProps("owned_on")}
            />

            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing={16}>
              <Stack gap={2}>
                <DateInput
                  label={t("modal.startedAt")}
                  placeholder={t("modal.pickDate")}
                  clearable
                  valueFormat="YYYY-MM-DD"
                  {...form.getInputProps("started_at")}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => form.setFieldValue("started_at", formatDate(new Date(), "YYYY-MM-DD"))}
                >
                  {t("modal.today")}
                </Button>
              </Stack>
              <Stack gap={2}>
                <DateInput
                  label={t("modal.completedAt")}
                  placeholder={t("modal.pickDate")}
                  clearable
                  valueFormat="YYYY-MM-DD"
                  {...form.getInputProps("completed_at")}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => form.setFieldValue("completed_at", formatDate(new Date(), "YYYY-MM-DD"))}
                >
                  {t("modal.today")}
                </Button>
              </Stack>
              <NumberInput
                label={t("modal.playtime")}
                placeholder={t("modal.playtimePlaceholder")}
                min={0}
                step={0.1}
                decimalScale={1}
                allowNegative={false}
                decimalSeparator={i18n.language.startsWith("pl") ? "," : "."}
                value={form.values.playtime ?? ""}
                onChange={val => form.setFieldValue("playtime", val === "" ? null : Number(val))}
                error={form.errors.playtime}
              />
            </SimpleGrid>

            <Textarea
              label={t("modal.noteLabel")}
              description={`${(form.values.description ?? "").length}/200 · ${t("modal.noteVisibleHint")}`}
              placeholder={t("modal.notePlaceholder")}
              maxLength={200}
              rows={3}
              {...form.getInputProps("description")}
            />
          </Stack>
        </form>
      </AppModal>
      {confirmModal}
    </>
  );
}
