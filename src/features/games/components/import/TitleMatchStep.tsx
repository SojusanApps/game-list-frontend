import { Box, Stack, Text, TextInput, Title, Group, Badge, Grid, ActionIcon, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconChecks,
  IconDownload,
  IconInfoCircle,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { StoreUnmatchedEntry } from "@/client";
import { Button } from "@/components/ui/Button";
import { TruncatedText } from "@/components/ui/TruncatedText";
import { VirtualScrollList } from "@/components/ui/VirtualScrollList";
import { cn } from "@/utils/cn";

import { certainSuggestion, entryKey } from "../../utils/titleImport";
import { GameCatalogueSearch } from "../GameCatalogueSearch";
import { StoreRefList } from "./StoreRefList";
import { ImportedGame, Resolutions } from "./types";

import styles from "./TitleMatchStep.module.css";

/** Height at which the list of titles starts to scroll; about as tall as the search results next to it. */
const TITLE_LIST_HEIGHT = 780;

interface TitleMatchStepProps {
  entries: StoreUnmatchedEntry[];
  /** By entry key. */
  resolutions: Resolutions;
  isListed: (game: ImportedGame) => boolean;
  onPick: (key: string, game: ImportedGame) => void;
  /** Accepts the suggestion of every unresolved entry that has a certain one. */
  onAcceptCertain: () => void;
  onClear: (key: string) => void;
  onToggleNotAGame: (key: string) => void;
  /** Games the import will add or link: the distinct picked games. */
  importCount: number;
  isImporting: boolean;
  onBack: () => void;
  onContinue: () => void;
}

/** Whether an entry matches the left-panel query: by its title or its store id. */
const matchesQuery = (entry: StoreUnmatchedEntry, query: string) => {
  const needle = query.trim().toLowerCase();
  return !needle || entry.title.toLowerCase().includes(needle) || entry.store_id.toLowerCase().includes(needle);
};

/**
 * Matches every imported store entry to a catalogue game. Entries whose title belongs to exactly one game can be
 * accepted all at once; for the others the user activates an entry (which pre-fills the catalogue search with its
 * title, with no filters) and clicks the right search result. Entries left unresolved are skipped.
 */
export const TitleMatchStep = ({
  entries,
  resolutions,
  isListed,
  onPick,
  onAcceptCertain,
  onClear,
  onToggleNotAGame,
  importCount,
  isImporting,
  onBack,
  onContinue,
}: TitleMatchStepProps) => {
  const { t } = useTranslation("games");
  // Below this width the search sits under the list instead of next to it.
  const isStacked = useMediaQuery("(max-width: 62em)");
  const cardRef = React.useRef<HTMLDivElement>(null);

  const firstOpen = entries.find(entry => !resolutions[entryKey(entry)]);
  const [activeKey, setActiveKey] = React.useState<string | null>(firstOpen ? entryKey(firstOpen) : null);
  const [search, setSearch] = React.useState(firstOpen?.title ?? "");
  const [filters, setFilters] = React.useState<Record<string, unknown>>({});
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [titleQuery, setTitleQuery] = React.useState("");

  const visibleEntries = entries.filter(entry => matchesQuery(entry, titleQuery));
  const activeEntry = entries.find(entry => entryKey(entry) === activeKey);

  const resolvedCount = entries.filter(entry => resolutions[entryKey(entry)]).length;
  const certainCount = entries.filter(entry => !resolutions[entryKey(entry)] && certainSuggestion(entry)).length;

  const activate = (entry: StoreUnmatchedEntry | undefined) => {
    setActiveKey(entry ? entryKey(entry) : null);
    setSearch(entry?.title ?? "");
    setFilters({});
  };

  /** The user chose an entry from the list. On narrow screens the list makes room for the search. */
  const open = (entry: StoreUnmatchedEntry) => {
    activate(entry);
    if (isStacked) {
      setIsCollapsed(true);
      cardRef.current?.scrollIntoView({ block: "start" });
    }
  };

  /** Move on to the next entry still without a resolution, if there is one. */
  const advance = (from: string) => {
    const start = visibleEntries.findIndex(entry => entryKey(entry) === from);
    activate(
      [...visibleEntries.slice(start + 1), ...visibleEntries.slice(0, Math.max(start, 0))].find(
        entry => !resolutions[entryKey(entry)] && entryKey(entry) !== from,
      ),
    );
  };

  const handlePick = (key: string, game: ImportedGame) => {
    onPick(key, game);
    if (key === activeKey) {
      advance(key);
    }
  };

  const handleAcceptCertain = () => {
    onAcceptCertain();
    if (!activeEntry || certainSuggestion(activeEntry)) {
      activate(visibleEntries.find(entry => !resolutions[entryKey(entry)] && !certainSuggestion(entry)));
    }
  };

  const handleToggleNotAGame = (key: string) => {
    const isMarked = resolutions[key]?.kind === "not-a-game";
    onToggleNotAGame(key);
    if (!isMarked && activeKey === key) {
      advance(key);
    }
  };

  /** Row click activates the entry, except on buttons (which act on their own) and the selectable store id. */
  const handleRowClick = (event: React.MouseEvent<HTMLElement>, entry: StoreUnmatchedEntry) => {
    if ((event.target as HTMLElement).closest("button, [data-no-activate]")) {
      return;
    }
    open(entry);
  };

  const renderStatus = (entry: StoreUnmatchedEntry) => {
    const resolution = resolutions[entryKey(entry)];
    if (resolution?.kind === "game") {
      return (
        <TruncatedText label={resolution.game.title} fz="xs" c="var(--color-success-text)" truncate>
          <IconArrowRight size={12} stroke={1.5} style={{ verticalAlign: "-2px", marginRight: 4 }} />
          {resolution.game.title}
        </TruncatedText>
      );
    }
    if (resolution?.kind === "not-a-game") {
      return (
        <Text fz="xs" c="var(--color-success-text)">
          {t("import.matchNotAGameMarked")}
        </Text>
      );
    }
    const suggestion = certainSuggestion(entry);
    if (suggestion) {
      const year = suggestion.release_date?.slice(0, 4);
      const label = year ? `${suggestion.title} (${year})` : suggestion.title;
      return (
        <div className={styles.suggestion}>
          <TruncatedText fz="xs" c="var(--color-text-700)" lineClamp={2}>
            {t("import.matchSuggestion", { title: label })}
          </TruncatedText>
          <Button
            type="button"
            variant="light"
            size="sm"
            className={styles.acceptButton}
            leftSection={<IconCheck size={14} />}
            aria-label={t("import.matchAcceptLabel", { title: label })}
            onClick={() => handlePick(entryKey(entry), suggestion)}
          >
            {t("import.matchAccept")}
          </Button>
        </div>
      );
    }
    return (
      <Text fz="xs" c="dimmed">
        {entry.suggestions.length > 1
          ? t("import.matchSeveralGames", { count: entry.suggestions.length })
          : t("import.matchSkipped")}
      </Text>
    );
  };

  const renderEntry = (entry: StoreUnmatchedEntry) => {
    const key = entryKey(entry);
    const resolution = resolutions[key];
    const isNotAGame = resolution?.kind === "not-a-game";
    return (
      <Box
        className={cn(styles.titleItem, {
          [styles.titleItemActive]: activeKey === key,
          [styles.titleItemResolved]: resolution !== undefined,
        })}
        onClick={event => handleRowClick(event, entry)}
      >
        <div className={styles.titleItemBody}>
          <UnstyledButton
            type="button"
            className={styles.titleItemMain}
            aria-current={activeKey === key ? "true" : undefined}
            onClick={() => open(entry)}
          >
            <TruncatedText fz="sm" fw={600} c="var(--color-text-900)" truncate>
              {entry.title}
            </TruncatedText>
          </UnstyledButton>
          <StoreRefList refs={[entry]} selectable />
          {renderStatus(entry)}
        </div>
        {resolution?.kind === "game" ? (
          <ActionIcon
            type="button"
            variant="subtle"
            color="gray"
            size="md"
            aria-label={t("import.removePick")}
            onClick={() => onClear(key)}
          >
            <IconX size={14} />
          </ActionIcon>
        ) : (
          <Badge
            component="button"
            type="button"
            aria-pressed={isNotAGame}
            variant={isNotAGame ? "filled" : "outline"}
            color="gray"
            style={{ cursor: "pointer", flexShrink: 0 }}
            onClick={() => handleToggleNotAGame(key)}
          >
            {t("import.notAGameButton")}
          </Badge>
        )}
      </Box>
    );
  };

  return (
    <Stack gap={24}>
      <Box ref={cardRef} className={cn(styles.card, styles.matchCard)}>
        <Stack gap={16}>
          <Group justify="space-between" align="center">
            <Title order={2} fz={20} fw={700} c="var(--color-text-900)">
              {t("import.matchTitle")}
            </Title>
            <Group gap={8}>
              {certainCount > 0 && (
                <Button size="sm" leftSection={<IconChecks size={16} />} onClick={handleAcceptCertain}>
                  {t("import.matchAcceptCertain", { count: certainCount })}
                </Button>
              )}
              <Badge
                size="lg"
                style={{
                  background: "var(--color-secondary-tint-bg)",
                  color: "var(--color-secondary-tint-text)",
                  border: "1px solid var(--color-secondary-tint-border)",
                }}
              >
                {t("import.matchProgress", { done: resolvedCount, total: entries.length })}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                leftSection={
                  isCollapsed ? <IconLayoutSidebarLeftExpand size={16} /> : <IconLayoutSidebarLeftCollapse size={16} />
                }
                onClick={() => setIsCollapsed(prev => !prev)}
              >
                {isCollapsed ? t("import.matchShowTitles") : t("import.matchHideTitles")}
              </Button>
            </Group>
          </Group>
          <Text fz="sm" c="dimmed">
            {t("import.matchDescription")}
          </Text>

          <Grid gap={24}>
            {/* Titles to match */}
            <Grid.Col span={{ base: 12, md: 5 }} display={isCollapsed ? "none" : undefined}>
              <TextInput
                mb={8}
                value={titleQuery}
                onChange={event => setTitleQuery(event.currentTarget.value)}
                placeholder={t("import.matchTitleSearchPlaceholder")}
                aria-label={t("import.matchTitleSearchPlaceholder")}
                leftSection={<IconSearch size={16} stroke={1.5} />}
              />
              {visibleEntries.length === 0 ? (
                <Text fz="sm" c="dimmed" ta="center" py={16}>
                  {t("import.matchTitleSearchEmpty")}
                </Text>
              ) : (
                <VirtualScrollList
                  items={visibleEntries}
                  getItemKey={entryKey}
                  renderItem={renderEntry}
                  itemHeight={92}
                  maxHeight={TITLE_LIST_HEIGHT}
                  gap={8}
                  activeKey={activeKey}
                  aria-label={t("import.stepTitles")}
                />
              )}
            </Grid.Col>

            {/* Catalogue search */}
            <Grid.Col span={{ base: 12, md: isCollapsed ? 12 : 7 }}>
              <Stack gap={24}>
                {isCollapsed && activeEntry && renderEntry(activeEntry)}
                <GameCatalogueSearch
                  search={search}
                  onSearchChange={setSearch}
                  filters={filters}
                  onFiltersChange={setFilters}
                  onSelect={game => activeKey !== null && handlePick(activeKey, game)}
                  isListed={isListed}
                  disabled={activeKey === null}
                  idleMessage={
                    resolvedCount === entries.length ? t("import.matchAllHandled") : t("import.matchSelectTitleFirst")
                  }
                  placeholder={
                    activeKey === null ? t("import.matchSelectTitleFirst") : t("import.matchSearchPlaceholder")
                  }
                  columnCount={isCollapsed ? 5 : 3}
                />
              </Stack>
            </Grid.Col>
          </Grid>
        </Stack>
      </Box>

      <div className={styles.noticeBox}>
        <IconInfoCircle size={20} style={{ color: "var(--color-primary-tint-text)", flexShrink: 0 }} />
        <Text fz="sm" className={styles.noticeText}>
          {t("import.matchPtpNotice")}
        </Text>
      </div>

      <Group justify="space-between">
        <Button variant="outline" onClick={onBack} leftSection={<IconArrowLeft size={16} stroke={1.5} />}>
          {t("import.backStepButton")}
        </Button>
        {importCount > 0 ? (
          <Button onClick={onContinue} isLoading={isImporting} leftSection={<IconDownload size={16} />}>
            {t("import.importButton", { count: importCount })}
          </Button>
        ) : (
          <Button onClick={onContinue} isLoading={isImporting} rightSection={<IconArrowRight size={16} stroke={1.5} />}>
            {t("import.continueButton")}
          </Button>
        )}
      </Group>
    </Stack>
  );
};
