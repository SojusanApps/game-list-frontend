import * as React from "react";

/**
 * Click handler for a link whose plain click opens a preview or another window on the same page. Clicks with a modifier
 * key keep their usual meaning (new tab, new window, download), because the link still points at the full page.
 */
export function handlePreviewClick(event: React.MouseEvent, onPreview: () => void): void {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  onPreview();
}
