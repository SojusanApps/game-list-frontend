import {
  attachClosestEdge,
  extractClosestEdge,
  type Edge,
} from "@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge";
import { getReorderDestinationIndex } from "@atlaskit/pragmatic-drag-and-drop-hitbox/util/get-reorder-destination-index";
import { DropIndicator } from "@atlaskit/pragmatic-drag-and-drop-react-drop-indicator/box";
import { draggable, dropTargetForElements } from "@atlaskit/pragmatic-drag-and-drop/adapter/element-adapter";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/utils/combine";
import { preserveOffsetOnSource } from "@atlaskit/pragmatic-drag-and-drop/utils/preserve-offset-on-source";
import { setCustomNativeDragPreview } from "@atlaskit/pragmatic-drag-and-drop/utils/set-custom-native-drag-preview";
import * as React from "react";

import type { CollectionItem } from "@/client";
import { cn } from "@/utils/cn";

import { RankingRow, type RankingRowProps } from "./RankingRow";

import styles from "./SortableRankingRow.module.css";

/** Marks a dragged element as a row of a ranking. */
export const RANKING_ITEM_TYPE = "ranking-item";

/** The rank the dragged row gets when dropped on the given edge of another row; its own rank when nothing changes. */
const getTargetRank = (draggedRank: number, rowRank: number, edge: Edge | null) =>
  getReorderDestinationIndex({
    startIndex: draggedRank - 1,
    indexOfTarget: rowRank - 1,
    closestEdgeOfTarget: edge,
    axis: "vertical",
  }) + 1;

/** A row of a ranking that can be dragged to another place. */
export function SortableRankingRow(props: Readonly<RankingRowProps>): React.JSX.Element {
  const { item, rank, canDrag, onMove } = props;
  // The drop area includes half of the space on both sides of the row, so there is no dead gap between rows.
  const dropAreaRef = React.useRef<HTMLDivElement>(null);
  const rowRef = React.useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [dropEdge, setDropEdge] = React.useState<Edge | null>(null);

  React.useEffect(() => {
    const element = rowRef.current;
    const dropArea = dropAreaRef.current;
    if (!element || !dropArea || !canDrag) return;

    return combine(
      draggable({
        element,
        getInitialData: () => ({ type: RANKING_ITEM_TYPE, item, rank }),
        onGenerateDragPreview: ({ nativeSetDragImage, location, source }) => {
          setCustomNativeDragPreview({
            render: ({ container }) => {
              const preview = element.cloneNode(true) as HTMLElement;
              preview.className = styles.preview;
              preview.style.width = `${element.offsetWidth}px`;
              container.append(preview);
            },
            nativeSetDragImage,
            getOffset: preserveOffsetOnSource({ element: source.element, input: location.current.input }),
          });
        },
        onDragStart: () => setIsDragging(true),
        onDrop: () => setIsDragging(false),
      }),
      dropTargetForElements({
        element: dropArea,
        canDrop: ({ source }) => source.data.type === RANKING_ITEM_TYPE,
        getData: ({ input }) => attachClosestEdge({}, { element: dropArea, input, allowedEdges: ["top", "bottom"] }),
        onDrag: ({ self, source }) => {
          const edge = extractClosestEdge(self.data);
          const draggedRank = source.data.rank as number;
          setDropEdge(getTargetRank(draggedRank, rank, edge) === draggedRank ? null : edge);
        },
        onDragLeave: () => setDropEdge(null),
        onDrop: ({ self, source }) => {
          setDropEdge(null);
          const draggedRank = source.data.rank as number;
          const toRank = getTargetRank(draggedRank, rank, extractClosestEdge(self.data));
          if (toRank !== draggedRank) onMove(source.data.item as CollectionItem, toRank);
        },
      }),
    );
  }, [item, rank, canDrag, onMove]);

  return (
    <div ref={dropAreaRef} className={styles.dropArea}>
      <div ref={rowRef} className={cn(canDrag && styles.draggable, isDragging && styles.dragging)}>
        <RankingRow {...props} />
      </div>
      {dropEdge && <DropIndicator edge={dropEdge} />}
    </div>
  );
}
