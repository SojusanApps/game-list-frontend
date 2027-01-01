/** URLs the browser has already fetched; they come from its cache when shown. */
const loadedUrls = new Set<string>();

export const isImageLoaded = (url: string): boolean => loadedUrls.has(url);

export const markImageLoaded = (url: string): void => {
  loadedUrls.add(url);
};

/** Fetches an image ahead of time, so that it shows at once later. Does nothing for one that is already fetched. */
export function preloadImage(url: string, onDone?: () => void): void {
  if (!url || loadedUrls.has(url)) return;
  const img = new Image();
  img.addEventListener(
    "load",
    () => {
      loadedUrls.add(url);
      onDone?.();
    },
    { once: true },
  );
  img.src = url;
}
