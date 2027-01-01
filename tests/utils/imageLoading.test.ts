import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { canRetryImage, getImageAttemptUrl, isImageLoaded, preloadImage } from "@/utils/imageLoading";

/** Addresses asked for, in order. */
let requested: string[] = [];
let failing: (url: string) => boolean = () => false;

class FakeImage extends EventTarget {
  set src(url: string) {
    requested.push(url);
    queueMicrotask(() => this.dispatchEvent(new Event(failing(url) ? "error" : "load")));
  }
}

beforeEach(() => {
  requested = [];
  failing = () => false;
  vi.useFakeTimers();
  vi.stubGlobal("Image", FakeImage);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function preload(url: string) {
  const promise = preloadImage(url);
  await vi.runAllTimersAsync();
  await promise;
}

describe("preloadImage", () => {
  it("fetches an image once", async () => {
    const url = "https://example.test/once.webp";
    await Promise.all([preload(url), preload(url)]);
    await preload(url);
    expect(requested).toEqual([url]);
    expect(isImageLoaded(url)).toBe(true);
  });

  it("asks again under another address after an error and remembers the one that worked", async () => {
    const url = "https://example.test/flaky.webp";
    failing = requestedUrl => requestedUrl === url;
    await preload(url);
    expect(requested).toEqual([url, `${url}?retry=1`]);
    expect(isImageLoaded(url)).toBe(true);
    expect(getImageAttemptUrl(url, 0)).toBe(`${url}?retry=1`);
  });

  it("gives up on an image that keeps failing", async () => {
    const url = "https://example.test/gone.webp";
    failing = () => true;
    await preload(url);
    expect(requested).toHaveLength(4);
    expect(isImageLoaded(url)).toBe(false);
    expect(getImageAttemptUrl(url, 0)).toBe(url);
  });
});

describe("image retry addresses", () => {
  it("keeps the query an address already has", () => {
    expect(getImageAttemptUrl("https://example.test/a.png?s=80", 2)).toBe("https://example.test/a.png?s=80&retry=2");
  });

  it("does not retry images that are not from the network", () => {
    expect(canRetryImage("data:image/png;base64,AAAA", 0)).toBe(false);
    expect(canRetryImage("https://example.test/a.png", 0)).toBe(true);
  });
});
