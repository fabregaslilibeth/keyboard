import { CanvasTexture, LinearMipmapLinearFilter, SRGBColorSpace } from "three";
import { atlasGrid, pcbSize } from "./geometry";
import { position, stabilizerOffset, type Layout } from "./layout";

const ATLAS_SIZE = 4096;

function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = width;
  element.height = height;
  return [element, element.getContext("2d")!] as const;
}

/**
 * All legends in one image. They are drawn slightly blurred and the material sharpens them again
 * at the current zoom, which keeps edges crisp when you look closely.
 */
export function legendAtlas(layout: Layout, font: string) {
  const grid = atlasGrid(layout);
  const cell = ATLAS_SIZE / grid;
  const unit = cell / 455; // sizes below were drawn for a 455 px cell
  const [element, c] = canvas(ATLAS_SIZE, ATLAS_SIZE);
  c.fillStyle = "#000";
  c.fillRect(0, 0, element.width, element.height);
  c.fillStyle = "#fff";
  c.textBaseline = "alphabetic";
  layout.keys.forEach(({ legend }, i) => {
    const x = (i % grid) * cell + 74 * unit;
    const y = Math.floor(i / grid) * cell;
    const write = (text: string, size: number, baseline: number) => {
      c.font = `600 ${size * unit}px ${font}`;
      // Long words shrink to fit, so they never spill into the next key's square.
      const fit = Math.min(1, (cell - 110 * unit) / c.measureText(text).width);
      c.font = `600 ${size * unit * fit}px ${font}`;
      c.fillText(text, x, y + baseline * unit);
    };
    if (legend.length === 2) {
      write(legend[0], 122, 172);
      write(legend[1], 132, 352);
    } else if (legend[0].length === 1) write(legend[0], "←→↑↓".includes(legend[0]) ? 150 : 178, 205);
    else write(legend[0], 96, 160);
  });
  // Blur everything in one go: blurring each legend separately reprocesses the whole image every time.
  c.filter = `blur(${3 * unit}px)`;
  c.globalCompositeOperation = "copy";
  c.drawImage(element, 0, 0);
  const texture = new CanvasTexture(element);
  texture.anisotropy = 16;
  texture.minFilter = LinearMipmapLinearFilter;
  return texture;
}

/** Circuit board artwork: traces, pads, switch outlines and key names. */
export function pcbTexture(layout: Layout, font: string) {
  const board = pcbSize(layout);
  const scale = 4096 / board.width;
  const [element, c] = canvas(4096, Math.round(board.height * scale));
  const px = (x: number) => (x + board.width / 2) * scale;
  const pz = (z: number) => (z + board.height / 2) * scale;
  c.fillStyle = "#10231d";
  c.fillRect(0, 0, element.width, element.height);

  // Traces
  c.lineJoin = "round";
  c.lineWidth = 0.28 * scale;
  c.strokeStyle = "#1d4034";
  const edge = board.width / 2 - 4;
  for (let row = 0; row < Math.floor(layout.height); row++)
    for (let lane = 0; lane < 5; lane++) {
      const base = (row - (layout.height - 1) / 2) * 19.05 + 7.4 + lane * 0.75;
      c.beginPath();
      c.moveTo(px(-edge), pz(base));
      for (let x = -edge; x < edge - 20; x += 19.05) {
        const step = (lane + row + Math.round(x)) % 3 === 0 ? 0.75 : 0;
        c.lineTo(px(x + 8), pz(base));
        c.lineTo(px(x + 8 + step), pz(base + step));
        c.lineTo(px(x + 18 - step), pz(base + step));
        c.lineTo(px(x + 18), pz(base));
      }
      c.stroke();
    }
  const pad = (x: number, z: number, outer: number, inner: number) => {
    c.fillStyle = "#c9a24a";
    c.beginPath(); c.arc(px(x), pz(z), outer * scale, 0, 7); c.fill();
    c.fillStyle = "#070b0a";
    c.beginPath(); c.arc(px(x), pz(z), inner * scale, 0, 7); c.fill();
  };
  for (const key of layout.keys) {
    const { x, z } = position(layout, key);
    c.strokeStyle = "#1d4034";
    c.beginPath(); c.moveTo(px(x - 3.81), pz(z - 2.54)); c.lineTo(px(x - 6), pz(z + 1)); c.lineTo(px(x - 6), pz(z + 8)); c.stroke();
    c.beginPath(); c.moveTo(px(x + 2.54), pz(z - 5.08)); c.lineTo(px(x + 6.6), pz(z - 1)); c.lineTo(px(x + 6.6), pz(z + 7.6)); c.stroke();
    c.strokeStyle = "#dfe7e2";
    c.lineWidth = 0.16 * scale;
    c.strokeRect(px(x - 7), pz(z - 7), 14 * scale, 14 * scale);
    c.lineWidth = 0.28 * scale;
    pad(x, z, 2.35, 2);
    pad(x - 3.81, z - 2.54, 1.35, 0.75);
    pad(x + 2.54, z - 5.08, 1.35, 0.75);
    pad(x - 5.08, z, 1, 0.85);
    pad(x + 5.08, z, 1, 0.85);
    const offset = stabilizerOffset(key);
    if (offset) for (const side of [-1, 1]) {
      if (key.depth > 1) pad(x - 7, z + side * offset, 1.8, 1.5);
      else pad(x + side * offset, z + 7, 1.8, 1.5);
    }
    c.fillStyle = "#dfe7e2";
    c.font = `500 ${1.5 * scale}px ${font}`;
    c.fillText(key.code.replace(/^(Key|Digit)/, "").toUpperCase().slice(0, 7), px(x - 6.4), pz(z + 6.3));
  }
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 16;
  return texture;
}
