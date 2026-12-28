import { Box, Stack, Title, Text } from "@mantine/core";
import { IconTrophy } from "@tabler/icons-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { GameListLinkButton } from "./GameListLinkButton";

import styles from "./SuccessStep.module.css";

interface SuccessStepProps {
  importedCount: number;
  /** Matched games that were on the list already; they only got the store added to "owned on". */
  alreadyAddedCount: number;
}

/** The final "import successful" card with a link back to the user's game list. */
export const SuccessStep = ({ importedCount, alreadyAddedCount }: SuccessStepProps) => {
  const { t } = useTranslation("games");
  return (
    <Box className={styles.card}>
      <Stack align="center" gap={24} className={styles.successCard}>
        <div className={styles.successIcon}>
          <IconTrophy size={64} stroke={1.5} />
        </div>
        <Title order={2} fw={800} c="var(--color-text-900)">
          {t("import.successTitle")}
        </Title>
        <Text ta="center" c="dimmed" fz="lg">
          {importedCount > 0 ? t("import.successMessage", { count: importedCount }) : t("import.successNone")}
        </Text>
        {importedCount > 0 && (
          <Text ta="center" c="dimmed">
            {t("import.successPtpNote")}
          </Text>
        )}
        {alreadyAddedCount > 0 && (
          <Text ta="center" c="dimmed">
            {t("import.successAlreadyAdded", { count: alreadyAddedCount })}
          </Text>
        )}
        <GameListLinkButton />
      </Stack>
    </Box>
  );
};
