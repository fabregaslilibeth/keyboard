import Link from "next/link";
import { BRAND } from "@/content/keyboards";

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-1 px-5 py-4 sm:px-8">
      <Link href="/" className="font-display text-2xl font-extrabold tracking-tight">{BRAND}</Link>
      <nav aria-label="Main" className="flex gap-6 font-medium">
        <Link href="/#keyboards" className="py-2 hover:underline hover:underline-offset-4">Keyboards</Link>
        <Link href="/#inside" className="py-2 hover:underline hover:underline-offset-4">Inside</Link>
        <Link href="/#sizes" className="py-2 hover:underline hover:underline-offset-4">Sizes</Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-end justify-between gap-6 px-5 py-12 sm:px-8">
        <div>
          <p className="font-display text-2xl font-extrabold">{BRAND}</p>
          <p className="mt-2 max-w-md text-white/80">Filipino for the clatter something makes. A fictional brand made for a portfolio: prices are samples and nothing here is for sale.</p>
        </div>
        <Link href="/#keyboards" className="py-2 font-medium underline underline-offset-4">See all six keyboards</Link>
      </div>
    </footer>
  );
}
