/** Key positions are in key units (u, v) from the board's top-left. The 3D model is in millimeters. */
export const UNIT = 19.05;

export type Role = "alpha" | "mod" | "accent";
export type Key = {
  code: string;
  legend: string[];
  role: Role;
  /** Size and center, in key units. */
  width: number;
  depth: number;
  u: number;
  v: number;
  /** Which sculpted keycap row it uses, 0 (back) to 4 (front). */
  profile: number;
};
type Point = [u: number, v: number];
export type Layout = { keys: Key[]; width: number; height: number; /** Holes in the case, as right-angled outlines. */ openings: Point[][] };
export type LayoutId = "sixty" | "sixtyfive" | "seventyfive" | "tkl" | "full" | "southpaw";

type Def = [code: string, legend: string, width?: number, role?: Role, depth?: number];

function row(defs: Def[], u: number, v: number, profile: number): Key[] {
  let left = u;
  return defs.map(([code, legend, width = 1, role = "alpha", depth = 1]) => {
    const key = { code, legend: legend.split(" "), role, width, depth, u: left + width / 2, v: v + depth / 2, profile };
    left += width;
    return key;
  });
}

const letters = (text: string): Def[] => [...text].map((c) => [`Key${c}`, c]);
const mod = (code: string, legend: string, width = 1): Def => [code, legend, width, "mod"];
const accent = (code: string, legend: string, width = 1): Def => [code, legend, width, "accent"];

const DIGITS: Def[] = [..."1234567890"].map((d, i) => [`Digit${d}`, `${"!@#$%^&*()"[i]} ${d}`]);
const NUMBERS: Def[] = [...DIGITS, ["Minus", "_ -"], ["Equal", "+ ="], mod("Backspace", "Backspace", 2)];
const TOP: Def[] = [mod("Tab", "Tab", 1.5), ...letters("QWERTYUIOP"), ["BracketLeft", "{ ["], ["BracketRight", "} ]"], mod("Backslash", "| \\", 1.5)];
const HOME: Def[] = [mod("CapsLock", "Caps", 1.75), ...letters("ASDFGHJKL"), ["Semicolon", ": ;"], ["Quote", "\" '"], accent("Enter", "Enter", 2.25)];
const LOWER: Def[] = [mod("ShiftLeft", "Shift", 2.25), ...letters("ZXCVBNM"), ["Comma", "< ,"], ["Period", "> ."], ["Slash", "? /"]];
const LEFT_MODS: Def[] = [mod("ControlLeft", "Ctrl", 1.25), mod("MetaLeft", "Super", 1.25), mod("AltLeft", "Alt", 1.25), ["Space", "", 6.25]];
const RIGHT_MODS: Def[] = [mod("AltRight", "Alt", 1.25), mod("Fn", "Fn", 1.25), mod("ContextMenu", "Menu", 1.25), mod("ControlRight", "Ctrl", 1.25)];
const fn = (from: number, to: number, role: Role = "alpha"): Def[] =>
  Array.from({ length: to - from + 1 }, (_, i) => [`F${from + i}`, `F${from + i}`, 1, role]);
const ESC = accent("Escape", "Esc");
const GRAVE: Def = ["Backquote", "~ `"];

/** The 15-unit block of letters and numbers. */
const mainBlock = (u: number, v: number, corner: Def): Key[] => [
  ...row([corner, ...NUMBERS], u, v, 0),
  ...row(TOP, u, v + 1, 1),
  ...row(HOME, u, v + 2, 2),
  ...row([...LOWER, mod("ShiftRight", "Shift", 2.75)], u, v + 3, 3),
  ...row([...LEFT_MODS, ...RIGHT_MODS], u, v + 4, 4),
];

/** 16 units wide, with arrows and a column of navigation keys tucked against the letters. */
const tuckedBlock = (v: number, corner: Def, last: Def): Key[] => [
  ...row([corner, ...NUMBERS, last], 0, v, 0),
  ...row([...TOP, mod("PageUp", "PgUp")], 0, v + 1, 1),
  ...row([...HOME, mod("PageDown", "PgDn")], 0, v + 2, 2),
  ...row([...LOWER, mod("ShiftRight", "Shift", 1.75), mod("ArrowUp", "↑"), mod("End", "End")], 0, v + 3, 3),
  ...row([...LEFT_MODS, mod("AltRight", "Alt"), mod("Fn", "Fn"), mod("ControlRight", "Ctrl"), mod("ArrowLeft", "←"), mod("ArrowDown", "↓"), mod("ArrowRight", "→")], 0, v + 4, 4),
];

