import { expect, test } from "vitest";
import { stageColor, THEMES } from "./themes";

// Sampled from the floor of the real 3D scenes.
const RENDERED: Record<string, string> = {"ube":"#e2dae6","oat":"#e2dfd8","matcha":"#dfe1d4","dagat":"#d3e0e5","night":"#d3d6de","uling":"#dededc"};
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

test.each(THEMES)("the page color around the $label scene matches the scene itself", (theme) => {
  const seen = channels(RENDERED[theme.id]);
  channels(stageColor(theme)).forEach((value, i) => expect(Math.abs(value - seen[i])).toBeLessThanOrEqual(2));
});
