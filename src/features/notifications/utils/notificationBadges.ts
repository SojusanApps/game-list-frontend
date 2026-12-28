import type { TFunction } from "i18next";
import type React from "react";

// Shared by the notifications table and the phone list so a category looks the same in both.

export function getCategoryStyle(category?: string): React.CSSProperties {
  const hue = (() => {
    switch (category?.toLowerCase()) {
      case "system": {
        return "system";
      }
      case "friendship":
      case "znajomość": {
        return "friendship";
      }
      case "game release":
      case "premiera gry": {
        return "gamerelease";
      }
      case "translation":
      case "tłumaczenie": {
        return "translation";
      }
      default: {
        return "default";
      }
    }
  })();

  return {
    background: `var(--color-category-${hue}-bg)`,
    color: `var(--color-category-${hue}-text)`,
    borderColor: `var(--color-category-${hue}-border)`,
  };
}

export function formatText(t: TFunction<"notifications">, text?: string) {
  if (!text) {
    return t("page.unknown");
  }
  return text
    .split("_")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
