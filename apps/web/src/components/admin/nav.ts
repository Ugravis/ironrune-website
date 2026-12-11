import {
  ActivityIcon,
  ScrollTextIcon,
  FlameIcon,
  Gamepad2Icon,
  LayoutDashboardIcon,
  MessageSquareWarningIcon,
  type LucideIcon,
  SlidersHorizontalIcon,
  ToggleRightIcon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react";

export type AdminNavKey = "overview" | "traffic" | "games" | "heatmaps" | "moderation" | "switches" | "balancing" | "team" | "audit" | "account";
export type AdminNavGroup = "groupAnalytics" | "groupGame" | "groupCommunity" | "groupSettings";

export interface AdminNavItem {
  key: AdminNavKey;
  href: string;
  icon: LucideIcon;
}

/** Sidebar sections, in display order. Labels come from `Admin.nav`. */
export const ADMIN_NAV: { group: AdminNavGroup; items: AdminNavItem[] }[] = [
  {
    group: "groupAnalytics",
    items: [
      { key: "overview", href: "/admin", icon: LayoutDashboardIcon },
      { key: "traffic", href: "/admin/traffic", icon: ActivityIcon },
    ],
  },
  {
    group: "groupGame",
    items: [
      { key: "games", href: "/admin/games", icon: Gamepad2Icon },
      { key: "heatmaps", href: "/admin/heatmaps", icon: FlameIcon },
      { key: "switches", href: "/admin/switches", icon: ToggleRightIcon },
      { key: "balancing", href: "/admin/balancing", icon: SlidersHorizontalIcon },
    ],
  },
  { group: "groupCommunity", items: [{ key: "moderation", href: "/admin/moderation", icon: MessageSquareWarningIcon }] },
  {
    group: "groupSettings",
    items: [
      { key: "team", href: "/admin/team", icon: UsersIcon },
      { key: "audit", href: "/admin/audit", icon: ScrollTextIcon },
      { key: "account", href: "/admin/account", icon: UserRoundIcon },
    ],
  },
];
