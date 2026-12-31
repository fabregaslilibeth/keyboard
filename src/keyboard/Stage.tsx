"use client";

import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { EffectComposer, N8AO, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { HalfFloatType, MathUtils, Vector3, WebGLRenderTarget } from "three";
import type { Apart } from "./apart";
import { caseSize } from "./geometry";
import "./warnings";
import { Keyboard } from "./Keyboard";
import { LAYOUTS, position, type Layout, type LayoutId } from "./layout";
import type { Theme } from "./themes";
import type { KeyTypeId } from "./types";
import type { Typed } from "./useTyping";

// Scene units are centimeters; the model is in millimeters.
export type ViewName = "full" | "close" | "side" | "hero" | "inside";
export type View = { name: ViewName; count: number };

type Pose = { from: Vector3; to: Vector3 };

/** Where the camera goes for each view, sized to the keyboard and the screen's shape. */
function poseFor(layout: Layout, name: ViewName, aspect: number): Pose {
  const width = (caseSize(layout).a * 2) / 10;
  if (name === "close") {
    const key = layout.keys.find((k) => k.code === "KeyD")!;
    const { x, z } = position(layout, key);
    const to = new Vector3(x / 10 + 0.4, 2.6, z / 10 + 0.4);
    return { to, from: to.clone().add(new Vector3(-1.6, 4, 6)) };
  }
  const [to, direction, fill] = {
    full: [new Vector3(0, 0.6, 0.9), new Vector3(0.17, 0.6, 0.78), 1.42],
    side: [new Vector3(0, 0.4, 0), new Vector3(-0.64, 0.26, 0.72), 1.36],
    hero: [new Vector3(0, 0.8, 0.6), new Vector3(-0.1, 0.62, 0.78), 1.36],
    inside: [new Vector3(0, 0.6, 0), new Vector3(0.5, 0.42, 0.76), 1.35],
  }[name] as [Vector3, Vector3, number];
  const distance = Math.max((width * fill) / (0.536 * aspect), 30);
  return { to, from: to.clone().addScaledVector(direction.normalize(), distance) };
}

/** Coming apart makes the keyboard taller, so look higher and step back. */
function apartOffset({ from, to }: Pose, amount: number): Pose {
  const back = from.clone().sub(to).normalize().multiplyScalar(amount * 27);
  return { from: back.setY(back.y + amount * 2), to: new Vector3(0, amount * 6.6, 0) };
}

type RigProps = { layout: Layout; view: View; apart: Apart; interactive: boolean };

function CameraRig({ layout, view, apart, interactive }: RigProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / s.size.height);
  const target = useRef(new Vector3());
  const glide = useRef<Pose | null>(null);
  const risen = useRef(0);
  const lastView = useRef<View | null>(null);
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => apart.subscribe(invalidate), [apart, invalidate]);

  useEffect(() => {
    const pose = poseFor(layout, view.name, aspect);
    const move = apartOffset(pose, risen.current);
    pose.from.add(move.from);
    pose.to.add(move.to);
    const jump = lastView.current === null || lastView.current === view || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lastView.current = view;
    if (jump) {
      camera.position.copy(pose.from);
      target.current.copy(pose.to);
      controls.current?.target.copy(pose.to);
      camera.lookAt(pose.to);
      glide.current = null;
    } else glide.current = pose;
    invalidate();
  }, [camera, layout, view, aspect, invalidate]);

  useFrame((_, rawDelta) => {
    // Time passes between drawings, so the first step after a rest can be long.
    const delta = Math.min(rawDelta, 0.05);
    const orbit = controls.current;
    const looking = orbit?.target ?? target.current;
    let rise = MathUtils.damp(risen.current, apart.current, 7, delta);
    if (Math.abs(rise - apart.current) < 0.0005) rise = apart.current;
    const change = rise - risen.current;
    risen.current = rise;
    if (Math.abs(change) > 1e-6) {
      const move = apartOffset({ from: camera.position, to: looking }, change);
      camera.position.add(move.from);
      looking.add(move.to);
      glide.current?.from.add(move.from);
      glide.current?.to.add(move.to);
    }
    if (glide.current) {
      const step = 1 - Math.exp(-5 * delta);
      camera.position.lerp(glide.current.from, step);
      looking.lerp(glide.current.to, step);
      if (camera.position.distanceTo(glide.current.from) < 0.02) glide.current = null;
    }
    if (glide.current || rise !== apart.current) invalidate();
    if (orbit) orbit.update();
    else camera.lookAt(looking);
  });

  if (!interactive) return null;
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      minDistance={2.6}
      maxDistance={230}
      maxPolarAngle={MathUtils.degToRad(88)}
      enablePan={false}
      onStart={() => { glide.current = null; }}
    />
  );
}

