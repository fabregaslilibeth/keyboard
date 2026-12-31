import type { ThemeId } from "@/keyboard/themes";
import { LAYOUTS, UNIT, type LayoutId } from "@/keyboard/layout";

/** Fictional brand, for a portfolio demo. */
export const BRAND = "Kalantog";

export type Keyboard = {
  slug: string;
  name: string;
  size: string;
  group: "compact" | "wide";
  layout: LayoutId;
  theme: ThemeId;
  /** Sample price in whole pesos. */
  price: number;
  short: string;
  description: string;
};

export const KEYBOARDS: Keyboard[] = [
  {
    slug: "munti", name: "Munti", size: "60%", group: "compact", layout: "sixty", theme: "ube", price: 5490,
    short: "Letters, numbers, nothing else.",
    description: "The smallest one we make. It drops the function row, arrows and navigation keys, so your mouse sits right beside your hand. Hold Fn to reach whatever is missing.",
  },
  {
    slug: "sulat", name: "Sulat", size: "65%", group: "compact", layout: "sixtyfive", theme: "oat", price: 6490,
    short: "Small, but it keeps the arrows.",
    description: "One column wider than the Munti. That column buys you real arrow keys, plus Delete, Page Up, Page Down and End along the right edge.",
  },
  {
    slug: "hanay", name: "Hanay", size: "75%", group: "compact", layout: "seventyfive", theme: "matcha", price: 7290,
    short: "Every row, no empty space.",
    description: "A full function row on a board barely wider than the letters. Arrows and navigation keys tuck in against Enter and Shift, with no gaps between them.",
  },
  {
    slug: "lapad", name: "Lapad", size: "Tenkeyless", group: "wide", layout: "tkl", theme: "dagat", price: 7990,
    short: "Room around the keys you reach for.",
    description: "Insert, Home, Page Up, Delete, End and Page Down stand in their own block, with the arrows on their own below. Your fingers find them without looking. There is no number pad.",
  },
  {
    slug: "buo", name: "Buo", size: "Full size", group: "wide", layout: "full", theme: "night", price: 8990,
    short: "All 104 keys, where you expect them.",
    description: "The complete layout: a separate navigation block, separate arrows and a number pad on the right. Made for spreadsheets, accounting and anyone who types numbers all day.",
  },
  {
    slug: "kaliwa", name: "Kaliwa", size: "Full size, left pad", group: "wide", layout: "southpaw", theme: "uling", price: 9490,
    short: "The number pad moves to the left.",
    description: "Everything the Buo has, with the number pad on the other side. Enter figures with your left hand and keep your right hand on the mouse.",
  },
];

export const keyboardBySlug = (slug: string) => KEYBOARDS.find((k) => k.slug === slug);

export const formatPeso = (pesos: number) => `₱${pesos.toLocaleString("en-PH")}`;

const CASE_BORDER_MM = 7.6; // each side: 0.6 clearance plus the 7 mm rim
export const caseWidthCm = (layout: LayoutId) => (LAYOUTS[layout].width * UNIT + CASE_BORDER_MM * 2) / 10;
const caseDepthCm = (layout: LayoutId) => (LAYOUTS[layout].height * UNIT + CASE_BORDER_MM * 2) / 10;

const NUMBER_PAD: Partial<Record<LayoutId, string>> = { full: "On the right", southpaw: "On the left" };
const ARROWS: Record<LayoutId, string> = {
  sixty: "With Fn held", sixtyfive: "Tucked in", seventyfive: "Tucked in", tkl: "Separate", full: "Separate", southpaw: "Separate",
};

export const specsFor = ({ layout, size }: Keyboard): [string, string][] => [
  ["Layout", size],
  ["Keys", String(LAYOUTS[layout].keys.length)],
  ["Width", `${caseWidthCm(layout).toFixed(1)} cm`],
  ["Depth", `${caseDepthCm(layout).toFixed(1)} cm`],
  ["Function row", layout === "sixty" || layout === "sixtyfive" ? "With Fn held" : "Yes"],
  ["Arrow keys", ARROWS[layout]],
  ["Number pad", NUMBER_PAD[layout] ?? "None"],
  ["Typing angle", "6.5°"],
  ["Case", "Metal, two-piece"],
  ["Connection", "USB-C, at the back"],
];
