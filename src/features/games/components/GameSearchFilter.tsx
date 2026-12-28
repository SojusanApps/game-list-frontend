import { Select, Box, NumberInput, Stack, UnstyledButton } from "@mantine/core";
import { YearPickerInput } from "@mantine/dates";
import { useForm, schemaResolver } from "@mantine/form";
import { IconChevronDown } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { Company, Platform, Genre, GameEngine, GameMode, GameStatus, GameType, PlayerPerspective } from "@/client";
import { Button } from "@/components/ui/Button";
import AsyncAutocomplete from "@/components/ui/Form/AsyncAutocomplete";
import AsyncMultiSelectAutocomplete from "@/components/ui/Form/AsyncMultiSelectAutocomplete";
import i18n from "@/lib/i18n";

import {
  useGetGenresInfiniteQuery,
  useGetPlatformsInfiniteQuery,
  useGetCompaniesInfiniteQuery,
  useGetGameEnginesInfiniteQuery,
  useGetGameModesInfiniteQuery,
  useGetGameStatusesInfiniteQuery,
  useGetGameTypesInfiniteQuery,
  useGetPlayerPerspectivesInfiniteQuery,
} from "../hooks/gameQueries";
import { GAME_ORDERING_LABEL_KEYS, GAME_ORDERING_VALUES } from "../utils/gameOrdering";
import { translateGameType } from "../utils/gameType";

import styles from "./GameSearchFilter.module.css";

const dateField = z
  .preprocess(val => {
    if (val === null || val === undefined || val === "") return null;
    if (typeof val === "string") return new Date(val);
    return val;
  }, z.date().nullable())
  .optional();

// Clearing an async select sets its value to null.
const optionalString = z.preprocess(val => val ?? undefined, z.string().optional());

const validationSchema = z
  .object({
    release_date_after: dateField,
    release_date_before: dateField,
    publisher: optionalString,
    developer: optionalString,
    platforms: z.string().array().optional(),
    genres: z.string().array().optional(),
    game_engines: z.string().array().optional(),
    game_modes: z.string().array().optional(),
    game_status: z.string().array().optional(),
    game_type: z.string().array().optional(),
    player_perspectives: z.string().array().optional(),
    igdb_id: z.preprocess(
      val => (val === "" || val === null ? undefined : String(val)),
      z.string().regex(/^\d+$/).optional(),
    ),
    ordering: optionalString,
  })
  .refine(
    data => {
      if (data.release_date_after === undefined || data.release_date_after === null) {
        return true;
      }
      if (data.release_date_before === undefined || data.release_date_before === null) {
        return true;
      }
      // Both are year pickers, so choosing the same year twice is a valid single-year range.
      return data.release_date_before >= data.release_date_after;
    },
    {
      message: i18n.t("validation:dateRangeInvalid"),
      path: ["release_date_before"],
    },
  );

export type ValidationSchema = z.output<typeof validationSchema>;
export type ValidationInput = z.input<typeof validationSchema>;

const EMPTY_VALUES: ValidationInput = {
  release_date_after: null,
  release_date_before: null,
  publisher: "",
  developer: "",
  platforms: [],
  genres: [],
  game_engines: [],
  game_modes: [],
  game_status: [],
  game_type: [],
  player_perspectives: [],
  igdb_id: "",
  ordering: "",
};

/** The drawer cannot scroll its last fields up, so a list without room below its field opens above it. */
const DROPDOWN_PROPS = { middlewares: { flip: true, shift: false } };

const ADVANCED_FILTERS = ["game_status", "game_engines", "game_modes", "player_perspectives", "igdb_id"] as const;

