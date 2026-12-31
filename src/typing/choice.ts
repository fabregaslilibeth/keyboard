import { keyboardBySlug } from "@/content/keyboards";
import { THEMES } from "@/keyboard/themes";
import { KEY_TYPES, type KeyTypeId } from "@/keyboard/types";

/** What the typing test opens with. */
export type Choice = { keyboard: string; type: KeyTypeId; color: string };

/** A link to the typing test with a keyboard already picked. */
export function testLink(keyboard: string, type?: KeyTypeId, color?: string) {
  const params = new URLSearchParams({ keyboard });
  if (type) params.set("type", type);
  if (color) params.set("color", color);
  return `/typing-test?${params}`;
}

/** Reads the choice from the page address, ignoring anything that doesn't exist. */
export function choiceFrom(params: Record<string, string | string[] | undefined>): Choice {
  const keyboard = keyboardBySlug(String(params.keyboard)) ?? keyboardBySlug("lagoon")!;
  return {
    keyboard: keyboard.slug,
    type: KEY_TYPES.find((t) => t.id === params.type)?.id ?? "mechanical",
    color: THEMES.find((t) => t.id === params.color)?.id ?? keyboard.theme,
  };
}