/** Kept apart from the rest: re-rendering it would rebuild all the reflections. */
const Lights = memo(function Lights({ small }: { small: boolean }) {
  const shadow = small ? 2048 : 4096;
  return (
    <>
      <Environment resolution={512} frames={1} environmentIntensity={0.9}>
        <color attach="background" args={["#6b6a68"]} />
        {/* Overhead softbox toward the back, so key tops shade from back to front */}
        <Lightformer form="rect" intensity={2.6} position={[0, 9, -9]} scale={[20, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={4.5} color="#fff1de" position={[-12, 5, 2]} scale={[2.5, 9, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={2.4} color="#e6efff" position={[12, 5, 0]} scale={[2.5, 9, 1]} target={[0, 0, 0]} />
        {/* Light table: gives the metal sides something bright to reflect */}
        <Lightformer form="rect" intensity={1.1} color="#f3efe8" position={[0, -5, 0]} scale={[60, 60, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.7} position={[0, 1.6, 14]} scale={[26, 1.2, 1]} target={[0, 0, 0]} />
      </Environment>
      <directionalLight position={[-20, 26, -16]} intensity={1.7} color="#fff0dc" castShadow shadow-mapSize={[shadow, shadow]} shadow-bias={-0.0002} shadow-normalBias={0.015} shadow-radius={5}>
        <orthographicCamera attach="shadow-camera" args={[-31, 31, 28, -24, 1, 90]} />
      </directionalLight>
    </>
  );
});

/** The soft shadow under the case. It only changes once the keyboard comes apart, so until then it is drawn once. */
const GroundShadow = memo(function GroundShadow({ small, apart }: { small: boolean; apart: Apart }) {
  const [moving, setMoving] = useState(() => apart.current > 0);
  useEffect(() => apart.subscribe(() => setMoving(true)), [apart]);
  return <ContactShadows position={[0, 0.01, 0]} scale={[70, 45]} far={5} blur={2.2} opacity={0.5} resolution={small ? 512 : 1024} frames={moving ? Infinity : 3} />;
});

/** Prepares the materials in the background, so the page doesn't freeze on the first frame. */
function Prepare({ onPrepared }: { onPrepared: () => void }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    let current = true;
    // The effects draw into an image, not the screen, and materials are compiled differently for each.
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
    gl.setRenderTarget(target);
    const compiled = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    void compiled.catch(() => {}).then(() => {
      target.dispose();
      if (current) onPrepared();
    });
    return () => { current = false; };
  }, [gl, scene, camera, onPrepared]);
  return null;
}

/** Reports once the keyboard has actually been drawn. */
function ReadySignal({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
  const frames = useRef(0);
  const canvas = useThree((s) => s.gl.domElement);
  const frameloop = useThree((s) => s.frameloop);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (frameloop !== "never") invalidate();
  }, [frameloop, invalidate]);
  useFrame(({ gl }) => {
    if (frames.current >= 3) return;
    gl.shadowMap.needsUpdate = true;
    if (++frames.current === 3) onReady();
    else invalidate();
  });
  useEffect(() => {
    canvas.addEventListener("webglcontextlost", onLost);
    return () => canvas.removeEventListener("webglcontextlost", onLost);
  }, [canvas, onLost]);
  return null;
}

export type StageProps = {
  layout: LayoutId;
  type?: KeyTypeId;
  theme: Theme;
  view: View;
  apart: Apart;
  /** Rotate and zoom. Off where the page needs to scroll over the keyboard. */
  interactive: boolean;
  /** Draws (when something changes) and reacts to typing only while on screen. */
  visible: boolean;
  typing: boolean;
  label: string;
  onType?: (typed: Typed) => void;
  onReady: () => void;
  onLost: () => void;
};

export default memo(function Stage({ layout: id, type = "mechanical", theme, view, apart, interactive, visible, typing, label, onType, onReady, onLost }: StageProps) {
  const layout = LAYOUTS[id];
  const [font, setFont] = useState<string>();
  const [prepared, setPrepared] = useState(false);
  const onPrepared = useCallback(() => setPrepared(true), []);
  const small = useMemo(() => Math.min(window.innerWidth, window.innerHeight) < 768, []);

  // Legends are drawn with the page's font, so wait for it.
  useEffect(() => {
    const family = getComputedStyle(document.body).fontFamily;
    void document.fonts.load(`600 100px ${family}`, "Aa1").finally(() => setFont(family));
  }, []);

  return (
    <Canvas
      shadows="percentage"
      // Shadows are redrawn only when parts move; the keyboard asks for that itself.
      onCreated={({ gl }) => { gl.shadowMap.autoUpdate = false; }}
      dpr={[1, 1.5]}
      frameloop={visible && prepared ? "demand" : "never"}
      camera={{ fov: 30, near: 0.5, far: 500 }}
      style={{ touchAction: interactive ? "none" : "pan-y" }}
      role="img"
      aria-label={label}
    >
      <color attach="background" args={[theme.background]} />
      <CameraRig layout={layout} view={view} apart={apart} interactive={interactive} />
      <Lights small={small} />
      {font && (
        <>
          <group scale={0.1}>
            <Keyboard layout={layout} type={type} theme={theme} font={font} active={visible && typing} apart={apart} onType={onType} />
          </group>
          <GroundShadow small={small} apart={apart} />
          <Prepare onPrepared={onPrepared} />
          <ReadySignal onReady={onReady} onLost={onLost} />
        </>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <shadowMaterial opacity={0.2} />
      </mesh>
      <EffectComposer multisampling={4}>
        <N8AO aoRadius={0.9} distanceFalloff={0.5} intensity={2.2} quality={small ? "performance" : "medium"} halfRes={small} />
        <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      </EffectComposer>
    </Canvas>
  );
});
