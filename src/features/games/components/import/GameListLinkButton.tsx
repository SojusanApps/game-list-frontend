import { IconCheck } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/Button";
import { useCurrentUserId } from "@/features/auth";
import { useGetUserDetails } from "@/features/users/hooks/userQueries";

/** The way out of a finished import: a link to the signed-in user's game list. */
export const GameListLinkButton = () => {
  const { t } = useTranslation("games");
  const currentUserId = useCurrentUserId();
  const { data: userDetails } = useGetUserDetails(currentUserId || undefined);

  if (!currentUserId) {
    return null;
  }
  const id = currentUserId.toString();
  return (
    <Link to="/game-list/$id/$slug" params={{ id, slug: userDetails?.slug || id }}>
      <Button component="span" leftSection={<IconCheck size={16} />}>
        {t("import.backButton")}
      </Button>
    </Link>
  );
};
