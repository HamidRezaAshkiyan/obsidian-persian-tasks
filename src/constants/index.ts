import type { PluginConfig, SocialLink } from "../types";

export const CALENDAR_PLUGIN_ID = "persian-calendar";
export const TASKS_PLUGIN_ID = "obsidian-tasks-plugin";

/** Minimum Obsidian Tasks version exposing apiV1.executeToggleTaskDoneCommand(). */
export const MIN_TASKS_TOGGLE_VERSION = "7.2.0";

/** Minimum Obsidian Tasks version exposing apiV1.queryTasks(). */
export const MIN_TASKS_QUERY_VERSION = "8.7.0";

/** Active sidebar view ID (preserved for layout compatibility). */
export const SIDEBAR_VIEW_TYPE = "persian-tasks-day";

/** Legacy dashboard view ID removed in the sidebar-only refactor; detached on load. */
export const LEGACY_DASHBOARD_VIEW_TYPE = "persian-tasks-agenda";

export const INDEX_DEBOUNCE_MS = 80;
export const SEARCH_DEBOUNCE_MS = 140;
export const DAY_CHECK_INTERVAL_MS = 10_000;

export const DEFAULT_WEEK_CALCULATION = "jalali-first-week-start";

export const WEEK_CALCULATIONS = [
  "jalali-first-week-start",
  "jalali-first-day-of-year",
  "gregorian-first-week-start",
  "gregorian-first-day-of-year",
] as const;

/** Classic Lucide icons bundled with Obsidian 1.6+. */
export const GROUP_ICONS: Record<"open" | "completed", string> = {
  open: "circle-dot",
  completed: "check-circle-2",
};

/** Maximum nesting levels given full guide width before tightening for narrow sidebars. */
export const MAX_FULL_INDENT_DEPTH = 3;

export const DEFAULT_SOCIAL_LINKS: SocialLink[] = [
  {
    href: "https://github.com/HamidRezaAshkiyan/obsidian-persian-tasks",
    title: "links.github",
    icon: "github",
  },
  {
    href: "https://karfekr.ir",
    title: "links.website",
    icon: "brain",
  },
  {
    href: "https://t.me/karfekr",
    title: "links.channel",
    icon: "send",
  },
  {
    href: "https://t.me/ObsidianFarsi",
    title: "links.group",
    icon: "message-circle",
  },
];

export function createDefaultConfig(): PluginConfig {
  return {
    profiles: [],
    active: 0,
    fa:
      typeof navigator !== "undefined" &&
      navigator.language?.toLowerCase().startsWith("fa") === true,
  };
}
