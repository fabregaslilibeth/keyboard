import {
  BoxGeometry, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CylinderGeometry, ExtrudeGeometry, LatheGeometry, Path, Shape, TubeGeometry, Vector2, Vector3,
} from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { position, stabilizerOffset, UNIT, type Key, type Layout } from "./layout";

// ---------- Keycaps ----------

// Height and top tilt (degrees, positive = back edge higher) for each row, like a sculpted "Cherry" profile.
const PROFILE = [
  { height: 9.6, tilt: 7 },
  { height: 8.3, tilt: 6 },
  { height: 7.5, tilt: 1 },
  { height: 7.7, tilt: -6 },
  { height: 7.7, tilt: -6 },
];
const FILLET = 1.1;
const CORNER = 5;
const EDGE = 12;

/** Points around a rounded rectangle; always the same count, so rings can be joined. */
function ring(a: number, b: number, r: number): [number, number][] {
  const radius = Math.min(r, a, b);
  const points: [number, number][] = [];
  const corners: [number, number, number][] = [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]];
  corners.forEach(([sx, sz, q], i) => {
    const cx = sx * (a - radius);
    const cz = sz * (b - radius);
    for (let k = 0; k <= CORNER; k++) {
      const angle = ((q + k / CORNER) * Math.PI) / 2;
      points.push([cx + radius * Math.cos(angle), cz + radius * Math.sin(angle)]);
    }
    const [x0, z0] = points[points.length - 1];
    const [nx, nz, nq] = corners[(i + 1) % 4];
    const start = (nq * Math.PI) / 2;
    const x1 = nx * (a - radius) + radius * Math.cos(start);
    const z1 = nz * (b - radius) + radius * Math.sin(start);
    for (let k = 1; k < EDGE; k++) points.push([x0 + ((x1 - x0) * k) / EDGE, z0 + ((z1 - z0) * k) / EDGE]);
  });
  return points;
}

