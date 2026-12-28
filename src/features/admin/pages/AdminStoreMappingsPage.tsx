import { Checkbox, Select, TextInput } from "@mantine/core";
import { useDebouncedCallback, useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconSearch } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { GameSimpleList, PlatformEnum, ReportStatusEnum, StoreMapping } from "@/client";
import { Button } from "@/components/ui/Button";
import { GamePickerModal } from "@/features/games/components/GamePickerModal";
import { TOOLBAR_INPUT_STYLES } from "@/features/games/utils/toolbarStyles";
import { useGetUserDetails } from "@/features/users/hooks/userQueries";
import { useUrlState } from "@/hooks/useUrlState";

import { AddMappingModal } from "../components/AddMappingModal";
import { AdminPageLayout } from "../components/AdminPageLayout";
import { BulkReviewBar } from "../components/BulkReviewBar";
import { UserFilter } from "../components/EntityFilters";
import { MappingRow } from "../components/MappingRow";
import { QueueList } from "../components/QueueList";
import { QueueToolbar } from "../components/QueueToolbar";
import { useCreateStoreMapping, useGetStoreMappings } from "../hooks/storeMappingQueries";
import { useStatusFilter } from "../hooks/useStatusFilter";
import { buildMatchFilters, getVisibleSelection, MAPPING_MATCHES, type MappingMatch } from "../utils/storeMapping";

interface MappingsSearch {
  status?: ReportStatusEnum | "all";
  platform?: PlatformEnum;
  match?: MappingMatch;
  q?: string;
  user?: number;
  page?: number;
}

function MappingSearch({ value, onChange }: Readonly<{ value: string; onChange: (value: string) => void }>) {
  const { t } = useTranslation("admin");
  const [text, setText] = React.useState(value);
  const [previousValue, setPreviousValue] = React.useState(value);
  // Follows the URL when it changes from outside, but keeps e.g. a trailing space while typing.
  if (value !== previousValue) {
    setPreviousValue(value);
    if (text.trim() !== value) setText(value);
  }
  const commit = useDebouncedCallback(onChange, 300);
  return (
    <TextInput
      style={{ flex: "1 1 220px" }}
      placeholder={t("storeMappings.searchPlaceholder")}
      aria-label={t("storeMappings.searchPlaceholder")}
      leftSection={<IconSearch size={18} color="var(--color-text-400)" />}
      value={text}
      onChange={event => {
        setText(event.currentTarget.value);
        commit(event.currentTarget.value.trim());
      }}
      styles={TOOLBAR_INPUT_STYLES}
    />
  );
}

