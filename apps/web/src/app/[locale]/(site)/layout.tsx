import { Suspense } from "react";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function SiteLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter />
      {/* usePathname needs the request URL on dynamic routes. */}
      <Suspense>
        <PageViewTracker />
      </Suspense>
    </div>
  );
}
