import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { ProductViewer } from "@/components/ProductViewer";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { formatPeso, keyboardBySlug, KEYBOARDS, specsFor } from "@/content/keyboards";

type Props = PageProps<"/keyboards/[slug]">;

// Only these six exist, all built ahead of time; any other address is a 404.
export const dynamicParams = false;
export const generateStaticParams = () => KEYBOARDS.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const keyboard = keyboardBySlug((await params).slug);
  return keyboard ? { title: `${keyboard.name}, ${keyboard.size} keyboard`, description: keyboard.short } : {};
}

export default async function KeyboardPage({ params }: Props) {
  const keyboard = keyboardBySlug((await params).slug);
  if (!keyboard) notFound();
  const others = KEYBOARDS.filter((k) => k.group === keyboard.group && k.slug !== keyboard.slug);

  return (
    <>
      <SiteHeader />
      <main>
        <ProductViewer key={keyboard.slug} keyboard={keyboard}>
          <Link href="/#keyboards" className="font-medium underline underline-offset-4">All keyboards</Link>
          <h1 className="mt-5 font-display text-6xl font-extrabold leading-none tracking-tight">{keyboard.name}</h1>
          <p className="mt-2 text-lg text-muted">{keyboard.size}</p>
          <p className="mt-4 text-3xl font-medium tabular-nums">{formatPeso(keyboard.price)}</p>
          <p className="mt-1 text-sm text-muted">Sample price. This is a demo, so nothing is for sale.</p>
          <p className="mt-5 text-lg leading-relaxed">{keyboard.description}</p>
        </ProductViewer>

        <section className="border-t border-line bg-paper">
          <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
            <h2 className="font-display text-4xl font-extrabold tracking-tight">Details</h2>
            <dl className="mt-6 grid gap-x-12 sm:grid-cols-2">
              {specsFor(keyboard).map(([name, value]) => (
                <div key={name} className="flex justify-between gap-6 border-b border-line py-3.5">
                  <dt className="text-muted">{name}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
          <h2 className="font-display text-4xl font-extrabold tracking-tight">Other {keyboard.group} keyboards</h2>
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2">
            {others.map((k) => <ProductCard key={k.slug} keyboard={k} />)}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