export default function AdminStoreMappingsPage(): React.JSX.Element {
  const { t } = useTranslation("admin");
  const { search, update } = useUrlState();
  const { platform, match, q, user, page = 1, ...rest }: MappingsSearch = search;
  const { status, statusOptions, onStatusChange } = useStatusFilter(rest.status);
  const { data: submitter } = useGetUserDetails(user);
  const { mutateAsync: createMapping } = useCreateStoreMapping();
  const [selected, setSelected] = React.useState<ReadonlySet<number>>(new Set());
  const [changedMapping, setChangedMapping] = React.useState<StoreMapping | null>(null);
  const [isAddOpened, addModal] = useDisclosure(false);

  const query = useGetStoreMappings({
    page,
    status: status === "all" ? undefined : status,
    platform,
    search: q || undefined,
    submitted_by: user?.toString(),
    ...buildMatchFilters(match),
  });
  const mappings = query.data?.results ?? [];
  const selectable = mappings.filter(mapping => mapping.status === ReportStatusEnum.PENDING);
  const selectedIds = getVisibleSelection(selected, selectable);

  const setSelection = (ids: number[], isSelected: boolean) =>
    setSelected(previous => {
      const next = new Set(previous);
      for (const id of ids) {
        if (isSelected) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const changeGame = async (mapping: StoreMapping, game: GameSimpleList) => {
    try {
      await createMapping({
        platform: mapping.platform,
        store_id: mapping.store_id,
        store_title: mapping.store_title,
        game: game.id,
      });
    } catch {
      return; // toast shown by useAppMutation
    }
    notifications.show({
      title: t("storeMappings.addedTitle"),
      message: t("storeMappings.changedMessage", { title: mapping.store_title || mapping.store_id, game: game.title }),
      color: "green",
    });
  };

  const chips = [
    platform && {
      key: "platform",
      name: t("storeMappings.platformFilterLabel"),
      label: t(`storeMappings.platform.${platform}`),
    },
    match && { key: "match", name: t("storeMappings.matchLabel"), label: t(`storeMappings.match.${match}`) },
    user && {
      key: "user",
      name: t("queue.submittedBy"),
      label: `${t("queue.submittedBy")}: ${submitter?.username ?? `#${user}`}`,
    },
  ].filter(chip => !!chip);

  return (
    <AdminPageLayout
      title={t("storeMappings.title")}
      subtitle={t("storeMappings.subtitle")}
      action={
        <Button variant="outline" size="sm" leftSection={<IconPlus size={16} />} onClick={addModal.open}>
          {t("storeMappings.addButton")}
        </Button>
      }
    >
      <QueueToolbar
        status={status}
        statusOptions={statusOptions}
        onStatusChange={onStatusChange}
        search={<MappingSearch value={q ?? ""} onChange={value => update({ q: value || undefined })} />}
        chips={chips}
        onRemoveChip={key => update({ [key]: undefined })}
        onClearFilters={() => update({ platform: undefined, match: undefined, user: undefined })}
        filters={
          <>
            <Select
              label={t("storeMappings.matchLabel")}
              placeholder={t("queue.any")}
              value={match ?? null}
              onChange={value => update({ match: value ?? undefined })}
              data={MAPPING_MATCHES.map(value => ({ value, label: t(`storeMappings.match.${value}`) }))}
              clearable
              w={{ base: "100%", xs: 220 }}
            />
            <Select
              label={t("storeMappings.platformFilterLabel")}
              placeholder={t("queue.any")}
              value={platform ?? null}
              onChange={value => update({ platform: value ?? undefined })}
              data={Object.values(PlatformEnum).map(value => ({ value, label: t(`storeMappings.platform.${value}`) }))}
              clearable
              w={{ base: "100%", xs: 220 }}
            />
            <UserFilter
              label={t("queue.submittedBy")}
              placeholder={t("queue.findUser")}
              value={user}
              onChange={id => update({ user: id })}
            />
          </>
        }
      />
      <QueueList
        query={query}
        page={page}
        dense
        selectable
        header={
          selectable.length > 0 && (
            <Checkbox
              label={t("storeMappings.selectAll")}
              checked={selectedIds.length === selectable.length}
              indeterminate={selectedIds.length > 0 && selectedIds.length < selectable.length}
              onChange={event =>
                setSelection(
                  selectable.map(mapping => mapping.id),
                  event.currentTarget.checked,
                )
              }
            />
          )
        }
        renderItem={mapping => (
          <MappingRow
            mapping={mapping}
            isSelected={selected.has(mapping.id)}
            onSelectedChange={isSelected => setSelection([mapping.id], isSelected)}
            onChangeGame={() => setChangedMapping(mapping)}
            showStatus={status === "all"}
          />
        )}
        emptyTitle={
          status === ReportStatusEnum.PENDING && chips.length === 0 && !q ? t("queue.allDone") : t("queue.noMatches")
        }
      />
      <BulkReviewBar ids={selectedIds} onClear={() => setSelected(new Set())} />
      <AddMappingModal opened={isAddOpened} onClose={addModal.close} />
      <GamePickerModal
        opened={changedMapping !== null}
        onClose={() => setChangedMapping(null)}
        title={t("storeMappings.changeGameTitle", {
          title: changedMapping?.store_title || changedMapping?.store_id || "",
        })}
        initialSearch={changedMapping?.store_title}
        onPick={game => {
          if (changedMapping) void changeGame(changedMapping, game);
        }}
      />
    </AdminPageLayout>
  );
}
