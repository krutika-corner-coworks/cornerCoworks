"use client";

import { useEffect, useState } from "react";
import { BuildingAnimated, CoffeeAnimated, MonitorAnimated, ShieldAnimated } from "./animated-icons";

const loaderIcons = [
  { Icon: BuildingAnimated, label: "Building" },
  { Icon: MonitorAnimated, label: "Work-ready setup" },
  { Icon: CoffeeAnimated, label: "Coffee & conversations" },
  { Icon: ShieldAnimated, label: "Thoughtful environment" },
];

/**
 * Full-screen loader overlay shown while the page loads.
 * Fades out once the browser has finished loading (window "load"),
 * with a safety timeout so it can never get stuck.
 * Each icon is an animated SVG (steam rising, screen flicker, windows lighting,
 * shield check pulse) and pops in/out of a colored badge.
 */
export function PageLoader({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [gone, setGone] = useState(false);
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState<"in" | "out">("in");

  // TEST MODE: hold the loader open for a fixed time so you can watch the
  // icons cycle. Set DEBUG_LOADER_SECONDS to 0 (or remove) for production.
  const DEBUG_LOADER_SECONDS = 0;

  useEffect(() => {
    let safety: number | undefined;
    const markLoaded = () => {
      setLoaded(true);
      if (safety !== undefined) {
        window.clearTimeout(safety);
        safety = undefined;
      }
    };

    if (DEBUG_LOADER_SECONDS > 0) {
      safety = window.setTimeout(markLoaded, DEBUG_LOADER_SECONDS * 1000);
    } else {
      if (document.readyState === "complete") {
        markLoaded();
      } else {
        window.addEventListener("load", markLoaded, { once: true });
        // Never block longer than 5s, even if something stalls.
        safety = window.setTimeout(markLoaded, 5000);
      }
    }

    return () => {
      window.removeEventListener("load", markLoaded);
      if (safety !== undefined) window.clearTimeout(safety);
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const fade = window.setTimeout(() => setGone(true), 600); // wait for fade-out
    return () => window.clearTimeout(fade);
  }, [loaded]);

  // Cross-fade: hold each icon, then softly morph to the next (no hard pop).
  useEffect(() => {
    if (gone) return;
    let outTimer: number;
    let swapTimer: number;
    let cancelled = false;

    const cycle = () => {
      outTimer = window.setTimeout(() => {
        if (cancelled) return;
        setPhase("out");
        swapTimer = window.setTimeout(() => {
          if (cancelled) return;
          setActive((n) => (n + 1) % loaderIcons.length);
          setPhase("in");
          cycle();
        }, 350);
      }, 950);
    };

    cycle();
    return () => {
      cancelled = true;
      window.clearTimeout(outTimer);
      window.clearTimeout(swapTimer);
    };
  }, [gone]);

  const current = loaderIcons[active];

  return (
    <>
      {!gone && (
        <div className={`page-loader${loaded ? " page-loader--done" : ""}`} aria-hidden={loaded}>
          {/* Green spinner ring with the animated icon centered inside it. */}
          <div className="loader-ring-wrap" title={current.label}>
            <span className="loader-ring" />
            <div className={`loader-icon-center loader-fade--${phase}`}>
              <current.Icon size={30} />
            </div>
          </div>
        </div>
      )}
      {children}
    </>
  );
}
