"use client";

import { playKey } from "@/keyboard/sound";
import { useSound } from "@/keyboard/state";

export function SoundButton() {
  const { sound, setSound } = useSound();
  return (
    <button type="button" className="keycap" onClick={(e) => { setSound(!sound); if (!sound) playKey(1, true); e.currentTarget.blur(); }}>
      {sound ? "Turn sound off" : "Turn sound on"}
    </button>
  );
}
