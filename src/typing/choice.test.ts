import { expect, test } from "vitest";
import { KEYBOARDS } from "@/content/keyboards";
import { choiceFrom, testLink } from "./choice";

const open = (link: string) => choiceFrom(Object.fromEntries(new URL(link, "http://x").searchParams));

test("every keyboard's test link opens that keyboard in its own color", () => {
  for (const { slug, theme } of KEYBOARDS) expect(open(testLink(slug))).toEqual({ keyboard: slug, type: "mechanical", color: theme });
});

test("the chosen type and color carry over", () => {
  expect(open(testLink("plum", "optical", "night"))).toEqual({ keyboard: "plum", type: "optical", color: "night" });
});

test("missing or unknown values fall back to the usual keyboard", () => {
  const usual = { keyboard: "lagoon", type: "mechanical", color: "dagat" };
  expect(choiceFrom({})).toEqual(usual);
  expect(choiceFrom({ keyboard: "nope", type: ["optical", "x"], color: "pink" })).toEqual(usual);
});
