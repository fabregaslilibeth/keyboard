import Image from "next/image";
import Link from "next/link";
import { formatPeso, lowestPrice, type Keyboard } from "@/content/keyboards";
import { stageColor, themeById } from "@/keyboard/themes";
import { testLink } from "@/typing/choice";

export function ProductCard({ keyboard }: { keyboard: Keyboard }) {
  const { slug, name, size, short, theme } = keyboard;
  return (
    <div>
      <Link href={`/keyboards/${slug}`} className="group block rounded-2xl outline-offset-4">
        <div className="relative aspect-[8/5] overflow-hidden rounded-2xl" style={{ backgroundColor: stageColor(themeById(theme)) }}>
          <Image
            src={`/keyboards/${slug}.webp`}
            alt={`${name} keyboard, ${size}`}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="scale-[1.16] object-cover transition-transform duration-500 ease-out group-hover:scale-[1.22] motion-reduce:transition-none"
          />
        </div>
        <div className="mt-4 flex items-baseline justify-between gap-4">
          <h4 className="font-display text-2xl font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{name}</h4>
          <p className="font-medium tabular-nums">From {formatPeso(lowestPrice(keyboard))}</p>
        </div>
        <p className="mt-1 text-muted"><span className="font-medium text-ink">{size}.</span> {short}</p>
      </Link>
      <Link href={testLink(slug)} aria-label={`Test ${name}`} className="keycap mt-4">Test</Link>
    </div>
  );
}
