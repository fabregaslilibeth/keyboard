import { expect, test } from "vitest";
import { LAYOUTS } from "@/keyboard/layout";
import { THEMES } from "@/keyboard/themes";
import { KEYBOARDS, specsFor } from "./keyboards";

test("sells three compact and three wide keyboards, each with its own layout and color", () => {
  expect(KEYBOARDS.filter((k) => k.group === "compact")).toHaveLength(3);
  expect(KEYBOARDS.filter((k) => k.group === "wide")).toHaveLength(3);
  expect(new Set(KEYBOARDS.map((k) => k.slug)).size).toBe(6);
  expect(new Set(KEYBOARDS.map((k) => k.layout)).size).toBe(6);
  expect(new Set(KEYBOARDS.map((k) => k.theme)).size).toBe(6);
  for (const k of KEYBOARDS) {
    expect(THEMES.some((t) => t.id === k.theme)).toBe(true);
    expect(Number.isInteger(k.price) && k.price > 0).toBe(true);
  }
});

test("specs come from the actual model", () => {
  const full = KEYBOARDS.find((k) => k.layout === "full")!;
  const specs = Object.fromEntries(specsFor(full));
  expect(specs.Keys).toBe(String(LAYOUTS.full.keys.length));
  expect(specs["Width"]).toBe("44.4 cm");
  expect(specs["Number pad"]).toBe("On the right");
});
