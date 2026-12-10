"use client";

import { Pause, Play } from "lucide-react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

const MotionContext = createContext({ paused: false, toggle: () => {} });

/** Solo los efectos decorativos: las lecturas del reloj conservan su funcionamiento. */
export function LandingExperience({ children }: { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = root.current?.querySelector<HTMLElement>("[data-watts-scene]");
    if (!scene || paused) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      scene.style.setProperty("--scene-x", "0deg");
      scene.style.setProperty("--scene-y", "0deg");
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || reduced.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = scene.getBoundingClientRect();
        scene.style.setProperty("--scene-x", `${((event.clientX - box.left) / box.width - 0.5) * 5}deg`);
        scene.style.setProperty("--scene-y", `${((event.clientY - box.top) / box.height - 0.5) * -5}deg`);
      });
    };
    scene.addEventListener("pointermove", move);
    scene.addEventListener("pointerleave", reset);
    reduced.addEventListener("change", reset);
    return () => {
      scene.removeEventListener("pointermove", move);
      scene.removeEventListener("pointerleave", reset);
      reduced.removeEventListener("change", reset);
      reset();
    };
  }, [paused]);

  return (
    <MotionContext.Provider value={{ paused, toggle: () => setPaused((value) => !value) }}>
      <div ref={root} className="watts-landing" data-effects={paused ? "paused" : "on"}>{children}</div>
    </MotionContext.Provider>
  );
}

export function MotionToggle() {
  const { paused, toggle } = useContext(MotionContext);
  const Icon = paused ? Play : Pause;
  return (
    <button type="button" onClick={toggle} aria-pressed={paused} className="watts-motion-toggle">
      <Icon size={12} aria-hidden="true" />
      {paused ? "Activar efectos" : "Pausar efectos"}
    </button>
  );
}
