import { setConsoleFunction } from "three";

/**
 * Two harmless warnings come from inside libraries, so we can't fix them here:
 * React Three Fiber still uses three's old Clock, and an effect's shader triggers a Windows-only compiler note.
 */
export function isKnownNoise(message: string, detail?: unknown) {
  if (message.startsWith("THREE.Clock: This module has been deprecated")) return true;
  if (message !== "THREE.WebGLProgram: Program Info Log:") return false;
  const lines = String(detail).replaceAll("\0", "").split("\n").filter((line) => line.trim());
  return lines.length > 0 && lines.every((line) => line.includes("warning X3595"));
}

setConsoleFunction((type, message, ...details) => {
  if (type === "warn" && isKnownNoise(message, details[0])) return;
  console[type](message, ...details);
});
