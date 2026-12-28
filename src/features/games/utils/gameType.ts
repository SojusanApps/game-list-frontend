import i18n from "@/lib/i18n";

const MAIN_GAME = "Main Game";

/** Translation keys for the type names the API sends, which are always in English. */
const GAME_TYPE_KEYS = {
  [MAIN_GAME]: "mainGame",
  DLC: "dlc",
  Expansion: "expansion",
  Bundle: "bundle",
  "Standalone Expansion": "standaloneExpansion",
  Mod: "mod",
  Episode: "episode",
  Season: "season",
  Remake: "remake",
  Remaster: "remaster",
  "Expanded Game": "expandedGame",
  Port: "port",
  Fork: "fork",
  "Pack / Addon": "pack",
  Update: "update",
} as const;

/** The type's name in the interface language; an unknown type is returned as the API sent it. */
export function translateGameType(type: string): string {
  const key = GAME_TYPE_KEYS[type as keyof typeof GAME_TYPE_KEYS];
  return key ? i18n.t(`games:gameType.${key}`) : type;
}

/** Label for a game that is not a regular main game (DLC, bundle, …); null when there is nothing worth pointing out. */
export function getGameTypeBadge(type: string | null | undefined): string | null {
  return !type || type === MAIN_GAME ? null : translateGameType(type);
}
