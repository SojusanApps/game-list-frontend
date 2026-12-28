import { Stack, Box, UnstyledButton, Tooltip, VisuallyHidden } from "@mantine/core";
import { IconUserOff } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { ScoreBadge } from "@/features/games/components/ScoreBadge";
import { StatusChip } from "@/features/games/components/StatusChip";
import { getGameTypeBadge } from "@/features/games/utils/gameType";
import { cn } from "@/utils/cn";
import { formatDisplayDate } from "@/utils/dateUtils";
import { handlePreviewClick } from "@/utils/previewClick";
import { hasScore } from "@/utils/ratingUtils";

import { SafeImage } from "./SafeImage";
import { TruncatedText } from "./TruncatedText";

import styles from "./ItemOverlay.module.css";

type ItemOverlayProps = {
  className?: string;
  style?: React.CSSProperties;
  /** Where the card links to. Omit to render a button instead — pair with `onClick`. */
  itemPageUrl?: string;
  /** Click handler used when `itemPageUrl` is omitted (selection-style cards). */
  onClick?: () => void;
  /**
   * For cards with `itemPageUrl`: a plain click calls this (to open a preview or an edit window) instead of opening the
   * page. The card stays a link, so Ctrl/Cmd-click, middle-click and "open in a new tab" still lead to the page.
   */
  onPreview?: () => void;
  /** For selection-style cards: Ctrl/Cmd-click or middle-click opens this URL in a new tab instead of selecting. */
  newTabUrl?: string;
  itemCoverUrl?: string | null;
  /** Shown instead of the cover image, e.g. a user's avatar. */
  coverSlot?: React.ReactNode;
  name: string;
  variant?: "cover" | "logo";
  /** The type name from the API; only shown when the game is not a regular main game. */
  gameType?: string | null;
  releaseDate?: string | null;
  /** Line under the title, replacing the release year. */
  meta?: string | null;
  rating?: number | null;
  status?: string | null;
  showFullReleaseDate?: boolean;
  /** Small markers stacked in the top-left corner, under the score. */
  markers?: React.ReactNode;
  /** Always-visible overlay content that positions itself, e.g. the status control in the top-right corner. */
  actionSlot?: React.ReactNode;
  /** Controls revealed on hover and keyboard focus (always visible on touch) — e.g. quick actions. */
  revealedActionSlot?: React.ReactNode;
  isInactive?: boolean;
};

const openInNewTab = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

function ItemOverlay({
  className,
  style,
  name = "Name Placeholder",
  itemPageUrl,
  onClick,
  onPreview,
  newTabUrl,
  itemCoverUrl,
  coverSlot,
  variant = "cover",
  gameType,
  releaseDate,
  meta,
  rating,
  status,
  showFullReleaseDate = false,
  markers,
  actionSlot,
  revealedActionSlot,
  isInactive = false,
}: Readonly<ItemOverlayProps>): React.JSX.Element {
  const { t } = useTranslation("common"); // also subscribes to language changes so status and type labels re-renders
  const isLogo = variant === "logo";
  const typeBadge = getGameTypeBadge(gameType);

  const releaseDisplay = React.useMemo(() => {
    if (!releaseDate) {
      return null;
    }
    try {
      const date = new Date(releaseDate);
      if (Number.isNaN(date.getTime())) {
        return null;
      }
      return showFullReleaseDate ? formatDisplayDate(date) : date.getFullYear().toString();
    } catch {
      return null;
    }
  }, [releaseDate, showFullReleaseDate]);

  const innerStyle: React.CSSProperties = {
    display: "block",
    width: "100%",
    height: "100%",
    position: "relative",
    overflow: "hidden",
  };

  const content = (
    <>
      {/* Poster Image */}
      <Box
        style={{
          position: "absolute",
          inset: 0,
        }}
      >
        {coverSlot ?? (
          <SafeImage
            containerStyle={{ width: "100%", height: "100%" }}
            src={itemCoverUrl || undefined}
            alt={name}
            loading="lazy"
            objectFit={isLogo ? "contain" : "cover"}
          />
        )}
      </Box>

      {hasScore(rating) && <ScoreBadge score={rating} className={styles.scoreBadge} />}

      {status && (
        <Box className={styles.statusLabel}>
          <StatusChip status={status} />
        </Box>
      )}

      {isInactive && (
        <Tooltip label={t("inactiveUser")} withArrow>
          <Box className={styles.inactiveBadge}>
            <IconUserOff size={14} aria-hidden />
            <VisuallyHidden>{t("inactiveUser")}</VisuallyHidden>
          </Box>
        </Tooltip>
      )}

      {/* Dynamic Info Anchor (Bottom) */}
      <Box
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 10,
          background: "linear-gradient(to top, #000 0%, rgba(0,0,0,0.8) 60%, transparent 100%)",
          padding: "16px",
          paddingTop: "64px",
        }}
      >
        <Stack gap={6}>
          {typeBadge && <span className={styles.typeBadge}>{typeBadge}</span>}
          <TruncatedText
            span
            lineClamp={2}
            style={{
              fontSize: "13px",
              fontWeight: 700,
              lineHeight: 1.2,
              color: "white",
              letterSpacing: "-0.025em",
              textShadow: "0 2px 4px rgba(0,0,0,0.5)",
              // Keeps the end of the title clear of the control revealed in the bottom-right corner.
              paddingRight: revealedActionSlot ? 32 : undefined,
            }}
          >
            {name}
          </TruncatedText>

          {(meta ?? releaseDisplay) && <span className={styles.meta}>{meta ?? releaseDisplay}</span>}
        </Stack>
      </Box>
    </>
  );

  return (
    <Box
      style={{
        aspectRatio: isLogo ? "3/2" : "264/374",
        ...style,
      }}
      className={cn(styles.card, hasScore(rating) && styles.hasScore, className)}
    >
      {itemPageUrl ? (
        <Link
          to={itemPageUrl}
          style={innerStyle}
          aria-haspopup={onPreview && "dialog"}
          onClick={onPreview && (event => handlePreviewClick(event, onPreview))}
        >
          {content}
        </Link>
      ) : (
        <UnstyledButton
          type="button"
          onClick={event => {
            if (newTabUrl && (event.ctrlKey || event.metaKey)) {
              openInNewTab(newTabUrl);
              return;
            }
            onClick?.();
          }}
          // Stops the browser's middle-click autoscroll so the aux click can open the tab.
          onMouseDown={event => newTabUrl && event.button === 1 && event.preventDefault()}
          onAuxClick={event => {
            if (newTabUrl && event.button === 1) {
              event.preventDefault();
              openInNewTab(newTabUrl);
            }
          }}
          style={innerStyle}
        >
          {content}
        </UnstyledButton>
      )}
      {markers && <Box className={cn(styles.markers, hasScore(rating) && styles.belowScore)}>{markers}</Box>}
      {actionSlot}
      {revealedActionSlot && <Box className={styles.revealedActions}>{revealedActionSlot}</Box>}
    </Box>
  );
}

export default ItemOverlay;
