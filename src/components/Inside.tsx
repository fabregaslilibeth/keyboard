"use client";

import { useEffect, useRef, useState } from "react";
import { createApart } from "@/keyboard/apart";
import { stageColor, themeById } from "@/keyboard/themes";
import { KeyboardStage } from "./KeyboardStage";

const VIEW = { name: "inside", count: 0 } as const;
const PARTS = [
  ["Keycaps", "Curved on top so your fingertips settle in the middle. Each row has its own height and slope."],
  ["Switches", "One under every key: a clear housing, a colored stem and a steel spring."],
  ["Frame", "The metal rim that holds everything in line and hides the switches from the side."],
  ["Plate", "Every switch clicks into it. The long keys get extra supports so they don’t wobble."],
  ["Circuit board", "Reads each key press and sends it out through the USB-C port."],
  ["Bottom case", "Thicker at the back, which gives the keyboard its typing angle."],
];

export function Inside() {
  const stage = useRef<HTMLDivElement>(null);
  const [apart] = useState(createApart);

  // Scrolling past it takes the keyboard apart, then puts it back together.
  useEffect(() => {
    const update = () => {
      const box = stage.current?.getBoundingClientRect();
      if (!box) return;
      const progress = (window.innerHeight - box.top) / (window.innerHeight + box.height);
      const open = Math.min((progress - 0.22) / 0.24, (0.92 - progress) / 0.2);
      apart.set(Math.min(1, Math.max(0, open)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [apart]);

  return (
    <section id="inside" className="scroll-mt-4" style={{ backgroundColor: stageColor(themeById("oat")) }}>
      <div className="mx-auto grid max-w-[1400px] gap-x-6 px-5 py-16 sm:px-8 lg:grid-cols-[1.5fr_1fr] lg:py-20">
        <div className="lg:col-start-2 lg:self-end">
          <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">What’s inside</h2>
          <p className="mt-3 max-w-md text-lg">Keep scrolling and it comes apart, from the keycaps down.</p>
        </div>
        <div ref={stage} className="-mx-5 sm:-mx-8 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mr-0">
        <KeyboardStage
          layout="sixtyfive" theme={themeById("oat")} view={VIEW} apart={apart} interactive={false} typing={false}
          poster="/keyboards/inside.webp" label="A keyboard separating into its layers"
          sizes="(min-width: 1024px) 60vw, 100vw"
          className="h-[70svh] lg:h-[88svh]"
        />
        </div>
        <dl className="divide-y divide-ink/20 border-y border-ink/20 lg:col-start-2 lg:mt-8 lg:self-start">
          {PARTS.map(([name, text]) => (
              <div key={name} className="py-3.5">
                <dt className="font-display text-xl font-bold">{name}</dt>
                <dd className="mt-0.5 text-ink/80">{text}</dd>
              </div>
            ))}
        </dl>
      </div>
    </section>
  );
}