/** One closed shell: hollow inside, bottom lip, sloped walls, rounded top edge and a dished top. */
function keycapGeometry(key: Key, index: number, grid: number): BufferGeometry {
  const { height } = PROFILE[key.profile];
  const tilt = PROFILE[key.profile].tilt / key.depth;
  const isSpace = key.code === "Space";
  const baseA = (key.width * UNIT - 0.95) / 2;
  const baseB = (key.depth * UNIT - 0.95) / 2;
  const topA = baseA - 2.85;
  const topB = baseB - 1.95;
  const back = -0.75; // the top sits slightly toward the back
  const slope = Math.tan((tilt * Math.PI) / 180);

  const top = (x: number, z: number) => {
    const u = x / topA;
    const v = (z - back) / topB;
    const dish = isSpace ? -0.9 * (1 - v * v) : 1.25 * (1 - u * u);
    return height - slope * (z - back) - dish;
  };
  const rim = (_x: number, z: number) => height - slope * (z - back);

  type RingSpec = { points: [number, number][]; y: (x: number, z: number) => number; top?: boolean };
  const rings: RingSpec[] = [];
  const wall = 1.4;
  const ceiling = height - 2.9;
  const flat = (y: number) => () => y;

  // Inside
  for (const s of [0, 0.5]) rings.push({ points: ring((topA - 0.4) * s, (topB - 0.4) * s, 1), y: flat(ceiling) });
  rings.push({ points: ring(topA - 0.5, topB - 0.5, 1), y: flat(ceiling) });
  rings.push({ points: ring(topA - 0.4, topB - 0.4, 1), y: flat(ceiling - 0.15) });
  rings.push({ points: ring(baseA - wall, baseB - wall, 0.8), y: flat(0.12) });
  // Bottom lip
  rings.push({ points: ring(baseA - wall + 0.1, baseB - wall + 0.1, 0.8), y: flat(0) });
  rings.push({ points: ring(baseA - 0.14, baseB - 0.14, 0.7), y: flat(0) });
  rings.push({ points: ring(baseA, baseB, 0.8), y: flat(0.14) });
  // Walls, very slightly curved
  const shifted = (a: number, b: number, r: number, dz: number) => ring(a, b, r).map(([x, z]) => [x, z + dz] as [number, number]);
  for (let i = 1; i <= 9; i++) {
    const t = i / 9;
    const inset = t + 0.1 * Math.sin(Math.PI * t) * -1;
    const a = baseA + (topA - baseA) * inset;
    const b = baseB + (topB - baseB) * inset;
    rings.push({
      points: shifted(a, b, 0.8 + 1.9 * t, back * inset),
      y: (x, z) => 0.14 + (rim(x, z) - FILLET - 0.14) * t,
    });
  }
  // Rounded top edge
  for (let i = 1; i <= 7; i++) {
    const phi = (i / 7) * (Math.PI / 2);
    const inset = FILLET * 0.75 * (1 - Math.cos(phi));
    rings.push({
      points: shifted(topA - inset, topB - inset, 2.7 - inset * 0.5, back),
      y: (x, z) => {
        const crown = top(x, z);
        const edge = rim(x, z) - FILLET;
        return edge + (crown - edge) * Math.sin(phi);
      },
    });
  }
  // Dished top
  const innerA = topA - FILLET * 0.75;
  const innerB = topB - FILLET * 0.75;
  for (const s of [0.95, 0.88, 0.78, 0.66, 0.53, 0.4, 0.26, 0.12, 0])
    rings.push({ points: shifted(innerA * s, innerB * s, 2.3 * s, back), y: top, top: true });

  const count = rings[0].points.length;
  const position: number[] = [];
  const legend: number[] = [];
  const cell = [index % grid, Math.floor(index / grid)];
  const areaLeft = -topA; // legends sit in a square at the top's left side
  const area = 12.4;
  rings.forEach(({ points, y, top: isTop }, r) => {
    const onTop = isTop || r >= rings.length - 9 - 3;
    for (const [x, z] of points) {
      position.push(x, y(x, z), z);
      const u = (x - areaLeft) / area;
      const v = (z - back + topB - 0.9) / area;
      legend.push((cell[0] + u) / grid, 1 - (cell[1] + v) / grid, onTop && u < 1 && v < 1 ? 1 : 0);
    }
  });
  const faces: number[] = [];
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      const a = r * count + i;
      const b = r * count + j;
      faces.push(a, a + count, b, b, a + count, b + count);
    }

  const shell = new BufferGeometry();
  shell.setAttribute("position", new BufferAttribute(new Float32Array(position), 3));
  shell.setAttribute("legend", new BufferAttribute(new Float32Array(legend), 3));
  shell.setIndex(faces);
  shell.computeVertexNormals();

  const parts = [shell];
  const plain = (geometry: BufferGeometry) => {
    geometry.deleteAttribute("uv");
    geometry.setAttribute("legend", new BufferAttribute(new Float32Array(geometry.getAttribute("position").count * 3), 3));
    parts.push(geometry);
  };
  // Post that grips the switch
  plain(new CylinderGeometry(2.75, 2.75, ceiling - 0.6, 24).translate(0, ceiling / 2 + 0.3, 0));
  // Homing bars on F and J
  if (key.code === "KeyF" || key.code === "KeyJ") {
    const bar = new CapsuleGeometry(0.42, 3.4, 6, 16).rotateZ(Math.PI / 2);
    plain(bar.translate(0, top(0, topB * 0.55 + back) + 0.08, topB * 0.55 + back));
  }
  return mergeGeometries(parts)!;
}

// ---------- Case ----------

const interior = (layout: Layout) => ({ a: (layout.width * UNIT) / 2 + 0.6, b: (layout.height * UNIT) / 2 + 0.6 });
const BORDER = 7;
const CASE_RADIUS = 9;
const CASE_TOP = 8.6;
/** Half the outer width and depth of the case. */
export const caseSize = (layout: Layout) => ({ a: interior(layout).a + BORDER, b: interior(layout).b + BORDER });
export const TILT = (6.5 * Math.PI) / 180;

