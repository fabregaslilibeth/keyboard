import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { TypingTest } from "@/components/TypingTest";

export const metadata: Metadata = {
  title: "Typing test",
  description: "Check your typing speed and accuracy on a live 3D keyboard, and hear how each one sounds.",
};

export default function TypingTestPage() {
  return (
    <>
      <SiteHeader />
      <main><TypingTest /></main>
      <SiteFooter />
    </>
  );
}
