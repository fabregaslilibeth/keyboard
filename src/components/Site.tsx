import Link from "next/link";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-x-8 gap-y-1 px-5 py-4 sm:px-8">
      <Link href="/" className="rounded-lg"><Logo className="h-10 w-auto" /></Link>
      <nav aria-label="Main" className="flex gap-5 font-medium sm:gap-6">
        <Link href="/#keyboards" className="py-2 hover:underline hover:underline-offset-4">Keyboards</Link>
        <Link href="/#inside" className="py-2 hover:underline hover:underline-offset-4">Inside</Link>
        <Link href="/#sizes" className="py-2 hover:underline hover:underline-offset-4">Sizes</Link>
        <Link href="/typing-test" className="py-2 hover:underline hover:underline-offset-4">Typing test</Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-end justify-between gap-6 px-5 py-12 sm:px-8">
        <div>
          <Logo className="h-12 w-auto" />
          <p className="mt-2 max-w-md text-white/80">A fictional keyboard brand made for a portfolio: prices are samples and nothing here is for sale.</p>
        </div>
        <Link href="/#keyboards" className="py-2 font-medium underline underline-offset-4">See all six keyboards</Link>
      </div>
    </footer>
  );
}