function roundedRect<T extends Shape | Path>(path: T, a: number, b: number, r: number, cx = 0, cy = 0): T {
  path.moveTo(cx - a + r, cy - b);
  path.lineTo(cx + a - r, cy - b).absarc(cx + a - r, cy - b + r, r, -Math.PI / 2, 0, false);
  path.lineTo(cx + a, cy + b - r).absarc(cx + a - r, cy + b - r, r, 0, Math.PI / 2, false);
  path.lineTo(cx - a + r, cy + b).absarc(cx - a + r, cy + b - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(cx - a, cy - b + r).absarc(cx - a + r, cy - b + r, r, Math.PI, 1.5 * Math.PI, false);
  return path;
}

/** Traces a right-angled outline (in key units), grown by a small clearance and with rounded corners. */
function opening(layout: Layout, outline: [number, number][], clearance = 0.6, radius = 1.6): Path {
  const count = outline.length;
  const corners = outline.map(([u, v], i) => {
    const [pu, pv] = outline[(i + count - 1) % count];
    const [nu, nv] = outline[(i + 1) % count];
    // Outlines run clockwise as seen from above, so "outward" is to the left of travel.
    const outX = Math.sign(v - pv) + Math.sign(nv - v);
    const outZ = -Math.sign(u - pu) - Math.sign(nu - u);
    return [(u - layout.width / 2) * UNIT + outX * clearance, -((v - layout.height / 2) * UNIT + outZ * clearance)];
  });
  const path = new Path();
  corners.forEach(([x, y], i) => {
    const [px, py] = corners[(i + count - 1) % count];
    const [nx, ny] = corners[(i + 1) % count];
    const before = [x + Math.sign(px - x) * radius, y + Math.sign(py - y) * radius];
    const after = [x + Math.sign(nx - x) * radius, y + Math.sign(ny - y) * radius];
    if (i === 0) path.moveTo(before[0], before[1]);
    else path.lineTo(before[0], before[1]);
    path.quadraticCurveTo(x, y, after[0], after[1]);
  });
  path.closePath();
  return path;
}

/** Extrudes a flat outline upward, from y = bottom to y = top. */
function slab(shape: Shape, bottom: number, top: number, bevel = 0, segments = 3, curve = 14) {
  const geometry = new ExtrudeGeometry(shape, {
    depth: top - bottom - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelOffset: -bevel,
    bevelSegments: segments,
    curveSegments: curve,
  });
  geometry.translate(0, 0, bottom + bevel).rotateX(-Math.PI / 2);
  return geometry;
}

const smooth = (geometry: BufferGeometry, degrees = 32) => toCreasedNormals(geometry, (degrees * Math.PI) / 180);

function frameGeometry(layout: Layout) {
  const { a, b } = caseSize(layout);
  const shape = roundedRect(new Shape(), a, b, CASE_RADIUS);
  shape.holes.push(...layout.openings.map((outline) => opening(layout, outline)));
  return smooth(slab(shape, -6, CASE_TOP, 1.1, 4, 20));
}

/** The lower case is a wedge: its underside is cut level with the desk while the top stays at the typing angle. */
function bottomGeometry(layout: Layout) {
  const { a, b } = caseSize(layout);
  const inside = interior(layout);
  const slabTop = -9;
  const geometry = slab(roundedRect(new Shape(), a, b, CASE_RADIUS), slabTop - 10, slabTop, 1.4, 5, 20);
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const depth = (slabTop - position.getY(i)) / 10;
    position.setY(i, slabTop - depth * floorDepth(layout, position.getZ(i)));
  }
  const wall = roundedRect(new Shape(), a - 0.5, b - 0.5, CASE_RADIUS - 0.5);
  wall.holes.push(roundedRect(new Path(), inside.a + 1, inside.b + 1, 2));
  return smooth(mergeGeometries([geometry, slab(wall, slabTop - 1.6, -6.05, 0, 1, 20)])!);
}

/** Thickness of the lower case at depth z: thin in front, thick at the back. */
export const floorDepth = (layout: Layout, z: number) => 7 + (caseSize(layout).b - z) * Math.tan(TILT);

function plateGeometry(layout: Layout) {
  const { a, b } = interior(layout);
  const shape = roundedRect(new Shape(), a - 0.4, b - 0.4, 1.5);
  for (const key of layout.keys) {
    const { x, z } = position(layout, key);
    shape.holes.push(roundedRect(new Path(), 7, 7, 0.4, x, -z));
    const offset = stabilizerOffset(key);
    if (!offset) continue;
    for (const side of [-offset, offset])
      shape.holes.push(key.depth > 1 ? roundedRect(new Path(), 6.1, 3.35, 0.4, x, -z + side) : roundedRect(new Path(), 3.35, 6.1, 0.4, x + side, -z));
  }
  return smooth(slab(shape, -1.5, 0, 0.12, 1, 4));
}

function pcbGeometry(layout: Layout) {
  const inside = interior(layout);
  const geometry = slab(roundedRect(new Shape(), inside.a - 1, inside.b - 1, 2), -6.6, -5, 0, 1, 6);
  const position = geometry.getAttribute("position");
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / (2 * inside.a) + 0.5, 0.5 - position.getZ(i) / (2 * inside.b));
  return geometry;
}
export const pcbSize = (layout: Layout) => ({ width: 2 * interior(layout).a, height: 2 * interior(layout).b });

// ---------- Switches ----------

function box(w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  return new BoxGeometry(w, h, d).translate(x, y, z);
}
const flatMerge = (parts: BufferGeometry[]) => mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;

function housingBottomGeometry() {
  const lip = slab(roundedRect(new Shape(), 7.8, 7.8, 0.7), 0, 1, 0.2, 2, 4);
  const body = slab(roundedRect(new Shape(), 6.95, 6.95, 0.5), -5, 0, 0.3, 2, 4);
  return smooth(flatMerge([lip, body, new CylinderGeometry(1.95, 1.7, 3.2, 18).translate(0, -6.5, 0)]));
}

