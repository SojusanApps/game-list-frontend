/**
 * IGDB makes an image of a given size when it is first asked for, and now and then answers that first request with an
 * error. Asking again shortly after nearly always works. Each attempt has an address of its own: it makes the browser
 * ask again, and never repeats an error it may have cached, as IGDB marks even its errors as cacheable for a year.
 */
export const IMAGE_RETRY_DELAYS_MS: readonly number[] = [500, 2000, 5000];

/** Addresses that worked for images whose own address failed. */
const workingUrls = new Map<string, string>();
/** Images the browser has already fetched; they come from its cache when shown. */
const loadedUrls = new Set<string>();
const pendingUrls = new Map<string, Promise<void>>();

/** The address to ask for on the given attempt; attempt 0 is the first one. */
export function getImageAttemptUrl(url: string, attempt: number): string {
  if (attempt === 0) return workingUrls.get(url) ?? url;
  return `${url}${url.includes("?") ? "&" : "?"}retry=${attempt}`;
}

/** Whether to ask again after the given attempt failed. Only images from the network can come back. */
export function canRetryImage(url: string, attempt: number): boolean {
  return /^https?:/.test(url) && attempt < IMAGE_RETRY_DELAYS_MS.length;
}

export function markImageLoaded(url: string, attempt = 0): void {
  loadedUrls.add(url);
  if (attempt > 0) workingUrls.set(url, getImageAttemptUrl(url, attempt));
}

export const isImageLoaded = (url: string): boolean => loadedUrls.has(url);

/** Fetches an image ahead of time, so that it shows at once later. Settles when it is fetched or given up on. */
export function preloadImage(url: string): Promise<void> {
  if (!url || loadedUrls.has(url)) return Promise.resolve();
  const pending = pendingUrls.get(url);
  if (pending) return pending;

  const promise = new Promise<void>(resolve => {
    const load = (attempt: number) => {
      const img = new Image();
      img.addEventListener(
        "load",
        () => {
          markImageLoaded(url, attempt);
          resolve();
        },
        { once: true },
      );
      img.addEventListener(
        "error",
        () => {
          if (canRetryImage(url, attempt)) setTimeout(() => load(attempt + 1), IMAGE_RETRY_DELAYS_MS[attempt]);
          else resolve();
        },
        { once: true },
      );
      img.src = getImageAttemptUrl(url, attempt);
    };
    load(0);
  }).finally(() => pendingUrls.delete(url));
  pendingUrls.set(url, promise);
  return promise;
}
