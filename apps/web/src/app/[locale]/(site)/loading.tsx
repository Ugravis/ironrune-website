import { Skeleton } from "@ironrune/ui/components/skeleton";

export default function Loading() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-24">
      <Skeleton className="h-14 w-64" />
      <Skeleton className="h-6 w-80" />
      <Skeleton className="h-10 w-44" />
    </main>
  );
}
