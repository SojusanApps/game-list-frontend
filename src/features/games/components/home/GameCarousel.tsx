import { Carousel } from "@mantine/carousel";
import { SimpleGrid, Skeleton } from "@mantine/core";
import * as React from "react";
import { useTranslation } from "react-i18next";

import styles from "./GameCarousel.module.css";

const VISIBLE_SLIDES = 7;
const MAX_SLIDES = 14;

interface GameCarouselProps<T> {
  items: readonly T[] | undefined;
  isLoading: boolean;
  getKey: (item: T) => number;
  /** Renders one card; it should fill the slide's width. `shown` are all the items of the row. */
  renderItem: (item: T, shown: readonly T[]) => React.ReactNode;
}

/** One row of game cards on the home page, with skeletons while it loads. */
export function GameCarousel<T>({
  items,
  isLoading,
  getKey,
  renderItem,
}: Readonly<GameCarouselProps<T>>): React.JSX.Element {
  const { t } = useTranslation("games");

  if (isLoading) {
    return (
      <SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 5, xl: 7 }} spacing="md">
        {Array.from({ length: VISIBLE_SLIDES }).map((_, i) => {
          const skeletonKey = `game-skeleton-${i}`;
          return <Skeleton key={skeletonKey} style={{ aspectRatio: "264/374", width: "100%", borderRadius: 12 }} />;
        })}
      </SimpleGrid>
    );
  }

  const slides = items?.slice(0, MAX_SLIDES) ?? [];

  return (
    <Carousel
      // Looping a row that already fits on the screen would repeat its few cards.
      emblaOptions={{ loop: slides.length > VISIBLE_SLIDES, align: "start", slidesToScroll: 1 }}
      slideSize={{ base: "50%", sm: "33.333%", md: "25%", lg: "20%", xl: "14.285%" }}
      slideGap="md"
      previousControlProps={{ "aria-label": t("home.carouselPrevious") }}
      nextControlProps={{ "aria-label": t("home.carouselNext") }}
      classNames={{ control: styles.control }}
      styles={{
        viewport: { overflowY: "visible", overflowX: "clip", padding: "0 16px" },
        container: { zIndex: 2 },
      }}
    >
      {slides.map(item => (
        <Carousel.Slide key={getKey(item)} className={styles.slide}>
          {renderItem(item, slides)}
        </Carousel.Slide>
      ))}
    </Carousel>
  );
}
