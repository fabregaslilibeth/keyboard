"use client";

import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { CylinderGeometry, Group, InstancedMesh, MathUtils, Matrix4, Shape, ExtrudeGeometry, type BufferGeometry, type Material, type Mesh } from "three";
import type { Apart } from "./apart";
import { caseSize, floorDepth, modelFor, pcbSize, TILT } from "./geometry";
import { position, stabilizerOffset, type Layout, type Role } from "./layout";
import { legendAtlas, pcbTexture } from "./legends";
import { grainMaterial } from "./materials";
import type { Theme } from "./themes";
import type { KeyTypeId } from "./types";
import { useTyping, type Typed } from "./useTyping";

const TRAVEL = 3.6;
const CAP_REST = 6.4;

// How far each layer rises (mm) when the keyboard is fully apart.
const LIFT = { bottom: 0, pcb: 26, plate: 44, frame: 62, springs: 82, stems: 97, tops: 113, caps: 136 };
type Layer = keyof typeof LIFT;

const matrix = new Matrix4();

type Spot = { x: number; z: number; turned?: boolean };
const place = ({ x, z, turned }: Spot) => (turned ? matrix.makeRotationY(Math.PI / 2) : matrix.identity()).setPosition(x, 0, z);

type PartsProps = { geometry: BufferGeometry; material: Material; at: Spot[]; meshRef?: (mesh: InstancedMesh | null) => void };

function Parts({ geometry, material, at, meshRef }: PartsProps) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    at.forEach((spot, i) => ref.current?.setMatrixAt(i, place(spot)));
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
    meshRef?.(ref.current);
  }, [at, meshRef]);
  return <instancedMesh ref={ref} args={[geometry, material, at.length]} castShadow receiveShadow frustumCulled={false} />;
}

function usbShape(a: number, b: number) {
  const s = new Shape();
  s.absarc(a - b, 0, b, -Math.PI / 2, Math.PI / 2, false);
  s.absarc(-(a - b), 0, b, Math.PI / 2, 1.5 * Math.PI, false);
  return s;
}

/** Shapes that are the same on every keyboard. */
const HARDWARE = {
  screw: new CylinderGeometry(2.6, 2.6, 1.2, 28),
  hex: new CylinderGeometry(1.3, 1.3, 1.3, 6),
  foot: new CylinderGeometry(5.5, 6, 1.6, 36),
  usbRing: new ExtrudeGeometry(usbShape(5.4, 2.4), { depth: 0.8, bevelSize: 0.2, bevelThickness: 0.2, curveSegments: 20 }),
  usbHole: new ExtrudeGeometry(usbShape(4.4, 1.5), { depth: 1.3, bevelEnabled: false, curveSegments: 20 }),
};

type KeyboardProps = {
  layout: Layout;
  /** What sits under the keycaps. */
  type: KeyTypeId;
  theme: Theme;
  font: string;
  /** Whether it reacts to the visitor's typing. */
  active: boolean;
  /** How far apart the layers are, 0 to 1. Read every frame. */
  apart: Apart;
  onType?: (typed: Typed) => void;
};

