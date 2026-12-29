"use client";

import { cn } from "@ironrune/ui/lib/utils";
import { type ComponentProps, Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";

type Props = ComponentProps<typeof Link> & { href: string; activeClassName: string };

function ActiveLink({ href, className, activeClassName, ...props }: Props) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return <Link {...props} href={href} aria-current={active ? "page" : undefined} className={cn(className, active && activeClassName)} />;
}

/** Link that marks the current page. usePathname needs the request URL on dynamic routes, hence the plain fallback. */
export function NavLink({ activeClassName, ...props }: Props) {
  return (
    <Suspense fallback={<Link {...props} />}>
      <ActiveLink {...props} activeClassName={activeClassName} />
    </Suspense>
  );
}
