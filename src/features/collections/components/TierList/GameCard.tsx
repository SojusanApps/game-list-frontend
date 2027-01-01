import { Box, Group, Text, Menu, ActionIcon, Popover } from "@mantine/core";
import { IconPencil, IconX, IconQuestionMark, IconInfoCircle, IconDotsVertical } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import * as React from "react";
import { useTranslation } from "react-i18next";

import type { GameList, User } from "@/client";
import { TargetTypeEnum } from "@/client";
import { SafeImage } from "@/components/ui/SafeImage";
import { TruncatedText } from "@/components/ui/TruncatedText";
import { CardStatusControl } from "@/features/games/components/CardStatusControl";
import IGDBImageSize, { getIGDBImageURL } from "@/features/games/utils/IGDBIntegration";
import { ReportButton } from "@/features/moderation/components/ReportButton";
import { WarnAndRemoveButton } from "@/features/moderation/components/WarnAndRemoveButton";
import { cn } from "@/utils/cn";
import { handlePreviewClick } from "@/utils/previewClick";

import { TIERS, UNASSIGNED_TIER } from "../../utils/tiers";
import { EditDescriptionModal } from "./EditDescriptionModal";

import cardStyles from "./GameCard.module.css";

interface GameCardProps {
  collectionItemId: number;
  addedBy: User;
  gameId: number;
  gameSlug: string;
  title: string;
  coverImageId?: string | null;
  className?: string;
  description?: string;
  isOwner?: boolean;
  onRemove?: () => void;
  onDescriptionChange?: (description: string) => void;
  onMoveToTier?: (tierId: string) => void;
  currentTier?: string;
  /** The viewer's list entry for this game; null when it is not on their list, undefined while not known. */
  myEntry?: GameList | null;
  onEditEntry: (gameId: number) => void;
  onPreview: () => void;
}

