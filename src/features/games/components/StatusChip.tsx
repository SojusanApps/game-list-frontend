import * as React from "react";

import { cn } from "@/utils/cn";

import { getStatusConfig } from "../utils/statusConfig";
import { StatusIcon } from "../utils/StatusIcon";

import styles from "./StatusChip.module.css";

interface StatusChipProps {
  status: string;
  className?: string;
  /** Extra content after the label, e.g. a chevron when the chip opens a menu. */
  children?: React.ReactNode;
}

/** A Game List Status as a small coloured label with its icon. Renders nothing for an unknown status. */
export function StatusChip({ status, className, children }: Readonly<StatusChipProps>): React.JSX.Element | null {
  const config = getStatusConfig(status);
  if (!config) {
    return null;
  }
  return (
    <span className={cn(styles.chip, className)} style={config.badgeStyle}>
      <StatusIcon status={status} size={14} stroke={2} aria-hidden style={{ flexShrink: 0 }} />
      <span className={styles.label}>{config.label}</span>
      {children}
    </span>
  );
}
