import { ShieldIcon } from "lucide-react";

export default function AdminAuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="flex w-full max-w-sm flex-col items-center gap-6">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <ShieldIcon aria-hidden className="size-5" />
        </span>
        {children}
      </div>
    </main>
  );
}
