import { useEffect, useMemo } from "react";
import type { Layout } from "./layout";
import type { KeyTypeId } from "./types";
import { playKey } from "./sound";

export type Typed = { character: string } | { action: "Backspace" | "Enter" };

const SCROLLING_KEYS = ["Space", "Slash", "Quote", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
const RECENT_MS = 2500;

/** Which keys are down on a keyboard, driven by the visitor's real keyboard and by pressing the model. */
export function useTyping(layout: Layout, type: KeyTypeId, active: boolean, onType?: (typed: Typed) => void, onChange?: () => void) {
  const keys = useMemo(() => {
    const held = new Uint8Array(layout.keys.length);
    const press = (index: number, down: boolean) => {
      if (Boolean(held[index]) === down) return;
      held[index] = down ? 1 : 0;
      onChange?.();
      playKey(Math.max(layout.keys[index].width, layout.keys[index].depth), down, type);
    };
    return { held, press, release: () => layout.keys.forEach((_, i) => press(i, false)) };
  }, [layout, type, onChange]);

  useEffect(() => {
    if (!active) return;
    const indexOf = new Map(layout.keys.map((k, i) => [k.code, i]));
    let lastTyped = -Infinity;

    const down = (event: KeyboardEvent) => {
      const index = indexOf.get(event.code);
      const onControl = event.target instanceof Element && event.target.closest("button, input, a, summary");
      if (index === undefined || event.ctrlKey || event.metaKey || (onControl && ["Space", "Enter", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code))) return;
      // Space and arrows scroll the page as usual, unless the visitor is in the middle of typing.
      const typing = event.timeStamp - lastTyped < RECENT_MS;
      const inTextBox = event.target instanceof HTMLTextAreaElement;
      if (typing && !inTextBox && SCROLLING_KEYS.includes(event.code)) event.preventDefault();
      if (event.key.length === 1 && event.code !== "Space") lastTyped = event.timeStamp;
      else if (typing) lastTyped = event.timeStamp;
      if (!event.repeat) keys.press(index, true);
      if (event.key.length === 1) onType?.({ character: event.key });
      else if (event.key === "Backspace" || event.key === "Enter") onType?.({ action: event.key });
    };
    const up = (event: KeyboardEvent) => {
      const index = indexOf.get(event.code);
      if (index !== undefined) keys.press(index, false);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", keys.release);
    window.addEventListener("pointerup", keys.release);
    window.addEventListener("pointercancel", keys.release);
    return () => {
      keys.release();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", keys.release);
      window.removeEventListener("pointerup", keys.release);
      window.removeEventListener("pointercancel", keys.release);
    };
  }, [layout, active, keys, onType]);

  return keys;
}