export function Keyboard({ layout, type, theme, font, active, apart, onType }: KeyboardProps) {
  const invalidate = useThree((s) => s.invalidate);
  const { held, press } = useTyping(layout, type, active, onType, invalidate);
  const layers = useRef<Partial<Record<Layer, Group | null>>>({});
  const pins = useRef<Group | null>(null);
  const caps = useRef<(Mesh | null)[]>([]);
  const stems = useRef<InstancedMesh | null>(null);
  const springs = useRef<InstancedMesh | null>(null);
  const magnets = useRef<InstancedMesh | null>(null);
  const partsChanged = useRef(false);
  const depth = useRef(new Float32Array(layout.keys.length));
  const open = useRef(0);
  const g = modelFor(layout);
  const spots = useMemo(() => layout.keys.map((key) => position(layout, key)), [layout]);

  const m = useMemo(() => {
    const atlas = legendAtlas(layout, font);
    const cap = () => grainMaterial({ roughness: 0.58, specularIntensity: 0.55 }, { scale: 7, strength: 0.16 }, { atlas, color: "#000" });
    return {
      atlas,
      cap: { alpha: cap(), mod: cap(), accent: cap() } satisfies Record<Role, Material>,
      case: grainMaterial({ metalness: 1, roughness: 0.42 }, { scale: 9, strength: 0.2 }),
      plate: grainMaterial({ metalness: 1, roughness: 0.32 }, { scale: 6, strength: 0.1 }),
      housing: grainMaterial({ color: "#23242a", roughness: 0.42 }, { scale: 6, strength: 0.05 }),
      clear: grainMaterial({ color: "#f4f6f8", roughness: 0.18, transparent: true, opacity: 0.55, clearcoat: 0.6 }, { scale: 4, strength: 0.02 }),
      stem: grainMaterial({ roughness: 0.36 }, { scale: 5, strength: 0.03 }),
      steel: grainMaterial({ color: "#d9dbde", metalness: 1, roughness: 0.2 }, { scale: 8, strength: 0.03 }),
      rubber: grainMaterial({ color: "#c9d3d6", roughness: 0.75 }, { scale: 5, strength: 0.05 }),
      light: grainMaterial({ color: "#ff4a3a", emissive: "#ff2a1a", emissiveIntensity: 1.6, roughness: 0.4 }, { scale: 5, strength: 0 }),
      copper: grainMaterial({ color: "#d08a55", metalness: 1, roughness: 0.28 }, { scale: 8, strength: 0.03 }),
      dark: grainMaterial({ color: "#0c0c0e", roughness: 0.75 }, { scale: 5, strength: 0.1 }),
      pcb: grainMaterial({ map: pcbTexture(layout, font), roughness: 0.5, specularIntensity: 0.4 }, { scale: 4, strength: 0.02 }),
    };
  }, [layout, font]);

  useEffect(() => () => {
    const { cap, atlas, ...rest } = m;
    for (const material of [...Object.values(cap), ...Object.values(rest)]) {
      if ("map" in material) material.map?.dispose();
      material.dispose();
    }
    atlas.dispose();
  }, [m]);

  useLayoutEffect(() => {
    for (const role of ["alpha", "mod", "accent"] as const) {
      m.cap[role].color.set(theme[role]);
      m.cap[role].userData.legendColor.value.set(theme[`${role}Legend`]);
    }
    m.case.color.set(theme.case);
    m.plate.color.set(theme.plate);
    m.stem.color.set(theme.stem);
  }, [m, theme]);

  useLayoutEffect(() => {
    partsChanged.current = true;
    invalidate();
  }, [type, invalidate]);

  const long = useMemo(() => layout.keys.flatMap((key) => {
    const offset = stabilizerOffset(key);
    return offset ? [{ code: key.code, offset, turned: key.depth > 1, ...position(layout, key) }] : [];
  }), [layout]);
  const stabilizers = useMemo<Spot[]>(() => long.flatMap(({ x, z, offset, turned }) =>
    [-offset, offset].map((d) => (turned ? { x, z: z + d, turned } : { x: x + d, z }))), [long]);
  const { a, b } = caseSize(layout);
  const board = pcbSize(layout);
  const screws = [-1, -0.34, 0.34, 1].flatMap((sx) => [-1, 1].map((sz) => ({ x: sx * (a - 9), z: sz * (b - 9) })));

  useFrame(({ gl }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    // The scene is drawn only on request, so keep asking until everything has settled.
    const opening = open.current !== apart.current;
    if (opening) {
      open.current = MathUtils.damp(open.current, apart.current, 7, delta);
      if (Math.abs(open.current - apart.current) < 0.0005) open.current = apart.current;
    }
    for (const [name, group] of Object.entries(layers.current)) if (group) group.position.y = LIFT[name as Layer] * open.current;

    // Nothing can see these while the case is closed, so don't spend time drawing them.
    for (const hidden of [layers.current.pcb, layers.current.springs, pins.current]) if (hidden) hidden.visible = open.current > 0;

    let moved = false;
    for (let i = 0; i < layout.keys.length; i++) {
      const goal = held[i] * TRAVEL;
      const before = depth.current[i];
      if (before === goal) continue;
      let next = MathUtils.damp(before, goal, held[i] ? 60 : 34, delta);
      if (Math.abs(next - goal) < 0.01) next = goal;
      depth.current[i] = next;
      moved = true;
      caps.current[i]?.position.setY(CAP_REST - next);
      const { x, z } = spots[i];
      matrix.makeTranslation(x, -next, z);
      stems.current?.setMatrixAt(i, matrix);
      magnets.current?.setMatrixAt(i, matrix);
      const squash = 1 - next / 11;
      springs.current?.setMatrixAt(i, matrix.makeScale(1, squash, 1).setPosition(x, (squash - 1) * 4.5, z));
    }
    if (moved) {
      if (stems.current) stems.current.instanceMatrix.needsUpdate = true;
      if (magnets.current) magnets.current.instanceMatrix.needsUpdate = true;
      if (springs.current) springs.current.instanceMatrix.needsUpdate = true;
    }
    if (moved || opening || partsChanged.current) {
      partsChanged.current = false;
      gl.shadowMap.needsUpdate = true;
      invalidate();
    }
  });

  const lift = floorDepth(layout, 0) + 9 + 1.6;

  return (
    <group position={[0, lift, 0]} rotation={[TILT, 0, 0]}>
      <group ref={(group) => { layers.current.bottom = group; }}>
        <mesh geometry={g.bottom} material={m.case} castShadow receiveShadow />
        <group rotation={[-TILT, 0, 0]}>
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} geometry={HARDWARE.foot} material={m.dark} position={[sx * (a - 22), -lift + 1.1, sz * (b - 14)]} />
          )))}
        </group>
        <group position={[-a + 40, -14.5, -b + 0.3]} rotation={[0, Math.PI, 0]}>
          <mesh geometry={HARDWARE.usbRing} material={m.steel} />
          <mesh geometry={HARDWARE.usbHole} material={m.dark} />
        </group>
        {screws.map(({ x, z }) => (
          <group key={`${x},${z}`} position={[x, -8.6, z]}>
            <mesh geometry={HARDWARE.screw} material={m.steel} castShadow />
            <mesh geometry={HARDWARE.hex} material={m.dark} position={[0, 0.02, 0]} />
          </group>
        ))}
      </group>
      <group ref={(group) => { layers.current.pcb = group; }}>
        <mesh geometry={g.pcb} material={m.pcb} castShadow receiveShadow />
        {(type === "optical" || type === "magnetic") && <Parts key={type} geometry={g.sensor} material={type === "optical" ? m.light : m.dark} at={spots} />}
        <mesh material={m.dark} position={[board.width / 2 - 36, -4.6, -board.height / 2 + 2.6]} castShadow><boxGeometry args={[5, 0.9, 4]} /></mesh>
        <mesh material={m.steel} position={[-a + 40, -3.6, -board.height / 2 + 4]} castShadow><boxGeometry args={[9, 3, 7]} /></mesh>
      </group>
      <group ref={(group) => { layers.current.plate = group; }}>
        <mesh geometry={g.plate} material={m.plate} castShadow receiveShadow />
        {type !== "membrane" && <Parts geometry={g.housingBottom} material={m.housing} at={spots} />}
        <group ref={pins}>{type === "mechanical" && <Parts geometry={g.pins} material={m.copper} at={spots} />}</group>
        <Parts geometry={g.stabilizer} material={m.housing} at={stabilizers} />
        {long.map(({ code, x, z, offset, turned }) => (
          <group key={code} position={[x, 1.6, z]} rotation={[0, turned ? Math.PI / 2 : 0, 0]}>
            <mesh material={m.steel} position={[0, 0, 6.6]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.75, 0.75, offset * 2 + 4, 12]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={(group) => { layers.current.frame = group; }}>
        <mesh geometry={g.frame} material={m.case} castShadow receiveShadow />
      </group>
      <group ref={(group) => { layers.current.springs = group; }}>
        {type === "membrane"
          ? <Parts key="domes" geometry={g.dome} material={m.rubber} at={spots} meshRef={(mesh) => { springs.current = mesh; }} />
          : <Parts key="springs" geometry={g.spring} material={m.steel} at={spots} meshRef={(mesh) => { springs.current = mesh; }} />}
      </group>
      <group ref={(group) => { layers.current.stems = group; }}>
        <Parts key={type} geometry={g.stem} material={type === "membrane" ? m.housing : type === "optical" ? m.clear : m.stem} at={spots} meshRef={(mesh) => { stems.current = mesh; }} />
        {type === "magnetic" && <Parts geometry={g.magnet} material={m.steel} at={spots} meshRef={(mesh) => { magnets.current = mesh; }} />}
      </group>
      <group ref={(group) => { layers.current.tops = group; }}>{type !== "membrane" && <Parts geometry={g.housingTop} material={m.clear} at={spots} />}</group>
      <group ref={(group) => { layers.current.caps = group; }}>
        {layout.keys.map((key, i) => (
          <mesh
            key={key.code}
            ref={(mesh) => { caps.current[i] = mesh; }}
            geometry={g.caps[i]}
            material={m.cap[key.role]}
            position={[spots[i].x, CAP_REST, spots[i].z]}
            castShadow
            receiveShadow
            onPointerDown={(event: ThreeEvent<PointerEvent>) => { event.stopPropagation();
              press(i, true);
              const text = key.legend[key.legend.length - 1];
              if (key.code === "Backspace" || key.code === "Enter") onType?.({ action: key.code });
              else if (key.code === "Space") onType?.({ character: " " });
              else if (key.role === "alpha" && text.length === 1) onType?.({ character: text.toLowerCase() });
            }}
          />
        ))}
      </group>
    </group>
  );
}