const rect = (u: number, v: number, w: number, h: number): Point[] => [[u, v], [u + w, v], [u + w, v + h], [u, v + h]];

/** Everything a wide board has besides the number pad: letters, function row, navigation block and arrows. */
function wideBlock(u: number): Pick<Layout, "keys" | "openings"> {
  const nav = u + 15.25;
  return {
    keys: [
      ...row([ESC], u, 0, 0),
      ...row(fn(1, 4), u + 2, 0, 0),
      ...row(fn(5, 8, "mod"), u + 6.5, 0, 0),
      ...row(fn(9, 12), u + 11, 0, 0),
      ...mainBlock(u, 1.5, GRAVE),
      ...row([mod("PrintScreen", "PrtSc"), mod("ScrollLock", "ScrLk"), mod("Pause", "Pause")], nav, 0, 0),
      ...row([mod("Insert", "Ins"), mod("Home", "Home"), mod("PageUp", "PgUp")], nav, 1.5, 0),
      ...row([mod("Delete", "Del"), mod("End", "End"), mod("PageDown", "PgDn")], nav, 2.5, 1),
      ...row([mod("ArrowUp", "↑")], nav + 1, 4.5, 3),
      ...row([mod("ArrowLeft", "←"), mod("ArrowDown", "↓"), mod("ArrowRight", "→")], nav, 5.5, 4),
    ],
    openings: [
      rect(u, 0, 1, 1), rect(u + 2, 0, 4, 1), rect(u + 6.5, 0, 4, 1), rect(u + 11, 0, 4, 1),
      rect(u, 1.5, 15, 5), rect(nav, 0, 3, 1), rect(nav, 1.5, 3, 2),
      [[nav + 1, 4.5], [nav + 2, 4.5], [nav + 2, 5.5], [nav + 3, 5.5], [nav + 3, 6.5], [nav, 6.5], [nav, 5.5], [nav + 1, 5.5]],
    ],
  };
}

const pad = (digits: string): Def[] => [...digits].map((d) => [`Numpad${d}`, d]);
const numberPad = (u: number): Pick<Layout, "keys" | "openings"> => ({
  keys: [
    ...row([mod("NumLock", "Num"), mod("NumpadDivide", "/"), mod("NumpadMultiply", "*"), mod("NumpadSubtract", "-")], u, 1.5, 0),
    ...row([...pad("789"), ["NumpadAdd", "+", 1, "mod", 2]], u, 2.5, 1),
    ...row(pad("456"), u, 3.5, 2),
    ...row([...pad("123"), ["NumpadEnter", "Enter", 1, "accent", 2]], u, 4.5, 3),
    ...row([["Numpad0", "0", 2], ["NumpadDecimal", "."]], u, 5.5, 4),
  ],
  openings: [rect(u, 1.5, 4, 5)],
});

const join = (width: number, ...parts: Pick<Layout, "keys" | "openings">[]): Layout => ({
  width,
  height: 6.5,
  keys: parts.flatMap((p) => p.keys),
  openings: parts.flatMap((p) => p.openings),
});

export const LAYOUTS: Record<LayoutId, Layout> = {
  sixty: { width: 15, height: 5, keys: mainBlock(0, 0, ESC), openings: [rect(0, 0, 15, 5)] },
  sixtyfive: { width: 16, height: 5, keys: tuckedBlock(0, ESC, mod("Delete", "Del")), openings: [rect(0, 0, 16, 5)] },
  seventyfive: {
    width: 16,
    height: 6.25,
    keys: [
      ...row([ESC, ...fn(1, 4), ...fn(5, 8, "mod"), ...fn(9, 12), mod("PrintScreen", "PrtSc"), mod("Pause", "Pause"), mod("Delete", "Del")], 0, 0, 0),
      ...tuckedBlock(1.25, GRAVE, mod("Home", "Home")),
    ],
    openings: [rect(0, 0, 16, 1), rect(0, 1.25, 16, 5)],
  },
  tkl: join(18.25, wideBlock(0)),
  full: join(22.5, wideBlock(0), numberPad(18.5)),
  southpaw: join(22.5, numberPad(0), wideBlock(4.25)),
};

/** Distance (mm) from a key's center to each stabilizer, for keys two units or longer. */
export function stabilizerOffset(key: Key) {
  const size = Math.max(key.width, key.depth);
  return size >= 6 ? 50 : size >= 2 ? 11.9 : 0;
}

/** Key center in the model, in millimeters. */
export const position = (layout: Layout, key: Key) => ({ x: (key.u - layout.width / 2) * UNIT, z: (key.v - layout.height / 2) * UNIT });
