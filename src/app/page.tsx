import Link from "next/link";
import { Hero } from "@/components/Hero";
import { Inside } from "@/components/Inside";
import { LayoutOutline, WIDEST } from "@/components/LayoutOutline";
import { ProductCard } from "@/components/ProductCard";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { caseWidthCm, KEYBOARDS } from "@/content/keyboards";
import { LAYOUTS } from "@/keyboard/layout";
import { themeById } from "@/keyboard/themes";

const GROUPS = [
  { id: "compact", title: "Compact", text: "Everything sits together, so you get more desk and your mouse stays close." },
  { id: "wide", title: "Wide", text: "Arrows and navigation keys stand apart from the letters, so you can find them by feel." },
] as const;

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />

        <section id="keyboards" className="scroll-mt-4">
          <div className="mx-auto max-w-[1400px] px-5 pt-20 sm:px-8">
            <h2 className="font-display text-5xl font-extrabold tracking-tight sm:text-6xl">Six keyboards, two shapes</h2>
          </div>
          {GROUPS.map(({ id, title, text }) => (
            <div key={id} className={id === "wide" ? "bg-paper" : ""}>
              <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
                <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
                  <h3 className="font-display text-3xl font-bold">{title}</h3>
                  <p className="text-lg text-muted">{text}</p>
                </div>
                <div className="mt-7 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                  {KEYBOARDS.filter((k) => k.group === id).map((k) => <ProductCard key={k.slug} keyboard={k} />)}
                </div>
              </div>
            </div>
          ))}
        </section>

        <Inside />

        <section id="sizes" className="scroll-mt-4">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
            <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">How much desk do you have?</h2>
            <p className="mt-3 text-lg text-muted">All six, drawn to the same scale.</p>
            <ul className="mt-10 divide-y divide-line border-y border-line">
              {KEYBOARDS.map((k) => (
                <li key={k.slug}>
                  <Link href={`/keyboards/${k.slug}`} className="group grid items-center gap-x-10 gap-y-3 py-6 sm:grid-cols-[minmax(0,1fr)_230px]">
                    <span className="block" style={{ width: `${((LAYOUTS[k.layout].width + 0.8) / WIDEST) * 100}%` }}>
                      <LayoutOutline layout={k.layout} theme={themeById(k.theme)} />
                    </span>
                    <span>
                      <span className="block font-display text-2xl font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{k.name}</span>
                      <span className="block text-muted">{caseWidthCm(k.layout).toFixed(1)} cm wide, {LAYOUTS[k.layout].keys.length} keys</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
