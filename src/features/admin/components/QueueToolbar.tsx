import { Box, Collapse, Group, Indicator, SegmentedControl, Stack } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconFilter } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/Button";
import { FilterChips, type FilterChip } from "@/components/ui/FilterChips";
import { StickyToolbar } from "@/components/ui/StickyToolbar";

interface QueueToolbarProps {
  status: string;
  statusOptions: { value: string; label: string }[];
  onStatusChange: (status: string) => void;
  /** A search field shown next to the status. */
  search?: React.ReactNode;
  /** The filter fields, hidden behind the "Filters" button. */
  filters: React.ReactNode;
  chips: FilterChip[];
  onRemoveChip: (key: string) => void;
  onClearFilters: () => void;
}

/** Controls above a review queue: the status as a switch, the other filters on demand, active ones as chips. */
export function QueueToolbar({
  status,
  statusOptions,
  onStatusChange,
  search,
  filters,
  chips,
  onRemoveChip,
  onClearFilters,
}: Readonly<QueueToolbarProps>): React.JSX.Element {
  const { t } = useTranslation("admin");
  const [opened, { toggle }] = useDisclosure(false);

  return (
    <Stack gap={12}>
      <StickyToolbar>
        <Box maw="100%" style={{ overflowX: "auto", scrollbarWidth: "none" }}>
          <SegmentedControl
            aria-label={t("queue.status")}
            value={status}
            onChange={onStatusChange}
            data={statusOptions}
            radius="md"
          />
        </Box>
        {search}
        <Indicator label={chips.length} size={16} disabled={chips.length === 0}>
          <Button
            variant="outline"
            size="sm"
            leftSection={<IconFilter size={16} />}
            aria-expanded={opened}
            onClick={toggle}
          >
            {t("queue.filters")}
          </Button>
        </Indicator>
      </StickyToolbar>
      <Collapse expanded={opened}>
        <Group gap={16} align="flex-end">
          {filters}
        </Group>
      </Collapse>
      <FilterChips chips={chips} onRemove={onRemoveChip} onClearAll={onClearFilters} justify="flex-start" />
    </Stack>
  );
}
