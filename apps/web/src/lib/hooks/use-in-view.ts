"use client";

import { type RefObject, useEffect, useState } from "react";

/** `seen` flips once the element nears the viewport; `visible` follows it in and out. */
export function useInView(ref: RefObject<Element | null>, rootMargin = "200px") {
  const [seen, setSeen] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const isVisible = entry?.isIntersecting ?? false;
        setVisible(isVisible);
        if (isVisible) setSeen(true);
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, rootMargin]);

  return { seen, visible };
}
