import * as React from "react";

/** Distance before the end of the list at which the next page is requested. */
const ROOT_MARGIN = "300px";

/** Ref for an empty element at the end of a list; `onLoadMore` runs whenever it comes into view while `enabled`. */
export function useLoadMoreRef(onLoadMore: () => void, enabled: boolean): React.RefCallback<HTMLElement> {
  return React.useCallback(
    (element: HTMLElement | null) => {
      if (!element || !enabled) {
        return;
      }
      const observer = new IntersectionObserver(
        entries => {
          if (entries.some(entry => entry.isIntersecting)) onLoadMore();
        },
        { rootMargin: ROOT_MARGIN },
      );
      observer.observe(element);
      return () => observer.disconnect();
    },
    [onLoadMore, enabled],
  );
}
