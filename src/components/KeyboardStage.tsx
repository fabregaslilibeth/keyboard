"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { stageColor } from "@/keyboard/themes";
import type { StageProps } from "@/keyboard/Stage";

const Stage = dynamic(() => import("@/keyboard/Stage"), { ssr: false });

let webGL: boolean | undefined;
function hasWebGL() {
  if (webGL === undefined) {
    const context = document.createElement("canvas").getContext("webgl2");
    webGL = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webGL;
}
const neverChanges = () => () => {};

class Catch extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Props = Omit<StageProps, "visible" | "onReady" | "onLost"> & { poster: string; /** For a keyboard at the top of a page. */ eager?: boolean; sizes?: string; className?: string };

/** The live keyboard, with a still picture until it is ready or if 3D isn't available. */
export function KeyboardStage({ poster, eager, sizes = "100vw", className = "", ...stage }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [stopped, setStopped] = useState(false);
  const supported = useSyncExternalStore<boolean | null>(neverChanges, hasWebGL, () => null);

  useEffect(() => {
    const element = frame.current!;
    // Load a little before it scrolls into view; draw only while it's on screen.
    const loader = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: "600px" });
    const watcher = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    loader.observe(element);
    watcher.observe(element);
    return () => {
      loader.disconnect();
      watcher.disconnect();
    };
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onLost = useCallback(() => {
    setStopped(true);
    setReady(false);
  }, []);
  const show3D = supported && near && !stopped;

  return (
    <div ref={frame} className={`relative overflow-hidden ${className}`} style={{ backgroundColor: stageColor(stage.theme) }}>
      {show3D && (
        <Catch onError={onLost}>
          <div className="absolute inset-0"><Stage {...stage} visible={visible} onReady={onReady} onLost={onLost} /></div>
        </Catch>
      )}
      {!ready && <div className="pointer-events-none absolute inset-0"><Image src={poster} alt={stage.label} fill sizes={sizes} loading={eager ? "eager" : "lazy"} className="object-contain" /></div>}
      {(supported === false || stopped) && (
        <div role="status" className="absolute inset-x-4 bottom-4 mx-auto flex w-fit items-center gap-4 rounded-xl bg-white px-5 py-3 text-sm">
          <p>{stopped ? "The 3D view stopped." : "Your browser can’t show the 3D view, so here is a picture."}</p>
          {stopped && <button type="button" className="keycap keycap-small" onClick={() => setStopped(false)}>Try again</button>}
        </div>
      )}
    </div>
  );
}
