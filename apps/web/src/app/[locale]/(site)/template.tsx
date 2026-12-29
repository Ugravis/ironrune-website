/** A template remounts on every page change, which replays the entrance animation. */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500">{children}</div>;
}
