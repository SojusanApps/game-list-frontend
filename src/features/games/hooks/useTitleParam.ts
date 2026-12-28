import { useDebouncedValue } from "@mantine/hooks";
import * as React from "react";

import { useUrlState } from "@/hooks/useUrlState";

/** A title search box backed by the `q` URL param, which follows the input once the user stops typing. */
export function useTitleParam() {
  const { search, update } = useUrlState();
  const [titleInput, setTitleInput] = React.useState(typeof search.q === "string" ? search.q : "");
  const [debouncedTitle] = useDebouncedValue(titleInput, 300);
  const title = debouncedTitle.trim() || undefined;

  React.useEffect(() => {
    if (title !== (search.q as string | undefined)) update({ q: title });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the debounced input should drive the URL
  }, [title]);

  return { titleInput, setTitleInput, title };
}
