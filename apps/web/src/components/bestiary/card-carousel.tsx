"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Children, type ReactNode, useRef } from "react";

/** Horizontal scroll-snap strip with arrow buttons; swipes natively on touch. */
export function CardCarousel({ children, labels }: { children: ReactNode; labels: { previous: string; next: string } }) {
  const track = useRef<HTMLUListElement>(null);

  const scroll = (direction: 1 | -1) => {
    const node = track.current;
    const card = node?.firstElementChild as HTMLElement | null;
    if (!node || !card) return;
    node.scrollBy({ left: direction * (card.offsetWidth + 24), behavior: "smooth" });
  };

  return (
    <div className="flex flex-col gap-4">
      <ul ref={track} className="-mx-4 flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth px-4 pb-4 [scrollbar-width:none]">
        {Children.map(children, (child) => (
          <li className="w-[80%] shrink-0 snap-start sm:w-[45%] lg:w-[30%]">{child}</li>
        ))}
      </ul>
      <div className="flex justify-end gap-2">
        {([-1, 1] as const).map((direction) => (
          <button
            key={direction}
            type="button"
            onClick={() => scroll(direction)}
            aria-label={direction < 0 ? labels.previous : labels.next}
            className="-skew-x-12 border-2 border-foreground p-2 transition-colors hover:bg-foreground hover:text-background"
          >
            {direction < 0 ? <ChevronLeftIcon className="size-5 skew-x-12" /> : <ChevronRightIcon className="size-5 skew-x-12" />}
          </button>
        ))}
      </div>
    </div>
  );
}
