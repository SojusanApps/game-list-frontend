import * as React from "react";
import { useTranslation } from "react-i18next";

import { getAvatarColor, getInitials, withBlankFallback } from "@/utils/avatarUtils";
import { cn } from "@/utils/cn";

import styles from "./UserAvatar.module.css";

interface UserAvatarProps {
  name?: string | null;
  src?: string | null;
  /** Diameter in px, or `fill` for a square that fills its container. */
  size: number | "fill";
  className?: string;
}

/** A user's picture over their initials, so users without a picture can still be told apart. */
export function UserAvatar({ name, src, size, className }: Readonly<UserAvatarProps>): React.JSX.Element {
  const { t } = useTranslation();
  const url = withBlankFallback(src);
  const [failedUrl, setFailedUrl] = React.useState<string>();
  return (
    <span
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- initials and picture together form one image
      role="img"
      aria-label={name ? t("userAvatarAltNamed", { name }) : t("userAvatarAlt")}
      className={cn(styles.avatar, className)}
      style={{
        ...(size === "fill"
          ? { width: "100%", verticalAlign: "top", height: "100%", borderRadius: 0, containerType: "inline-size" }
          : { width: size, height: size, fontSize: size * 0.4 }),
        background: getAvatarColor(name),
      }}
    >
      <span aria-hidden style={size === "fill" ? { fontSize: "40cqi" } : undefined}>
        {getInitials(name)}
      </span>
      {url && url !== failedUrl && <img src={url} alt="" className={styles.image} onError={() => setFailedUrl(url)} />}
    </span>
  );
}