/** `YYYY-MM-DD` as a local date; `new Date("2020-01-01")` is UTC midnight and shows as the previous year west of UTC. */
function parseLocalDate(value: unknown): Date | null {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

/** "Released until 2020" is inclusive: the year picker yields 1 Jan, so widen it to the year's last day. */
function endOfYear(value: ValidationInput["release_date_before"]): ValidationInput["release_date_before"] {
  if (!(value instanceof Date)) {
    return value;
  }
  return new Date(value.getFullYear(), 11, 31);
}

export interface GameSearchFilterProps {
  onSubmitHandlerCallback: (data: ValidationSchema) => void;
  initialFilters?: Record<string, unknown>;
  /** Off where the page has a sort control of its own; an order set there passes through the form untouched. */
  showOrdering?: boolean;
  /** Overrides the default game-search sort options; each value is sent verbatim as the `ordering` param. */
  orderingOptions?: { value: string; label: string }[];
  orderingClearable?: boolean;
  datePickerWithinPortal?: boolean;
  /** Adds the IGDB id filter; only the games endpoint supports it, not a user's game list. */
  showIgdbId?: boolean;
}

function GameSearchFilter({
  onSubmitHandlerCallback,
  initialFilters,
  showOrdering = true,
  orderingOptions,
  orderingClearable = true,
  datePickerWithinPortal = false,
  showIgdbId = false,
}: Readonly<GameSearchFilterProps>) {
  const { t } = useTranslation("games");
  const form = useForm<ValidationInput>({
    initialValues: {
      release_date_after: parseLocalDate(initialFilters?.release_date_after),
      release_date_before: parseLocalDate(initialFilters?.release_date_before),
      publisher: (initialFilters?.publisher as string) ?? "",
      developer: (initialFilters?.developer as string) ?? "",
      platforms: (initialFilters?.platforms as string[]) ?? [],
      genres: (initialFilters?.genres as string[]) ?? [],
      game_engines: (initialFilters?.game_engines as string[]) ?? [],
      game_modes: (initialFilters?.game_modes as string[]) ?? [],
      game_status: (initialFilters?.game_status as string[]) ?? [],
      game_type: (initialFilters?.game_type as string[]) ?? [],
      player_perspectives: (initialFilters?.player_perspectives as string[]) ?? [],
      igdb_id: (initialFilters?.igdb_id as string | undefined) ?? "",
      ordering: (initialFilters?.ordering as string | undefined) ?? "",
    },
    validate: schemaResolver(validationSchema),
  });
  // Rarely used filters stay folded away, unless one of them is in use.
  const [showAdvanced, setShowAdvanced] = React.useState(() =>
    ADVANCED_FILTERS.some(key => (initialFilters?.[key] as string | string[] | undefined)?.length),
  );

  return (
    <Box
      component="form"
      onSubmit={form.onSubmit(data =>
        (onSubmitHandlerCallback as (data: ValidationInput) => void)({
          ...data,
          release_date_before: endOfYear(data.release_date_before),
        }),
      )}
      className={styles.form}
      noValidate
    >
      <Box style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "24px 32px" }}>
        {/* Group 1: Core Search & Ordering */}
        <Stack gap={16}>
          {showOrdering && (
            <Select
              placeholder={t("filter.sortPlaceholder")}
              id="ordering"
              label={t("filter.sortBy")}
              name="ordering"
              searchable
              clearable={orderingClearable}
              allowDeselect={orderingClearable}
              data={
                orderingOptions ??
                GAME_ORDERING_VALUES.map(value => ({ value, label: t(GAME_ORDERING_LABEL_KEYS[value]) }))
              }
              comboboxProps={{
                withinPortal: false,
                position: "bottom",
                middlewares: { flip: false, shift: false },
              }}
              {...form.getInputProps("ordering")}
              // Empty means "no sort chosen"; as "" Mantine would show the clear (X) button with nothing to clear.
              value={form.values.ordering || null}
            />
          )}
          <Box style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: "16px" }}>
            <YearPickerInput
              id="release_date_after"
              name="release_date_after"
              label={t("filter.releaseAfter")}
              placeholder={t("filter.yearPlaceholder")}
              clearable
              valueFormat="YYYY"
              popoverProps={{
                withinPortal: datePickerWithinPortal,
                position: "bottom",
                middlewares: { flip: false, shift: false },
              }}
              {...form.getInputProps("release_date_after")}
            />
            <YearPickerInput
              id="release_date_before"
              name="release_date_before"
              label={t("filter.releaseBefore")}
              placeholder={t("filter.yearPlaceholder")}
              clearable
              valueFormat="YYYY"
              popoverProps={{
                withinPortal: datePickerWithinPortal,
                position: "bottom",
                middlewares: { flip: false, shift: false },
              }}
              {...form.getInputProps("release_date_before")}
            />
          </Box>
        </Stack>

        {/* Group 2: Entities & Genres */}
        <Stack gap={16}>
          <AsyncAutocomplete
            id="developer"
            name="developer"
            label={t("filter.developer")}
            placeholder={t("filter.developerPlaceholder")}
            useInfiniteQueryHook={useGetCompaniesInfiniteQuery}
            getOptionLabel={(company: Company) => company.name}
            getOptionValue={(company: Company) => company.name}
            comboboxProps={DROPDOWN_PROPS}
            {...form.getInputProps("developer")}
          />

          <AsyncAutocomplete
            id="publisher"
            name="publisher"
            label={t("filter.publisher")}
            placeholder={t("filter.publisherPlaceholder")}
            useInfiniteQueryHook={useGetCompaniesInfiniteQuery}
            getOptionLabel={(company: Company) => company.name}
            getOptionValue={(company: Company) => company.name}
            comboboxProps={DROPDOWN_PROPS}
            {...form.getInputProps("publisher")}
          />

          <AsyncMultiSelectAutocomplete
            placeholder={t("filter.genresPlaceholder")}
            id="genres"
            label={t("filter.genres")}
            name="genres"
            useInfiniteQueryHook={useGetGenresInfiniteQuery}
            getOptionLabel={(genre: Genre) => genre.name}
            getOptionValue={(genre: Genre) => genre.name}
            comboboxProps={DROPDOWN_PROPS}
            {...form.getInputProps("genres")}
          />

          <AsyncMultiSelectAutocomplete
            placeholder={t("filter.platformsPlaceholder")}
            id="platforms"
            label={t("filter.platforms")}
            name="platforms"
            useInfiniteQueryHook={useGetPlatformsInfiniteQuery}
            getOptionLabel={(platform: Platform) => platform.name}
            getOptionValue={(platform: Platform) => platform.name}
            comboboxProps={DROPDOWN_PROPS}
            {...form.getInputProps("platforms")}
          />
        </Stack>

        {/* Group 3: Game Properties */}
        <Stack gap={16}>
          <AsyncMultiSelectAutocomplete
            placeholder={t("filter.gameTypesPlaceholder")}
            id="game_type"
            label={t("filter.gameTypes")}
            name="game_type"
            useInfiniteQueryHook={useGetGameTypesInfiniteQuery}
            getOptionLabel={(type: GameType) => translateGameType(type.type)}
            getOptionValue={(type: GameType) => type.type}
            comboboxProps={DROPDOWN_PROPS}
            {...form.getInputProps("game_type")}
          />
          <UnstyledButton
            type="button"
            className={styles.advancedToggle}
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced(open => !open)}
          >
            {t("filter.advanced")}
            <IconChevronDown size={16} aria-hidden />
          </UnstyledButton>
          {showAdvanced && (
            <>
              <AsyncMultiSelectAutocomplete
                placeholder={t("filter.gameStatusesPlaceholder")}
                id="game_status"
                label={t("filter.gameStatuses")}
                name="game_status"
                useInfiniteQueryHook={useGetGameStatusesInfiniteQuery}
                getOptionLabel={(status: GameStatus) => status.status}
                getOptionValue={(status: GameStatus) => status.status}
                comboboxProps={DROPDOWN_PROPS}
                {...form.getInputProps("game_status")}
              />
              <AsyncMultiSelectAutocomplete
                placeholder={t("filter.enginesPlaceholder")}
                id="game_engines"
                label={t("filter.engines")}
                name="game_engines"
                useInfiniteQueryHook={useGetGameEnginesInfiniteQuery}
                getOptionLabel={(engine: GameEngine) => engine.name}
                getOptionValue={(engine: GameEngine) => engine.name}
                comboboxProps={DROPDOWN_PROPS}
                {...form.getInputProps("game_engines")}
              />
              <AsyncMultiSelectAutocomplete
                placeholder={t("filter.modesPlaceholder")}
                id="game_modes"
                label={t("filter.modes")}
                name="game_modes"
                useInfiniteQueryHook={useGetGameModesInfiniteQuery}
                getOptionLabel={(mode: GameMode) => mode.name}
                getOptionValue={(mode: GameMode) => mode.name}
                comboboxProps={DROPDOWN_PROPS}
                {...form.getInputProps("game_modes")}
              />
              <AsyncMultiSelectAutocomplete
                placeholder={t("filter.perspectivesPlaceholder")}
                id="player_perspectives"
                label={t("filter.perspectives")}
                name="player_perspectives"
                useInfiniteQueryHook={useGetPlayerPerspectivesInfiniteQuery}
                getOptionLabel={(perspective: PlayerPerspective) => perspective.name}
                getOptionValue={(perspective: PlayerPerspective) => perspective.name}
                comboboxProps={DROPDOWN_PROPS}
                {...form.getInputProps("player_perspectives")}
              />
              {showIgdbId && (
                <NumberInput
                  id="igdb_id"
                  name="igdb_id"
                  label={t("filter.igdbId")}
                  placeholder={t("filter.igdbIdPlaceholder")}
                  hideControls
                  allowDecimal={false}
                  allowNegative={false}
                  {...form.getInputProps("igdb_id")}
                />
              )}
            </>
          )}
        </Stack>
      </Box>

      <Box className={styles.footer}>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            const cleared = { ...EMPTY_VALUES, ordering: showOrdering ? "" : form.values.ordering };
            form.setValues(cleared);
            (onSubmitHandlerCallback as (data: ValidationInput) => void)(cleared);
          }}
        >
          {t("filter.reset")}
        </Button>
        <Button type="submit" className={styles.apply}>
          {t("filter.applyFilters")}
        </Button>
      </Box>
    </Box>
  );
}

export default GameSearchFilter;
