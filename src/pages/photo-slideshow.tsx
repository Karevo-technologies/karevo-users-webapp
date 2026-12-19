import { useEffect, useState } from "react";
import { cn } from "../lib/utils";
import { WELCOME_PHOTOS } from "./welcome-photos";

const INTERVAL_MS = 5000;

/**
 * Full-bleed photos that cross-fade every few seconds while the visible one
 * slowly zooms out. Decorative only. Fills its parent, so give it a position
 * (e.g. "absolute inset-0"). With reduced motion it shows the first photo, still.
 */
export function PhotoSlideshow({ className }: { className?: string }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setActive((i) => (i + 1) % WELCOME_PHOTOS.length), INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div aria-hidden className={cn("overflow-hidden bg-brand-950", className)}>
      {WELCOME_PHOTOS.map((photo, i) => (
        <img
          key={photo.src}
          src={photo.src}
          alt=""
          draggable={false}
          decoding="async"
          fetchPriority={i === 0 ? "high" : "low"}
          className={cn(
            "absolute inset-0 h-full w-full select-none object-cover ease-out motion-reduce:transform-none",
            i === active ? "scale-100 opacity-100" : "scale-[1.06] opacity-0",
          )}
          style={{
            objectPosition: photo.position,
            // Fade quickly; zoom slowly, for as long as the photo is on screen.
            transitionProperty: "opacity, transform",
            transitionDuration: `1200ms, ${INTERVAL_MS + 1200}ms`,
          }}
        />
      ))}
    </div>
  );
}
