import { expect, test } from "vitest";
import { applyInput, buildText, codeFor, EMPTY, mostMissed, scoreOf } from "./typing";

const type = (text: string, ...values: string[]) => values.reduce((entry, value) => applyInput(entry, text, value), EMPTY);

test("speed counts five correct characters as one word", () => {
  const text = "a".repeat(200);
  expect(scoreOf(type(text, "a".repeat(100)), text, 30)).toEqual({ wpm: 40, accuracy: 100 });
});

test("a corrected mistake lowers accuracy but not speed", () => {
  const entry = type("cat and", "c", "cx", "c", "ca", "cat");
  expect(entry.typed).toBe("cat");
  expect(entry.strokes).toBe(4);
  expect(entry.mistakes).toBe(1);
  expect(scoreOf(entry, "cat and", 60)).toEqual({ wpm: 1, accuracy: 75 });
});

test("wrong letters left in the text don't count toward speed", () => {
  expect(scoreOf(type("aaaaaaaaaa", "aaaaabbbbb"), "aaaaaaaaaa", 60)).toEqual({ wpm: 1, accuracy: 50 });
});

test("nothing typed yet is zero speed, not an error", () => {
  expect(scoreOf(EMPTY, "abc", 0)).toEqual({ wpm: 0, accuracy: 100 });
});

test("line breaks are ignored and typing stops at the end of the text", () => {
  expect(type("abc", "a\nb").typed).toBe("ab");
  expect(type("abc", "abcdef").typed).toBe("abc");
});

test("lists the keys missed most, ignoring case", () => {
  expect(mostMissed(type("Rr p", "x", "xx", "xx ", "xx x"))).toEqual(["R", "P"]);
});

test("texts are long enough, plain to type, and differ between rounds", () => {
  const text = buildText(1);
  expect(text.length).toBeGreaterThan(1500);
  expect(text).toMatch(/^[A-Za-z ,.']+$/);
  expect(text).not.toContain("  ");
  expect(buildText(1)).toBe(text);
  expect(buildText(2)).not.toBe(text);
});

test("knows which key makes each character", () => {
  expect([..."aZ ,.'"].map(codeFor)).toEqual(["KeyA", "KeyZ", "Space", "Comma", "Period", "Quote"]);
  expect(codeFor("é")).toBeUndefined();
});
