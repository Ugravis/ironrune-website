import { ActivityIcon, LayoutDashboardIcon, type LucideIcon, UsersIcon } from "lucide-react";

export type AdminNavKey = "overview" | "traffic" | "games" | "moderation" | "switches" | "balancing" | "team";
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
  { group: "groupSettings", items: [{ key: "team", href: "/admin/team", icon: UsersIcon }] },
];
