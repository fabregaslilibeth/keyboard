"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { KEYBOARDS, keyboardBySlug } from "@/content/keyboards";
import { createApart } from "@/keyboard/apart";
import { stageColor, themeById } from "@/keyboard/themes";
import { KEY_TYPES, type KeyTypeId } from "@/keyboard/types";
import type { Choice } from "@/typing/choice";
import { applyInput, buildText, codeFor, EMPTY, mostMissed, scoreOf } from "@/typing/typing";
import { KeyboardStage } from "./KeyboardStage";
import { SoundButton } from "./SoundButton";
import { TypingText } from "./TypingText";

const VIEW = { name: "hero", count: 0 } as const;
const LENGTHS = [15, 30, 60];
const bestKey = (seconds: number) => `kapp-typing-best-${seconds}`;

/** Saves a finished score and says whether it beat the last best one. */
function recordBest(seconds: number, wpm: number) {
  try {
    const previous = Number(localStorage.getItem(bestKey(seconds))) || 0;
    if (wpm > previous) localStorage.setItem(bestKey(seconds), String(wpm));
    return { previous, isBest: wpm > previous };
  } catch {
    return { previous: 0, isBest: false }; // storage is blocked
  }
}

type Result = { wpm: number; accuracy: number; missed: string[]; previous: number; isBest: boolean };

