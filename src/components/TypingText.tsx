"use client";

import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";

type WordProps = { word: string; /** What was typed for this word, including the space after it. */ typed: string; current: boolean };

/** Only the word being typed changes, so the rest are left alone. */
const Word = memo(function Word({ word, typed, current }: WordProps) {
  return (
    <span className="inline-block whitespace-pre" data-current={current || undefined}>
      {[...`${word} `].map((letter, i) => {
        const done = i < typed.length;
        const wrong = done && typed[i] !== letter;
        return (
          <span
            key={i}
            className={wrong ? "bg-[#fbdcd4] text-[#a52d14] underline decoration-2 underline-offset-4" : done ? "text-ink" : "text-ink/60"}
            style={current && i === typed.length ? { boxShadow: "-3px 0 0 #c9452a" } : undefined}
          >
            {letter}
          </span>
        );
      })}
    </span>
  );
});

/** Each word and where it starts in the text. */
function splitWords(text: string) {
  const words: { word: string; start: number }[] = [];
  let start = 0;
  for (const word of text.split(" ")) {
    words.push({ word, start });
    start += word.length + 1;
  }
  return words;
}

/** Three lines of the text, moving up as the visitor types. */
export function TypingText({ text, typed }: { text: string; typed: string }) {
  const lines = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const words = useMemo(() => splitWords(text), [text]);

  useLayoutEffect(() => {
    const follow = () => {
      const current = lines.current?.querySelector<HTMLElement>("[data-current]");
      // Keep the current line second, so the next one is always visible.
      if (current) setOffset(Math.max(0, current.offsetTop - current.offsetHeight));
    };
    follow();
    window.addEventListener("resize", follow);
    return () => window.removeEventListener("resize", follow);
  }, [typed, text]);

  return (
    <div aria-hidden className="h-[7.5rem] overflow-hidden text-[1.625rem] leading-[2.5rem] sm:h-[9rem] sm:text-[2rem] sm:leading-[3rem]">
      <div ref={lines} className="relative transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `translateY(${-offset}px)` }}>
        {words.map(({ word, start }) => (
          <Word
            key={start}
            word={word}
            typed={typed.slice(start, start + word.length + 1)}
            current={typed.length >= start && typed.length <= start + word.length}
          />
        ))}
      </div>
    </div>
  );
}
