import { Checkbox, CloseButton, Group, Select, Stack, Text, TextInput } from "@mantine/core";
import { schemaResolver, useForm } from "@mantine/form";
import { notifications } from "@mantine/notifications";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { PlatformEnum } from "@/client";
import { AppModal } from "@/components/ui/AppModal";
import { Button } from "@/components/ui/Button";
import { GamePickerModal } from "@/features/games/components/GamePickerModal";
import i18n from "@/lib/i18n";

import { useCreateStoreMapping } from "../hooks/storeMappingQueries";

const addMappingSchema = z
  .object({
    platform: z
      .string()
      .nullable()
      .refine(value => value !== null, i18n.t("validation:storePlatformRequired")),
    storeId: z.string().trim().min(1, i18n.t("validation:storeIdRequired")),
    storeTitle: z.string(),
    gameId: z.string().nullable(),
    notAGame: z.boolean(),
  })
  .refine(values => values.notAGame || values.gameId !== null, {
    message: i18n.t("validation:storeGameRequired"),
    path: ["gameId"],
  });

interface AddMappingValues {
  platform: string | null;
  storeId: string;
  storeTitle: string;
  gameId: string | null;
  notAGame: boolean;
}

const ADD_MAPPING_INITIAL_VALUES: AddMappingValues = {
  platform: null,
  storeId: "",
  storeTitle: "",
  gameId: null,
  notAGame: false,
};

interface AddMappingModalProps {
  opened: boolean;
  onClose: () => void;
}

/** Creates an already accepted mapping for a game picked from the catalogue. */
export function AddMappingModal({ opened, onClose }: Readonly<AddMappingModalProps>): React.JSX.Element {
  const { t } = useTranslation("admin");
  const { mutateAsync: createMapping, isPending } = useCreateStoreMapping();
  const form = useForm<AddMappingValues>({
    initialValues: ADD_MAPPING_INITIAL_VALUES,
    validate: schemaResolver(addMappingSchema),
  });
  const [isPickerOpened, setPickerOpened] = React.useState(false);
  const [selectedTitle, setSelectedTitle] = React.useState("");

  const handleSubmit = async (values: AddMappingValues) => {
    try {
      await createMapping({
        platform: values.platform as PlatformEnum,
        store_id: values.storeId.trim(),
        store_title: values.storeTitle.trim(),
        ...(values.notAGame ? { not_a_game: true } : { game: Number(values.gameId) }),
      });
    } catch {
      return; // toast shown by useAppMutation
    }
    notifications.show({
      title: t("storeMappings.addedTitle"),
      message: t("storeMappings.addedMessage"),
      color: "green",
    });
    form.reset();
    setSelectedTitle("");
    onClose();
  };

  return (
    <>
      <AppModal
        opened={opened}
        onClose={onClose}
        title={t("storeMappings.addTitle")}
        size="md"
        centered
        bodyPadding={24}
      >
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap={16}>
            <Text fz="sm" c="var(--color-text-600)">
              {t("storeMappings.addDescription")}
            </Text>
            <Select
              label={t("storeMappings.platformLabel")}
              data={Object.values(PlatformEnum).map(value => ({ value, label: t(`storeMappings.platform.${value}`) }))}
              {...form.getInputProps("platform")}
            />
            <TextInput label={t("storeMappings.storeIdField")} {...form.getInputProps("storeId")} />
            <TextInput label={t("storeMappings.storeTitleField")} {...form.getInputProps("storeTitle")} />
            <Checkbox
              label={t("storeMappings.notAGameField")}
              description={t("storeMappings.notAGameHint")}
              {...form.getInputProps("notAGame", { type: "checkbox" })}
            />
            <TextInput
              label={t("storeMappings.gameField")}
              placeholder={t("storeMappings.gamePlaceholder")}
              readOnly
              value={selectedTitle}
              disabled={form.values.notAGame}
              onClick={() => setPickerOpened(true)}
              onKeyDown={event => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setPickerOpened(true);
                }
              }}
              error={form.errors.gameId}
              styles={{ input: { cursor: "pointer" } }}
              rightSection={
                form.values.gameId ? (
                  <CloseButton
                    size="sm"
                    aria-label={t("storeMappings.clearGame")}
                    onClick={event => {
                      event.stopPropagation();
                      form.setFieldValue("gameId", null);
                      setSelectedTitle("");
                    }}
                  />
                ) : undefined
              }
            />
            <Group justify="flex-end" gap={8}>
              <Button variant="outline" onClick={onClose}>
                {t("storeMappings.cancelButton")}
              </Button>
              <Button type="submit" isLoading={isPending}>
                {t("storeMappings.addButton")}
              </Button>
            </Group>
          </Stack>
        </form>
      </AppModal>
      <GamePickerModal
        opened={isPickerOpened}
        onClose={() => setPickerOpened(false)}
        title={t("storeMappings.pickGameTitle")}
        onPick={game => {
          form.setFieldValue("gameId", String(game.id));
          setSelectedTitle(game.title);
        }}
      />
    </>
  );
}