function housingTopGeometry() {
  const shape = roundedRect(new Shape(), 7, 7, 1);
  shape.holes.push(roundedRect(new Path(), 3.7, 2.9, 0.5));
  const shell = slab(shape, 1, 6.2, 0.35, 3, 5);
  const position = shell.getAttribute("position");
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    if (Math.max(Math.abs(x), Math.abs(z)) < 4.5) continue; // keep the stem hole straight
    const t = (position.getY(i) - 1) / 5.2;
    position.setX(i, x * (1 - 0.2 * t));
    position.setZ(i, z * (1 - 0.13 * t));
  }
  // Clip ridges on two sides
  return smooth(flatMerge([shell, box(3, 1.6, 0.5, 0, 2, 6.9), box(3, 1.6, 0.5, 0, 2, -6.9)]));
}

function stemGeometry() {
  const slider = slab(roundedRect(new Shape(), 3.45, 2.65, 0.5), 1.5, 6.4, 0.25, 2, 4);
  return smooth(flatMerge([
    slider,
    slab(roundedRect(new Shape(), 2.05, 0.62, 0.15), 6, 10, 0.14, 2, 3),
    slab(roundedRect(new Shape(), 0.55, 2.05, 0.15), 6, 10, 0.14, 2, 3),
    new CylinderGeometry(0.95, 0.8, 5, 14).translate(0, -0.6, 0),
  ]));
}

function springGeometry() {
  const turns = 9;
  const points = Array.from({ length: turns * 14 + 1 }, (_, i) => {
    const angle = (i / 14) * Math.PI * 2;
    return new Vector3(Math.cos(angle) * 1.9, (i / (turns * 14)) * 9 - 4.5, Math.sin(angle) * 1.9);
  });
  return new TubeGeometry(new CatmullRomCurve3(points), turns * 14, 0.19, 6);
}

function pinsGeometry() {
  return flatMerge([
    new CylinderGeometry(0.55, 0.4, 3, 10).translate(-3.81, -6.3, -2.54),
    new CylinderGeometry(0.55, 0.4, 3, 10).translate(2.54, -6.3, -5.08),
  ]);
}

function stabilizerGeometry() {
  return smooth(flatMerge([
    slab(roundedRect(new Shape(), 3.3, 6, 0.5), -4, 3.4, 0.3, 2, 4),
    slab(roundedRect(new Shape(), 2.05, 0.6, 0.12), 3, 9.6, 0.1, 1, 3),
    slab(roundedRect(new Shape(), 0.55, 2.05, 0.12), 3, 9.6, 0.1, 1, 3),
  ]));
}

/** The rubber dome a membrane keyboard has in place of a switch. */
function domeGeometry() {
  const outline = [[6.2, -4.5], [6.2, -3.9], [5.4, -3.6], [4.7, -2.6], [3.6, 0.6], [3.1, 1.3], [3, 2.2], [2.6, 2.5], [0.01, 2.5]];
  return new LatheGeometry(outline.map(([x, y]) => new Vector2(x, y)), 28);
}

/** The magnet in the bottom of a magnetic key's stem. */
const magnetGeometry = () => new CylinderGeometry(1.5, 1.5, 2.6, 20).translate(0, 0.2, 0);

/** The light or magnet sensor on the circuit board under each key. */
const sensorGeometry = () => new BoxGeometry(3, 1, 2).translate(0, -4.5, 4.6);

// ---------- Everything together ----------

/** Legends share one square image, this many cells across. */
export const atlasGrid = (layout: Layout) => Math.ceil(Math.sqrt(layout.keys.length));

const build = (layout: Layout) => ({
  caps: layout.keys.map((key, i) => keycapGeometry(key, i, atlasGrid(layout))),
  frame: frameGeometry(layout),
  bottom: bottomGeometry(layout),
  plate: plateGeometry(layout),
  pcb: pcbGeometry(layout),
  housingBottom: housingBottomGeometry(),
  housingTop: housingTopGeometry(),
  stem: stemGeometry(),
  spring: springGeometry(),
  dome: domeGeometry(),
  magnet: magnetGeometry(),
  sensor: sensorGeometry(),
  pins: pinsGeometry(),
  stabilizer: stabilizerGeometry(),
});

const cache = new Map<Layout, ReturnType<typeof build>>();

/** The shapes for a layout, built once and reused between pages. */
export function modelFor(layout: Layout) {
  let model = cache.get(layout);
  if (!model) cache.set(layout, (model = build(layout)));
  return model;
}
