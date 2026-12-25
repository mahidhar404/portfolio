import { useEffect, useRef } from "react";
import { NavigationType, useLocation, useNavigationType } from "react-router-dom";

/**
 * Put the page where a navigation should leave the reader.
 *
 * A link to a section goes to that section, any other link starts at the top, and
 * Back returns to the spot that was left. `ready` says whether the content has
 * arrived: a section cannot be scrolled to before it exists.
 */
export function useScrollOnNavigate(ready: boolean): void {
  const { key, hash, pathname } = useLocation();
  const direction = useNavigationType();
  const left = useRef(new Map<string, number>());
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    const samePage = previousPath.current === pathname;
    previousPath.current = pathname;

    const before = direction === NavigationType.Pop ? left.current.get(key) : undefined;
    const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (before !== undefined) {
      window.scrollTo({ top: before, behavior: "instant" });
    } else if (target) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      target.scrollIntoView({ behavior: samePage && !calm ? "smooth" : "instant" });
    } else if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
    }

    const spots = left.current;
    const remember = (): void => void spots.set(key, window.scrollY);
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [ready, key, hash, pathname, direction]);
}
