"use client";

import { useReducer, useState } from "react";
import { createApart } from "@/keyboard/apart";
import { stageColor, themeById } from "@/keyboard/themes";
import type { Typed } from "@/keyboard/useTyping";
import { KeyboardStage } from "./KeyboardStage";
import { SoundButton } from "./SoundButton";

const VIEW = { name: "hero", count: 0 } as const;
const LIMIT = 34;

function edit(text: string, typed: Typed) {
  if ("character" in typed) return (text + typed.character).slice(-LIMIT);
  return typed.action === "Enter" ? "" : text.slice(0, -1);
}

export function Hero() {
  const [text, onType] = useReducer(edit, "");
  const [apart] = useState(createApart);
  const theme = themeById("dagat");

  return (
    <section style={{ backgroundColor: stageColor(theme) }}>
      <div className="mx-auto grid max-w-[1400px] items-end gap-x-12 gap-y-5 px-5 pt-10 sm:px-8 sm:pt-14 lg:grid-cols-[1.35fr_1fr]">
        <h1 className="font-display text-[clamp(2.75rem,7vw,6.25rem)] font-extrabold leading-[0.95] tracking-tight">Type on it before you pick it.</h1>
        <div className="lg:pb-3">
          <p className="max-w-md text-lg">This keyboard is live. Use your own keys, or press the ones below, and hear how it sounds.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a href="#keyboards" className="keycap keycap-accent">See the keyboards</a>
            <SoundButton />
          </div>
        </div>
      </div>
      <p aria-hidden className="mx-auto mt-8 flex h-12 max-w-[1400px] items-center justify-center whitespace-pre px-5 font-display text-2xl font-bold sm:text-4xl">
        {text || <span className="text-ink/45">Go on, type something</span>}
        <span className="caret" />
      </p>
      <KeyboardStage
        eager
        layout="tkl" theme={theme} view={VIEW} apart={apart} interactive={false} typing onType={onType}
        poster="/keyboards/banner.webp" label="Live 3D keyboard with separate arrow and navigation keys. Type to press its keys."
        className="h-[46svh] min-h-[260px] sm:h-[58svh]"
      />
    </section>
  );
}
