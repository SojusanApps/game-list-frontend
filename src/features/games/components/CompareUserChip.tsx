import { Box, Text } from "@mantine/core";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

import { UserDetail } from "@/client";
import { TruncatedText } from "@/components/ui/TruncatedText";
import { UserAvatar } from "@/components/ui/UserAvatar";

import styles from "./CompareUserChip.module.css";

interface CompareUserChipProps {
  userDetails: UserDetail;
}

export function CompareUserChip({ userDetails }: Readonly<CompareUserChipProps>) {
  const { t } = useTranslation();
  return (
    <Link
      to={"/profile/$id/$slug"}
      params={{ id: String(userDetails.id), slug: userDetails.slug ?? "" }}
      className={styles.chip}
    >
      <Box className={styles.avatarWrapper}>
        <UserAvatar name={userDetails.username} src={userDetails.gravatar_url} size="fill" />
      </Box>
      <TruncatedText className={styles.username}>{userDetails.username}</TruncatedText>
    </Link>
  );
}
