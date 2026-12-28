import type { MouseEvent } from "react";
import { describe, expect, it, vi } from "vitest";

import { handlePreviewClick } from "@/utils/previewClick";

const click = (modifiers: Partial<MouseEvent> = {}) =>
  ({
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    preventDefault: vi.fn<() => void>(),
    ...modifiers,
  }) as unknown as MouseEvent;

describe("handlePreviewClick", () => {
  it("opens the preview instead of the link on a plain click", () => {
    const event = click();
    const onPreview = vi.fn<() => void>();
    handlePreviewClick(event, onPreview);
    expect(event.preventDefault).toHaveBeenCalledOnce();
    expect(onPreview).toHaveBeenCalledOnce();
  });

  it.each(["ctrlKey", "metaKey", "shiftKey", "altKey"])("leaves a click with %s to the browser", key => {
    const event = click({ [key]: true });
    const onPreview = vi.fn<() => void>();
    handlePreviewClick(event, onPreview);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(onPreview).not.toHaveBeenCalled();
  });
});
