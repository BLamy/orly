import { useEffect, useState, type RefObject } from 'react';

/** Whether an element can be seen right now. `margin` counts it as seen a
 *  little early. */
export function useOnScreen(
  ref: RefObject<Element | null>,
  { margin = '0px' }: { margin?: string } = {},
): boolean {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => setOnScreen(entries[entries.length - 1].isIntersecting),
      { rootMargin: margin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, margin]);
  return onScreen;
}
