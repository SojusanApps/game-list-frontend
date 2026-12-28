import * as React from "react";

/**
 * Distance from the top of the page to the element, for lists virtualized against the window. Anything above the
 * list can change height (filter chips, a wrapped heading), which changes the height of the body, so that is what
 * gets observed.
 */
export function useScrollMargin(ref: React.RefObject<HTMLElement | null>): number {
  const [scrollMargin, setScrollMargin] = React.useState(0);
  React.useLayoutEffect(() => {
    const measure = () => {
      if (ref.current) setScrollMargin(ref.current.getBoundingClientRect().top + window.scrollY);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [ref]);
  return scrollMargin;
}
