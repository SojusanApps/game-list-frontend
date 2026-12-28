import { Badge, Tooltip } from "@mantine/core";
import { IconDeviceGamepad2Filled } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

/** Icon-only "Owned" marker for an `ItemOverlay` card's `markers`. */
export function OwnedBadge() {
  const { t } = useTranslation("games");

  return (
    <Tooltip label={t("gameList.table.owned")} withArrow>
      <Badge
        variant="filled"
        color="green"
        size="lg"
        p={6}
        aria-label={t("gameList.table.owned")}
        style={{ boxShadow: "0 2px 4px rgba(0,0,0,0.3)" }}
      >
        <IconDeviceGamepad2Filled size={14} aria-hidden />
      </Badge>
    </Tooltip>
  );
}
