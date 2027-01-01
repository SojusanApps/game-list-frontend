import * as React from "react";

import type { CompanyGame } from "@/client";
import ItemOverlay from "@/components/ui/ItemOverlay";
import { ClientPaginatedTable } from "@/components/ui/PaginatedTable";
import { VirtualGridList } from "@/components/ui/VirtualGridList";
import { useListViewStore } from "@/lib/listViewStore";

import type { OpenGamePreview } from "../hooks/useGamePreviewDrawer";
import IGDBImageSize, { getIGDBImageURL } from "../utils/IGDBIntegration";
import { createCompanyGameColumns } from "./companyGameColumns";

interface CompanyGamesListProps {
  games: CompanyGame[];
  /** Height of the grid, which scrolls inside its section. */
  gridHeight: React.CSSProperties["height"];
  columnCount?: number;
  onPreview: OpenGamePreview;
}

/** A complete list of games known only by title and cover (a company's games, related games), as covers or a table. */
export function CompanyGamesList({
  games,
  gridHeight,
  columnCount,
  onPreview,
}: Readonly<CompanyGamesListProps>): React.JSX.Element {
  const renderMode = useListViewStore(state => state.mode);
  const openPreview = React.useCallback((game: CompanyGame) => onPreview(game.id, games), [onPreview, games]);
  const columns = React.useMemo(() => createCompanyGameColumns(openPreview), [openPreview]);

  if (renderMode === "table") {
    return (
      <ClientPaginatedTable rows={games} columns={columns} getRowId={row => String(row.id)} onRowClick={openPreview} />
    );
  }
  return (
    <VirtualGridList
      items={games}
      hasNextPage={false}
      isFetchingNextPage={false}
      fetchNextPage={() => {}}
      columnCount={columnCount}
      style={{ height: gridHeight }}
      renderItem={game => (
        <ItemOverlay
          itemPageUrl={`/game/${game.id}/${game.slug}`}
          onPreview={() => openPreview(game)}
          itemCoverUrl={
            game.cover_image_id ? getIGDBImageURL(game.cover_image_id, IGDBImageSize.COVER_BIG_264_374) : null
          }
          name={game.title}
        />
      )}
    />
  );
}