export const GameCard = (props: GameCardProps) => {
  const {
    collectionItemId,
    addedBy,
    gameId,
    gameSlug,
    title,
    coverImageId,
    className,
    description,
    isOwner,
    onRemove,
    onDescriptionChange,
    onMoveToTier,
    currentTier,
    myEntry,
    onEditEntry,
    onPreview,
  } = props;
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const { t } = useTranslation("collections");

  const linkProps = {
    to: `/game/${gameId}/${gameSlug}`,
    "aria-haspopup": "dialog" as const,
    onClick: (event: React.MouseEvent) => handlePreviewClick(event, onPreview),
  };

  const handleSaveDescription = (newDescription: string) => {
    onDescriptionChange?.(newDescription);
  };

  return (
    <>
      <Box
        className={cn(cardStyles.tierGameCard, className)}
        style={{ width: "100%", maxWidth: 140, aspectRatio: "3/4" }}
      >
        <Link
          {...linkProps}
          className={cn(cardStyles.tierGameCardBorder, isOwner && cardStyles.draggable)}
          aria-label={title}
          // Dragging the link would drag its address instead of the card.
          draggable={false}
        >
          <SafeImage
            src={getIGDBImageURL(coverImageId ?? "", IGDBImageSize.COVER_BIG_264_374)}
            alt={title}
            style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none", borderRadius: "12px" }}
          />
          <Box className={cn(cardStyles.tierGameCardOverlay, myEntry && cardStyles.withStatus)}>
            <TruncatedText
              span
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: "white",
                WebkitLineClamp: 2,
                overflow: "hidden",
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                lineHeight: 1.1,
                textShadow: "0 2px 4px rgba(0,0,0,0.8)",
              }}
            >
              {title}
            </TruncatedText>
          </Box>
        </Link>

        {myEntry !== undefined && (
          <CardStatusControl
            variant="mini"
            gameId={gameId}
            title={title}
            entry={myEntry}
            onEdit={myEntry ? () => onEditEntry(gameId) : undefined}
          />
        )}

        {/* Description Icon - Top Left */}
        {description && (
          <Box style={{ position: "absolute", top: 4, left: 4, zIndex: 30 }}>
            <Popover
              position="right"
              width={250}
              withArrow
              shadow="md"
              // The report window lives in the popover, and a click in that window closes the popover.
              keepMounted
              keepMountedMode="display-none"
            >
              <Popover.Target>
                <ActionIcon
                  variant="filled"
                  radius="xl"
                  size="md"
                  aria-label={t("tierList.viewNote")}
                  style={{ boxShadow: "0 4px 6px rgba(0,0,0,0.3)" }}
                >
                  <IconQuestionMark style={{ width: 14, height: 14 }} stroke={3} />
                </ActionIcon>
              </Popover.Target>
              <Popover.Dropdown>
                <Text size="sm" style={{ overflowWrap: "anywhere" }}>
                  {description}
                </Text>
                {!isOwner && (
                  <Group gap={4} justify="flex-end">
                    <ReportButton
                      targetType={TargetTypeEnum.COLLECTION_ITEM_NOTE}
                      targetId={collectionItemId}
                      ownerId={addedBy.id}
                      ownerUsername={addedBy.username}
                    />
                    <WarnAndRemoveButton
                      targetType={TargetTypeEnum.COLLECTION_ITEM_NOTE}
                      targetId={collectionItemId}
                      ownerId={addedBy.id}
                      ownerUsername={addedBy.username}
                    />
                  </Group>
                )}
              </Popover.Dropdown>
            </Popover>
          </Box>
        )}

        {/* Action menu */}
        <Box className={cardStyles.tierGameCardActions}>
          <Menu shadow="md" width={220} position="bottom-end">
            <Menu.Target>
              <ActionIcon
                variant="filled"
                color="dark"
                radius="xl"
                size={28}
                aria-label={isOwner ? t("tierList.moveGameToTier", { title }) : t("tierList.moreActions")}
                style={{ boxShadow: "0 4px 6px rgba(0, 0, 0, 0.3)" }}
              >
                <IconDotsVertical size={16} />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              {/* First and as letters in one row, because it is what this menu is mostly opened for. */}
              {isOwner && onMoveToTier && (
                <>
                  <Menu.Label>{t("tierList.moveToTier")}</Menu.Label>
                  <Box className={cardStyles.tierChoices}>
                    {TIERS.filter(tier => tier.id !== (currentTier || UNASSIGNED_TIER)).map(tier => {
                      const name =
                        tier.id === UNASSIGNED_TIER
                          ? t("tierList.unassigned")
                          : t("tierList.tierLabel", { label: tier.label });
                      return (
                        <Menu.Item
                          key={tier.id}
                          className={cardStyles.tierChoice}
                          style={{ background: tier.color }}
                          aria-label={name}
                          title={name}
                          onClick={() => onMoveToTier(tier.id)}
                        >
                          {tier.label}
                        </Menu.Item>
                      );
                    })}
                  </Box>
                  <Menu.Divider />
                </>
              )}
              <Menu.Item leftSection={<IconInfoCircle size={14} />} component={Link} {...linkProps}>
                {t("tierList.viewDetails")}
              </Menu.Item>

              {isOwner && onDescriptionChange && (
                <Menu.Item
                  leftSection={<IconPencil size={14} />}
                  onClick={e => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsModalOpen(true);
                  }}
                >
                  {t("tierList.editDescription")}
                </Menu.Item>
              )}

              {isOwner && onRemove && (
                <>
                  <Menu.Divider />
                  <Menu.Item
                    c="var(--color-danger-text)"
                    leftSection={<IconX size={14} />}
                    onClick={e => {
                      e.preventDefault();
                      e.stopPropagation();
                      onRemove();
                    }}
                  >
                    {t("tierList.remove")}
                  </Menu.Item>
                </>
              )}
            </Menu.Dropdown>
          </Menu>
        </Box>
      </Box>

      {isModalOpen && onDescriptionChange && (
        <EditDescriptionModal
          itemId={collectionItemId}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          initialDescription={description}
          gameName={title}
          onSave={handleSaveDescription}
        />
      )}
    </>
  );
};
