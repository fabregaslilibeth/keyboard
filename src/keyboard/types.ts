export type KeyTypeId = "mechanical" | "optical" | "magnetic" | "membrane";

export type KeyType = {
  id: KeyTypeId;
  label: string;
  /** Added to the keyboard's listed price, in whole pesos. */
  priceChange: number;
  text: string;
};

/** What sits under the keycaps. */
export const KEY_TYPES: KeyType[] = [
  { id: "mechanical", label: "Mechanical", priceChange: 0, text: "A spring and metal contacts under every key. Full, solid sound and an even press." },
  { id: "optical", label: "Optical", priceChange: 800, text: "Each press breaks a beam of light, so no metal contacts wear out. Quick, with a crisp click." },
  { id: "magnetic", label: "Magnetic", priceChange: 1800, text: "A magnet in each key tells the board how far down it is. The smoothest press, with a deeper sound." },
  { id: "membrane", label: "Membrane", priceChange: -2500, text: "Soft rubber domes in place of springs. The quietest and cheapest of the four." },
];
