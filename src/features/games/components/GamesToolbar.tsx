import { ActionIcon, Group, Indicator, Select, Tooltip } from "@mantine/core";
import { IconFilter } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { ListViewModeToggle } from "@/components/ui/ListViewModeToggle";
import { StickyToolbar } from "@/components/ui/StickyToolbar";

import { TOOLBAR_INPUT_STYLES } from "../utils/toolbarStyles";
import { TitleSearchInput } from "./TitleSearchInput";

interface GamesToolbarProps {
  title: string;
  onTitleChange: (title: string) => void;
  ordering: string;
  orderingOptions: { value: string; label: string }[];
  onOrderingChange: (ordering: string | null) => void;
  activeFilterCount: number;
  onOpenFilters: () => void;
  /** Extra buttons after the view mode switch. */
  children?: React.ReactNode;
}

/** Title search, sort, filters and view mode above a list of games. */
export function GamesToolbar({
  title,
  onTitleChange,
  ordering,
  orderingOptions,
  onOrderingChange,
  activeFilterCount,
  onOpenFilters,
  children,
}: Readonly<GamesToolbarProps>): React.JSX.Element {
  const { t } = useTranslation("games");
  return (
    <StickyToolbar>
      <TitleSearchInput value={title} onChange={onTitleChange} />
      <Select
        aria-label={t("gameList.sortLabel")}
        value={ordering}
        onChange={onOrderingChange}
        data={orderingOptions}
        allowDeselect={false}
        w={{ base: "100%", sm: 220 }}
        styles={TOOLBAR_INPUT_STYLES}
      />
      <Group gap={8}>
        <Indicator
          label={activeFilterCount}
          size={16}
          disabled={activeFilterCount === 0}
          color="var(--mantine-color-primary-6)"
        >
          <Tooltip label={t("search.filtersButton")} withArrow>
            <ActionIcon
              variant={activeFilterCount > 0 ? "filled" : "light"}
              color={activeFilterCount > 0 ? "primary" : "gray"}
              size="lg"
              radius="md"
              aria-label={t("search.filtersButton")}
              onClick={onOpenFilters}
            >
              <IconFilter size={20} />
            </ActionIcon>
          </Tooltip>
        </Indicator>
        <ListViewModeToggle />
        {children}
      </Group>
    </StickyToolbar>
  );
}
