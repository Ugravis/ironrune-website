"use client";

import type { Admin } from "@ironrune/shared";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@ironrune/ui/components/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@ironrune/ui/components/sidebar";
import {
  ChevronsUpDownIcon,
  ExternalLinkIcon,
  KeyRoundIcon,
  LanguagesIcon,
  LogOutIcon,
  MoonIcon,
  ShieldIcon,
  SunIcon,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { withBasePath } from "@/env";
import { routing } from "@/i18n/routing";
import { toggleTheme } from "@/lib/theme";
import { ADMIN_NAV } from "./nav";

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function AccountMenu({ admin }: { admin: Pick<Admin, "name" | "email"> }) {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { isMobile } = useSidebar();

  async function signOut() {
    await fetch(withBasePath("/api/auth/sign-out"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    }).catch(() => null);
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/20 font-medium text-primary uppercase">
            {admin.name.slice(0, 1)}
          </span>
          <span className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">{admin.name}</span>
            <span className="truncate text-xs text-sidebar-foreground/60">{admin.email}</span>
          </span>
          <ChevronsUpDownIcon className="ml-auto size-4" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="end" className="min-w-56">
        <DropdownMenuLabel className="flex items-center gap-2 font-normal text-muted-foreground">
          <LanguagesIcon className="size-4" />
          {t("LocaleSwitcher.label")}
        </DropdownMenuLabel>
        {routing.locales.map((l) => (
          <DropdownMenuItem key={l} asChild disabled={l === locale}>
            <Link href={pathname} locale={l} hrefLang={l}>
              {t(`LocaleSwitcher.${l}`)}
            </Link>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        {/* preventDefault keeps the menu open to see the switch. */}
        <DropdownMenuItem
          onSelect={(event) => {
            event.preventDefault();
            toggleTheme();
          }}
        >
          <MoonIcon className="dark:hidden" />
          <SunIcon className="hidden dark:block" />
          {t("Nav.theme")}
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/">
            <ExternalLinkIcon />
            {t("Admin.nav.viewSite")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/admin/account">
            <KeyRoundIcon />
            {t("Admin.account.changePassword")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={signOut}>
          <LogOutIcon />
          {t("Admin.nav.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AdminSidebar({ admin }: { admin: Pick<Admin, "name" | "email"> }) {
  const t = useTranslations();
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon" aria-label={t("Admin.nav.label")}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/admin">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <ShieldIcon className="size-4" />
                </span>
                <span className="grid flex-1 text-left leading-tight">
                  <span className="truncate font-display text-base font-bold tracking-[0.2em] uppercase">{t("Metadata.title")}</span>
                  <span className="truncate text-xs text-sidebar-foreground/60">{t("Admin.metaTitle")}</span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {ADMIN_NAV.map(({ group, items }) => (
          <SidebarGroup key={group}>
            <SidebarGroupLabel>{t(`Admin.nav.${group}`)}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {items.map(({ key, href, icon: Icon }) => (
                  <SidebarMenuItem key={key}>
                    <SidebarMenuButton asChild isActive={isActive(pathname, href)} tooltip={t(`Admin.nav.${key}`)}>
                      <Link href={href} onClick={() => setOpenMobile(false)}>
                        <Icon />
                        <span>{t(`Admin.nav.${key}`)}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <AccountMenu admin={admin} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail aria-label={t("Admin.nav.toggle")} title={t("Admin.nav.toggle")} />
    </Sidebar>
  );
}
