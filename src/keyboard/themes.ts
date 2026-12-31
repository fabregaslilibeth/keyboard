export type Theme = {
  id: string; label: string;
  alpha: string; mod: string; accent: string;
  alphaLegend: string; modLegend: string; accentLegend: string;
  case: string; plate: string; stem: string; background: string;
};

export const THEMES: Theme[] = [
  { id: "oat", label: "Oat & Tomato", alpha: "#EDE6D8", mod: "#A9A99F", accent: "#D9482B", alphaLegend: "#33312D", modLegend: "#23221F", accentLegend: "#FFF3E4", case: "#D5D3CF", plate: "#C9A86A", stem: "#C8402A", background: "#E7E4DE" },
  { id: "night", label: "Midnight", alpha: "#3A4158", mod: "#23283A", accent: "#EDB138", alphaLegend: "#E9DFC6", modLegend: "#EDB138", accentLegend: "#1B1F2E", case: "#3A4058", plate: "#8E939F", stem: "#EDB138", background: "#D9DCE3" },
  { id: "matcha", label: "Matcha", alpha: "#EBE8D6", mod: "#7D9968", accent: "#34502F", alphaLegend: "#34502F", modLegend: "#F6F3E3", accentLegend: "#EBE8D6", case: "#C9BC9C", plate: "#B9BDB4", stem: "#7D9968", background: "#E4E6DA" },
  { id: "dagat", label: "Dagat", alpha: "#EEF1F1", mod: "#5C93A6", accent: "#F0694C", alphaLegend: "#1F4350", modLegend: "#F3F8F8", accentLegend: "#FFF4EE", case: "#A9C2CB", plate: "#D5D8DA", stem: "#F0694C", background: "#D9E6EA" },
  { id: "ube", label: "Ube", alpha: "#EDE4EE", mod: "#8C6AA6", accent: "#F2C14E", alphaLegend: "#4A2F60", modLegend: "#F7F0F8", accentLegend: "#4A2F60", case: "#B9A6C8", plate: "#C9A86A", stem: "#8C6AA6", background: "#E8E0EC" },
  { id: "uling", label: "Uling", alpha: "#4A4B4F", mod: "#323337", accent: "#E9E7E1", alphaLegend: "#F2F0EA", modLegend: "#C9C7C1", accentLegend: "#323337", case: "#6A6B70", plate: "#A8AAAF", stem: "#E9E7E1", background: "#E3E3E1" },
];

export type ThemeId = "oat" | "night" | "matcha" | "dagat" | "ube" | "uling";
export const themeById = (id: string) => THEMES.find((t) => t.id === id) ?? THEMES[0];

/** A theme's background as it looks on screen. The 3D scene's tone mapping shifts colors slightly, so the page around it uses this. */
export function stageColor({ background }: Theme) {
  const linear = [1, 3, 5].map((i) => {
    const c = parseInt(background.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  // The "Neutral" tone mapping curve from Khronos.
  const low = Math.min(...linear);
  let color = linear.map((c) => c - (low < 0.08 ? low - 6.25 * low * low : 0.04));
  const peak = Math.max(...color);
  if (peak >= 0.76) {
    const newPeak = 1 - 0.24 ** 2 / (peak + 0.24 - 0.76);
    const fade = 1 - 1 / (0.15 * (peak - newPeak) + 1);
    color = color.map((c) => (c * newPeak * (1 - fade)) / peak + newPeak * fade);
  }
  const hex = color.map((c) => {
    const encoded = c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
    return Math.round(encoded * 255).toString(16).padStart(2, "0");
  });
  return `#${hex.join("")}`;
}