export function TypingTest({ choice }: { choice: Choice }) {
  const [slug, setSlug] = useState(choice.keyboard);
  const [type, setType] = useState<KeyTypeId>(choice.type);
  const [color, setColor] = useState(choice.color);
  const [length, setLength] = useState(30);
  const [round, setRound] = useState(1);
  const [text, setText] = useState(() => buildText(1));
  const [entry, setEntry] = useState(EMPTY);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [focused, setFocused] = useState(false);
  const [apart] = useState(createApart);
  const box = useRef<HTMLTextAreaElement>(null);
  const reportsKeys = useRef(true);
  /** The newest entry, so the clock can read it without restarting on every key. */
  const latest = useRef(EMPTY);

  const keyboard = keyboardBySlug(slug)!;
  const theme = themeById(color);
  const live = scoreOf(entry, text, elapsed);

  const restart = useCallback(() => {
    setRound(round + 1);
    setText(buildText(round + 1));
    setEntry(EMPTY);
    latest.current = EMPTY;
    setStartedAt(null);
    setElapsed(0);
    setResult(null);
  }, [round]);

  // The text box comes back with each new round.
  useEffect(() => {
    if (round > 1) box.current?.focus({ preventScroll: true });
  }, [round]);

  useEffect(() => {
    if (startedAt === null || result) return;
    const timer = setInterval(() => {
      const seconds = (performance.now() - startedAt) / 1000;
      if (seconds < length) return setElapsed(seconds);
      const score = scoreOf(latest.current, text, length);
      setElapsed(length);
      setResult({ ...score, missed: mostMissed(latest.current), ...recordBest(length, score.wpm) });
    }, 100);
    return () => clearInterval(timer);
  }, [startedAt, result, length, text]);

  // Typing works without clicking the text first, and Esc starts over.
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "Escape") return restart();
      if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) box.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [restart]);

  const onInput = (value: string) => {
    if (result) return;
    const next = applyInput(entry, text, value);
    if (startedAt === null && next.strokes > 0) setStartedAt(performance.now());
    setEntry(next);
    latest.current = next;
    const code = next.typed.length > entry.typed.length ? codeFor(next.typed[next.typed.length - 1]) : "Backspace";
    if (reportsKeys.current || !code) return;
    // Phone keyboards don't say which key was pressed, so press it on the model here.
    window.dispatchEvent(new KeyboardEvent("keydown", { code }));
    setTimeout(() => window.dispatchEvent(new KeyboardEvent("keyup", { code })), 90);
  };

  return (
    <>
      <section style={{ backgroundColor: stageColor(theme) }} className="transition-colors duration-300">
        <div className="mx-auto max-w-[1100px] px-5 pt-8 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Typing test</h1>
            <fieldset className="flex items-center gap-2">
              <legend className="sr-only">Test length</legend>
              {LENGTHS.map((seconds) => (
                <label key={seconds} className="cursor-pointer">
                  <input type="radio" name="length" className="peer sr-only" checked={seconds === length} onChange={() => { setLength(seconds); if (startedAt !== null) restart(); }} />
                  <span className="block rounded-xl border border-ink/25 bg-white px-3.5 py-2 font-semibold tabular-nums peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus">{seconds} s</span>
                </label>
              ))}
            </fieldset>
          </div>

          <div className="mt-6 rounded-2xl bg-white p-5 sm:p-7">
            {result ? (
              <div role="status" className="flex min-h-[11.5rem] flex-wrap items-center justify-between gap-x-12 gap-y-5 sm:min-h-[13rem]">
                <p className="font-display font-extrabold leading-none tracking-tight">
                  <span className="text-7xl tabular-nums sm:text-8xl">{result.wpm}</span> <span className="text-2xl">words a minute</span>
                </p>
                <div className="max-w-sm">
                  <p className="text-lg"><strong className="tabular-nums">{result.accuracy}%</strong> accurate over {length} seconds.</p>
                  <p className="mt-1">
                    {result.missed.length > 0 ? <>Missed most: <strong>{result.missed.join(", ")}</strong>.</> : "No missed keys."}{" "}
                    {result.isBest ? (result.previous > 0 ? `A new best, up from ${result.previous}.` : "That’s your first score to beat.") : result.previous > 0 ? `Your best is ${result.previous}.` : ""}
                  </p>
                  <button type="button" className="keycap keycap-accent mt-4" onClick={restart}>Go again</button>
                </div>
              </div>
            ) : (
              <>
                <dl className="flex gap-8">
                  {[["Time left", Math.ceil(length - elapsed)], ["Words a minute", elapsed >= 2 ? live.wpm : "–"], ["Accuracy", `${live.accuracy}%`]].map(([name, value]) => (
                    <div key={name} className="flex flex-col-reverse">
                      <dt className="text-sm text-muted">{name}</dt>
                      <dd className="font-display text-3xl font-bold leading-none tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="relative mt-5">
                  <p id="typing-text" className="sr-only">{text.slice(0, 400)}</p>
                  <TypingText text={text} typed={entry.typed} />
                  <textarea
                    ref={box}
                    value={entry.typed}
                    aria-label="Type the text here"
                    aria-describedby="typing-text"
                    autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
                    className="absolute inset-0 size-full cursor-text resize-none text-base opacity-0"
                    onFocus={(e) => { setFocused(true); e.currentTarget.setSelectionRange(entry.typed.length, entry.typed.length); }}
                    onBlur={() => setFocused(false)}
                    onKeyDown={(e) => { reportsKeys.current = Boolean(e.nativeEvent.code); if (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End" || e.key === "Enter") e.preventDefault(); }}
                    onSelect={(e) => { const end = e.currentTarget.value.length; if (e.currentTarget.selectionStart !== end) e.currentTarget.setSelectionRange(end, end); }}
                    onPaste={(e) => e.preventDefault()}
                    onChange={(e) => onInput(e.currentTarget.value)}
                  />
                </div>
              </>
            )}
          </div>
          <p className="mt-3 text-center">
            {result ? <span className="pointer-coarse:hidden">Press Esc to go again.</span> : startedAt !== null ? (
              <><button type="button" className="font-medium underline underline-offset-4" onClick={restart}>Start over</button><span className="pointer-coarse:hidden"> or press Esc</span></>
            ) : focused ? "The clock starts with your first letter." : "Start typing, or tap the text on a phone."}
          </p>
        </div>

        <KeyboardStage
          key={slug} eager
          layout={keyboard.layout} type={type} theme={theme} view={VIEW} apart={apart} interactive={false} typing
          poster={`/keyboards/${slug}.webp`} label={`Live 3D ${keyboard.name} keyboard, pressing the keys you type`}
          className="mt-2 h-[34svh] min-h-[220px] sm:h-[46svh]"
        />
      </section>

      <section className="mx-auto max-w-[1100px] px-5 py-12 sm:px-8">
        <h2 className="font-display text-3xl font-extrabold tracking-tight">Change what you’re typing on</h2>
        <div className="mt-6 grid gap-x-12 gap-y-8 lg:grid-cols-2">
          <fieldset>
            <legend className="font-display text-xl font-bold">Keyboard</legend>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {KEYBOARDS.map((k) => (
                <label key={k.slug} className="cursor-pointer">
                  <input type="radio" name="keyboard" className="peer sr-only" checked={k.slug === slug} onChange={() => { setSlug(k.slug); setColor(k.theme); }} />
                  <span className="block rounded-xl border border-ink/25 px-3.5 py-2.5 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus">
                    <span className="block font-semibold">{k.name}</span>
                    <span className="block text-sm opacity-85">{k.size}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="font-display text-xl font-bold">Type</legend>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {KEY_TYPES.map((t) => (
                <label key={t.id} className="cursor-pointer">
                  <input type="radio" name="type" className="peer sr-only" checked={t.id === type} onChange={() => setType(t.id)} />
                  <span className="block rounded-xl border border-ink/25 px-3.5 py-2.5 font-semibold peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-focus">{t.label}</span>
                </label>
              ))}
            </div>
            <p className="mt-3 text-muted">{KEY_TYPES.find((t) => t.id === type)!.text}</p>
          </fieldset>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/keyboards/${slug}`} className="keycap keycap-accent">See {keyboard.name}</Link>
          <SoundButton />
        </div>
      </section>
    </>
  );
}
