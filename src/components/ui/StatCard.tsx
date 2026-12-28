import { Stack, Text } from "@mantine/core";
import * as React from "react";

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  /** Small line under the value (e.g. "120 ratings"). */
  caption?: React.ReactNode;
  /** Tiles are neutral; only a score may take the colours of its rating. */
  colors?: { background: string; text: string; border: string };
}

/** A big-number tile: small label, large value, optional caption. */
export function StatCard({ label, value, caption, colors }: Readonly<StatCardProps>) {
  const background = colors?.background ?? "var(--color-background-100)";
  const text = colors?.text ?? "var(--color-text-500)";
  const border = colors?.border ?? "var(--color-background-300)";
  const valueColor = colors?.text ?? "var(--color-text-900)";
  return (
    <Stack
      align="center"
      justify="center"
      p="lg"
      style={{
        background,
        borderRadius: "var(--mantine-radius-lg)",
        border: `1px solid ${border}`,
        boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
      }}
    >
      <Text fz="xs" fw={700} c={text} style={{ letterSpacing: "0.04em", marginBottom: "8px" }}>
        {label}
      </Text>
      <Text fz={36} fw={900} c={valueColor}>
        {value}
      </Text>
      {caption && (
        <Text fz="xs" c={text} fw={600} mt={4}>
          {caption}
        </Text>
      )}
    </Stack>
  );
}
