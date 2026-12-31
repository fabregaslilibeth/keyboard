"use client";

import { useState } from "react";
import Link from "next/link";
import { formatPeso, priceOf, type Keyboard } from "@/content/keyboards";
import { playKey } from "@/keyboard/sound";
import { KEY_TYPES, type KeyTypeId } from "@/keyboard/types";
import { createApart } from "@/keyboard/apart";
import type { View, ViewName } from "@/keyboard/Stage";
import { THEMES, themeById } from "@/keyboard/themes";
import { testLink } from "@/typing/choice";
import { KeyboardStage } from "./KeyboardStage";
import { SoundButton } from "./SoundButton";

const VIEWS: [ViewName, string][] = [["full", "Whole keyboard"], ["close", "Close-up"], ["side", "Side"]];

export function ProductViewer({ keyboard }: { keyboard: Keyboard }) {
  const [themeId, setThemeId] = useState<string>(keyboard.theme);
  const [view, setView] = useState<View>({ name: "full", count: 0 });
  const [typeId, setTypeId] = useState<KeyTypeId>("mechanical");
  const [open, setOpen] = useState(0);
  const [apart] = useState(createApart);
  const theme = themeById(themeId);
  const type = KEY_TYPES.find((t) => t.id === typeId)!;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px]">
      <KeyboardStage
        eager
        layout={keyboard.layout} type={typeId} theme={theme} view={view} apart={apart} interactive typing
        poster={`/keyboards/${keyboard.slug}.webp`}
        label={`${keyboard.name} keyboard in 3D. Drag to rotate, scroll or pinch to zoom, type to press keys.`}
        className="h-[52svh] min-h-[300px] lg:sticky lg:top-0 lg:h-svh"
      />
      <div className="px-5 py-8 sm:px-8 lg:py-10">
        <Link href="/#keyboards" className="font-medium underline underline-offset-4">All keyboards</Link>
        <h1 className="mt-5 font-display text-6xl font-extrabold leading-none tracking-tight">{keyboard.name}</h1>
        <p className="mt-2 text-lg text-muted">{keyboard.size}</p>
        <p aria-live="polite" className="mt-4 text-3xl font-medium tabular-nums">{formatPeso(priceOf(keyboard, typeId))}</p>
        <p className="mt-1 text-sm text-muted">Sample price. This is a demo, so nothing is for sale.</p>
        <p className="mt-5 text-lg leading-relaxed">{keyboard.description}</p>
        <Link href={testLink(keyboard.slug, typeId, themeId)} aria-label={`Test ${keyboard.name}`} className="keycap keycap-accent mt-6">Test</Link>

        <fieldset className="mt-8">
          <legend className="font-display text-xl font-bold">Type: {type.label}</legend>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {KEY_TYPES.map((t) => (
              <label key={t.id} className="cursor-pointer">
                <input
                  type="radio" name="type" value={t.id} checked={t.id === typeId} className="peer sr-only"
                  onChange={() => { setTypeId(t.id); playKey(1, true, t.id); }}
                />
                <span className="block rounded-xl border border-ink/25 px-3.5 py-2.5 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus">
                  <span className="block font-semibold">{t.label}</span>
                  <span className="block text-sm tabular-nums opacity-85">{formatPeso(priceOf(keyboard, t.id))}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-3">{type.text}</p>
          <p className="mt-1 text-sm text-muted">Type to hear it, or take it apart below to see what changes.</p>
        </fieldset>

        <fieldset className="mt-8">
          <legend className="font-display text-xl font-bold">Color: {theme.label}</legend>
          <div className="mt-3 flex flex-wrap gap-3">
            {THEMES.map((t) => (
              <label key={t.id} className="relative cursor-pointer" title={t.label}>
                <input type="radio" name="color" value={t.id} checked={t.id === themeId} onChange={() => setThemeId(t.id)} className="peer sr-only" aria-label={t.label} />
                <span className="flex size-11 overflow-hidden rounded-xl border border-ink/25 ring-offset-2 peer-checked:ring-3 peer-checked:ring-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-6 peer-focus-visible:outline-focus">
                  <span className="flex-[2]" style={{ backgroundColor: t.alpha }} />
                  <span className="flex flex-1 flex-col">
                    <span className="flex-1" style={{ backgroundColor: t.mod }} />
                    <span className="flex-1" style={{ backgroundColor: t.accent }} />
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-8">
          <h2 className="font-display text-xl font-bold">Look closer</h2>
          <div className="mt-3 flex flex-wrap gap-2.5">
            {VIEWS.map(([name, label]) => (
              <button key={name} type="button" className="keycap" onClick={(e) => { setView((v) => ({ name, count: v.count + 1 })); e.currentTarget.blur(); }}>{label}</button>
            ))}
            <SoundButton />
          </div>
          <label className="mt-5 block font-medium">
            Take it apart
            <input
              type="range" min={0} max={1} step={0.01} value={open}
              onChange={(e) => { const next = Number(e.target.value); setOpen(next); apart.set(next); }}
              onPointerUp={(e) => e.currentTarget.blur()}
              className="mt-2 block h-8 w-full cursor-pointer accent-ink"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
