import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { TypingTest } from "@/components/TypingTest";
import { choiceFrom } from "@/typing/choice";

export const metadata: Metadata = {
  title: "Typing test",
  description: "Check your typing speed and accuracy on a live 3D keyboard, and hear how each one sounds.",
};

export default async function TypingTestPage({ searchParams }: PageProps<"/typing-test">) {
  const choice = choiceFrom(await searchParams);
  return (
    <>
      <SiteHeader />
      <main><TypingTest key={Object.values(choice).join()} choice={choice} /></main>
      <SiteFooter />
    </>
  );
}
