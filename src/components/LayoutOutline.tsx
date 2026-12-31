import { LAYOUTS, type LayoutId } from "@/keyboard/layout";
import type { Theme } from "@/keyboard/themes";

const PAD = 0.4;
export const WIDEST = 22.5 + PAD * 2;

/** A flat, to-scale drawing of a keyboard's keys, seen from above. */
export function LayoutOutline({ layout: id, theme }: { layout: LayoutId; theme: Theme }) {
  const { keys, width, height } = LAYOUTS[id];
  return (
    <svg aria-hidden viewBox={`${-PAD} ${-PAD} ${width + PAD * 2} ${height + PAD * 2}`} className="block w-full">
      <rect x={-PAD} y={-PAD} width={width + PAD * 2} height={height + PAD * 2} rx={0.45} fill={theme.case} />
      {keys.map((k) => (
        <rect key={k.code} x={k.u - k.width / 2 + 0.05} y={k.v - k.depth / 2 + 0.05} width={k.width - 0.1} height={k.depth - 0.1} rx={0.16} fill={theme[k.role]} />
      ))}
    </svg>
  );
}
