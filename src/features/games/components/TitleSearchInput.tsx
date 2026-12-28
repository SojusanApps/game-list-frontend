import { ActionIcon, TextInput } from "@mantine/core";
import { IconSearch, IconX } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { TOOLBAR_INPUT_STYLES } from "../utils/toolbarStyles";

interface TitleSearchInputProps {
  value: string;
  onChange: (title: string) => void;
}

/** The title search of a toolbar above a list of games. */
export function TitleSearchInput({ value, onChange }: Readonly<TitleSearchInputProps>): React.JSX.Element {
  const { t } = useTranslation("games");
  return (
    <TextInput
      style={{ flex: "1 1 240px" }}
      placeholder={t("filter.titlePlaceholder")}
      aria-label={t("filter.titlePlaceholder")}
      value={value}
      onChange={e => onChange(e.currentTarget.value)}
      leftSection={<IconSearch size={18} color="var(--color-text-400)" />}
      rightSection={
        value ? (
          <ActionIcon
            variant="subtle"
            color="gray"
            size="sm"
            aria-label={t("searchBar.clear")}
            onClick={() => onChange("")}
          >
            <IconX size={16} />
          </ActionIcon>
        ) : null
      }
      styles={TOOLBAR_INPUT_STYLES}
    />
  );
}
