import { expect, test, vi } from "vitest";
import { createApart } from "./apart";

test("asks for a redraw only when the value really changes", () => {
  const apart = createApart();
  const redraw = vi.fn();
  const stop = apart.subscribe(redraw);
  apart.set(0);
  expect(redraw).not.toHaveBeenCalled();
  apart.set(0.5);
  apart.set(0.5);
  expect(redraw).toHaveBeenCalledTimes(1);
  expect(apart.current).toBe(0.5);
  stop();
  apart.set(1);
  expect(redraw).toHaveBeenCalledTimes(1);
});
