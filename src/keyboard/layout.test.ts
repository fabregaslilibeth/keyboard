import { expect, test } from "vitest";
import { LAYOUTS, type Key, type LayoutId } from "./layout";

const ids = Object.keys(LAYOUTS) as LayoutId[];
const keyOf = (id: LayoutId, code: string) => LAYOUTS[id].keys.find((k) => k.code === code)!;
const edges = (k: Key) => ({ left: k.u - k.width / 2, right: k.u + k.width / 2, top: k.v - k.depth / 2, bottom: k.v + k.depth / 2 });

test.each([["sixty", 61], ["sixtyfive", 68], ["seventyfive", 84], ["tkl", 87], ["full", 104], ["southpaw", 104]] as const)(
  "%s has %i keys, each only once",
  (id, count) => {
    const codes = LAYOUTS[id].keys.map((k) => k.code);
    expect(codes).toHaveLength(count);
    expect(new Set(codes).size).toBe(count);
  },
);

test.each(ids)("%s: no keys overlap, and all sit inside the board", (id) => {
  const { keys, width, height } = LAYOUTS[id];
  keys.forEach((a, i) => {
    const A = edges(a);
    expect(A.left).toBeGreaterThanOrEqual(-1e-9);
    expect(A.right).toBeLessThanOrEqual(width + 1e-9);
    expect(A.top).toBeGreaterThanOrEqual(-1e-9);
    expect(A.bottom).toBeLessThanOrEqual(height + 1e-9);
    for (const b of keys.slice(i + 1)) {
      const B = edges(b);
      const overlaps = A.left < B.right - 1e-9 && B.left < A.right - 1e-9 && A.top < B.bottom - 1e-9 && B.top < A.bottom - 1e-9;
      expect(overlaps, `${a.code} and ${b.code}`).toBe(false);
    }
  });
});

test.each(["tkl", "full", "southpaw"] as const)("%s keeps the navigation block and arrows apart from the letters", (id) => {
  const lettersEnd = edges(keyOf(id, "Enter")).right;
  for (const code of ["Insert", "Home", "PageUp", "Delete", "End", "PageDown", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"])
    expect(edges(keyOf(id, code)).left, code).toBeGreaterThanOrEqual(lettersEnd + 0.25 - 1e-9);
  // Arrows are also separate from the block above them.
  expect(edges(keyOf(id, "ArrowUp")).top).toBeGreaterThan(edges(keyOf(id, "PageDown")).bottom + 0.5);
});

test("the number pad is on the right of the full-size board and the left of the southpaw", () => {
  expect(keyOf("full", "Numpad5").u).toBeGreaterThan(keyOf("full", "ArrowRight").u);
  expect(keyOf("southpaw", "Numpad5").u).toBeLessThan(keyOf("southpaw", "Escape").u);
});
