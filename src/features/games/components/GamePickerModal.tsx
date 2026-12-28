import * as React from "react";

import { GameSimpleList } from "@/client";
import { AppModal } from "@/components/ui/AppModal";

import { GameCatalogueSearch } from "./GameCatalogueSearch";

interface GamePickerModalProps {
  opened: boolean;
  onClose: () => void;
  title: React.ReactNode;
  /** Searched for right away; the user can still change it. */
  initialSearch?: string;
  /** Called with the picked game; the modal closes afterwards. */
  onPick: (game: GameSimpleList) => void;
}

function GamePickerBody({
  onPick,
  initialSearch = "",
}: Readonly<Pick<GamePickerModalProps, "onPick" | "initialSearch">>) {
  const [search, setSearch] = React.useState(initialSearch);
  const [filters, setFilters] = React.useState<Record<string, unknown>>({});
  return (
    <GameCatalogueSearch
      search={search}
      onSearchChange={setSearch}
      filters={filters}
      onFiltersChange={setFilters}
      onSelect={onPick}
      columnCount={4}
      gridHeight="60vh"
    />
  );
}

/** Modal to find a catalogue game with the Search Engine's text search and filters, and pick one. */
export function GamePickerModal({ opened, onClose, title, initialSearch, onPick }: Readonly<GamePickerModalProps>) {
  return (
    <AppModal opened={opened} onClose={onClose} title={title} size="xl" centered bodyPadding={24}>
      {/* Mounted only while open, so the search starts fresh each time. */}
      <GamePickerBody
        initialSearch={initialSearch}
        onPick={game => {
          onPick(game);
          onClose();
        }}
      />
    </AppModal>
  );
}
