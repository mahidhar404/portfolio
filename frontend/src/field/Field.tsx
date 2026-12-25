import { useEffect, useRef } from "react";

import { startField, type FieldHandle, type FieldState } from "./renderer";
import type { Form } from "./shapes";

/** Sections that are not named here keep the form of the one above them. */
const FORM_OF: Partial<Record<string, Form>> = {
  about: "kolam",
  experience: "network",
  projects: "helix",
  blog: "landscape",
  skills: "clusters",
  education: "landscape",
  contact: "kolam",
};

/** The section crossing the middle of the screen, or null while the hero is up. */
function currentForm(): Form | null {
  const middle = window.innerHeight * 0.55;
  let form: Form | null = null;
  for (const section of document.querySelectorAll<HTMLElement>("main section[id]")) {
    if (section.getBoundingClientRect().top > middle) break;
    form = FORM_OF[section.id] ?? form;
  }
  return form;
}

function isDark(): boolean {
  const chosen = document.documentElement.getAttribute("data-theme");
  if (chosen) return chosen === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/**
 * The living backdrop: one cloud of points that takes a new form for each part of
 * the page, and streams into the answer when somebody asks a question.
 *
 * Purely decorative, so it is hidden from assistive technology.
 */
export default function Field({ answering, still }: { answering: boolean; still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef<FieldState>({
    form: "kolam",
    dark: true,
    x: 0,
    y: 0,
    scale: 1,
    strength: 1,
    solid: true,
    sink: null,
  });
  const asked = useRef(answering);
  const paused = useRef(still);
  const handle = useRef<FieldHandle | null>(null);

  useEffect(() => {
    asked.current = answering;
    window.dispatchEvent(new Event("field:update"));
  }, [answering]);

  useEffect(() => {
    paused.current = still;
    handle.current?.setStill(still);
  }, [still]);

  useEffect(() => {
    if (!canvas.current) return;
    const update = (): void => {
      const wide = window.innerWidth >= 1024;
      const form = currentForm();
      const field = state.current;
      field.dark = isDark();
      field.form = form ?? "kolam";
      if (form === null) {
        // Beside the words on a wide screen. On a narrow one it stands above them
        // and scrolls away with the page, so that it never sits behind text.
        field.x = wide ? 0.5 : 0;
        field.y = wide ? 0.02 : 0.47 + (window.scrollY / window.innerHeight) * 2;
        field.scale = wide ? 1.08 : 0.5;
        field.strength = wide ? 0.6 : 0.4;
      } else if (wide) {
        // In the open column under the section's name.
        const column = Math.max(20, (window.innerWidth - 1280) / 2 + 20) + 128;
        field.x = (column / window.innerWidth) * 2 - 1;
        field.y = -0.3;
        field.scale = Math.min(0.42, 470 / window.innerHeight);
        field.strength = 0.7;
      } else {
        field.x = 0.3;
        field.y = 0;
        field.scale = 0.62;
        field.strength = 0.22;
      }
      field.solid = form === null;
      const answer = document.getElementById("answer")?.getBoundingClientRect();
      field.sink =
        asked.current && !form && answer
          ? [
              ((answer.right - 40) / window.innerWidth) * 2 - 1,
              1 - ((answer.top + Math.min(answer.height, 240) / 2) / window.innerHeight) * 2,
            ]
          : null;
      handle.current?.refresh();
    };
    update();

    const small = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 4) < 4;
    handle.current = startField(canvas.current, state.current, {
      count: small ? 14_000 : 34_000,
      still: paused.current,
    });
    const theme = new MutationObserver(update);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    system.addEventListener("change", update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("field:update", update);
    return () => {
      handle.current?.stop();
      handle.current = null;
      system.removeEventListener("change", update);
      theme.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("field:update", update);
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 -z-10 size-full"
    />
  );
}
