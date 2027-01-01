import { Anchor, Group, Text, UnstyledButton } from "@mantine/core";
import { IconExternalLink, IconPhotoOff, IconPlayerPlayFilled } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Game, GameVideo } from "@/client";
import { SafeImage } from "@/components/ui/SafeImage";
import { cn } from "@/utils/cn";
import { getImageAttemptUrl, preloadImage } from "@/utils/imageLoading";
import { fireAndForget } from "@/utils/promiseUtils";

import { isGameplayVideo, sortVideosByGameplay } from "../utils/gameVideos";
import IGDBImageSize, { getIGDBImageURL } from "../utils/IGDBIntegration";
import { getYouTubeEmbedURL, getYouTubeGameplaySearchURL, getYouTubeThumbnailURL } from "../utils/youtube";

import styles from "./GamePreviewMedia.module.css";

type MediaItem =
  | { kind: "video"; key: string; video: GameVideo }
  | { kind: "screenshot"; key: string; screenshot: string; position: number };

/** How many items on each side of the selected one are fetched ahead of time; about as many as the strip shows at once. */
const PRELOAD_RADIUS = 5;

const getStageURL = (screenshot: string) => getIGDBImageURL(screenshot, IGDBImageSize.SCREENSHOT_BIG_889_500);
const getThumbnailURL = (screenshot: string) => getIGDBImageURL(screenshot, IGDBImageSize.LOGO_MED_284_160);

const preloadItem = (item?: MediaItem) => {
  if (item?.kind === "screenshot") fireAndForget(preloadImage(getStageURL(item.screenshot)));
};

/** The best video, then the screenshots, then the other videos, so a long list of trailers can't bury the screenshots. */
function buildMedia(game: Game): MediaItem[] {
  const videos = sortVideosByGameplay(game.videos).map((video, index): MediaItem => ({
    kind: "video",
    key: `video-${index}-${video.video_id}`,
    video,
  }));
  const screenshots = (game.screenshots ?? []).map((screenshot, index): MediaItem => ({
    kind: "screenshot",
    key: `screenshot-${index}-${screenshot}`,
    screenshot,
    position: index + 1,
  }));
  return [...videos.slice(0, 1), ...screenshots, ...videos.slice(1)];
}

interface GamePreviewMediaProps {
  game: Game;
  onEnlargeScreenshot: (screenshot: string) => void;
}

/**
 * One large video or screenshot with thumbnails of the rest below it. Nothing but thumbnails is loaded from YouTube
 * until the user plays a video, as the privacy policy says.
 */
export function GamePreviewMedia({ game, onEnlargeScreenshot }: Readonly<GamePreviewMediaProps>): React.JSX.Element {
  const { t } = useTranslation("games");
  const media = React.useMemo(() => buildMedia(game), [game]);
  const [selectedKey, setSelectedKey] = React.useState<string>();
  const [isPlaying, setIsPlaying] = React.useState(false);

  const selected = media.find(item => item.key === selectedKey) ?? media[0];
  const selectedIndex = selected ? media.indexOf(selected) : -1;

  // Nearest first, so that going through the screenshots one by one never waits for the next one.
  React.useEffect(() => {
    for (let offset = 1; offset <= PRELOAD_RADIUS; offset++) {
      preloadItem(media[selectedIndex + offset]);
      preloadItem(media[selectedIndex - offset]);
    }
  }, [media, selectedIndex]);

  const videoName = (video: GameVideo) => video.name || t("preview.unnamedVideo");

  // Choosing a video in the strip is already a request to watch it, so it starts without a second click.
  const select = (item: MediaItem) => {
    setSelectedKey(item.key);
    setIsPlaying(item.kind === "video");
  };

  const renderStage = () => {
    if (!selected) {
      return (
        <div className={styles.empty}>
          <IconPhotoOff size={32} aria-hidden />
          <Text fz="sm">{t("preview.noMedia")}</Text>
        </div>
      );
    }
    if (selected.kind === "screenshot") {
      return (
        <UnstyledButton
          className={styles.stageButton}
          onClick={() => onEnlargeScreenshot(selected.screenshot)}
          aria-label={t("preview.enlargeScreenshot", { index: selected.position })}
        >
          {/* The thumbnail is already here from the strip, so it stands in until the large image comes. */}
          <img
            className={styles.placeholder}
            src={getImageAttemptUrl(getThumbnailURL(selected.screenshot), 0)}
            alt=""
            aria-hidden
          />
          <SafeImage
            key={selected.key}
            className={styles.image}
            loader={<></>}
            src={getStageURL(selected.screenshot)}
            alt={t("screenshot.alt", { title: game.title, index: selected.position })}
          />
        </UnstyledButton>
      );
    }
    const { video } = selected;
    if (isPlaying) {
      return (
        <iframe
          key={video.video_id}
          className={styles.player}
          src={getYouTubeEmbedURL(video.video_id)}
          title={t("video.playerTitle", { name: videoName(video) })}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      );
    }
    return (
      <UnstyledButton
        className={styles.stageButton}
        onClick={() => setIsPlaying(true)}
        aria-label={t("video.playAria", { name: videoName(video) })}
      >
        <SafeImage className={styles.image} src={getYouTubeThumbnailURL(video.video_id)} alt="" />
        <span className={cn(styles.playBadge, styles.large)}>
          <IconPlayerPlayFilled size={32} aria-hidden />
        </span>
      </UnstyledButton>
    );
  };

  const caption =
    selected?.kind === "screenshot"
      ? t("preview.screenshotPosition", { current: selected.position, total: game.screenshots?.length ?? 0 })
      : selected && videoName(selected.video);

  return (
    <div>
      <div className={styles.stage}>{renderStage()}</div>

      <Group justify="space-between" gap={8} mt={8}>
        <Text fz="sm" fw={600} c="var(--color-text-700)" aria-live="polite">
          {caption}
        </Text>
        {!game.videos.some(isGameplayVideo) && (
          <Anchor
            href={getYouTubeGameplaySearchURL(game.title)}
            target="_blank"
            rel="noopener noreferrer"
            fz="sm"
            fw={600}
            c="var(--color-link)"
            className={styles.searchLink}
          >
            {t("preview.searchGameplay")}
            <IconExternalLink size={14} aria-hidden />
          </Anchor>
        )}
      </Group>

      {media.length > 1 && (
        <ul className={styles.strip} aria-label={t("preview.media")}>
          {media.map(item => (
            <li key={item.key}>
              <UnstyledButton
                className={styles.thumbnail}
                aria-current={item.key === selected?.key || undefined}
                aria-label={
                  item.kind === "video"
                    ? t("video.playAria", { name: videoName(item.video) })
                    : t("preview.showScreenshot", { index: item.position })
                }
                onClick={() => select(item)}
                // For screenshots further along the strip than the ones fetched ahead.
                onPointerEnter={() => preloadItem(item)}
                onFocus={() => preloadItem(item)}
              >
                <SafeImage
                  className={styles.image}
                  loading="lazy"
                  alt=""
                  src={
                    item.kind === "video"
                      ? getYouTubeThumbnailURL(item.video.video_id)
                      : getThumbnailURL(item.screenshot)
                  }
                />
                {item.kind === "video" && (
                  <span className={styles.playBadge}>
                    <IconPlayerPlayFilled size={14} aria-hidden />
                  </span>
                )}
              </UnstyledButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
