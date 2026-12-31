import { expect, test } from "vitest";
import { isKnownNoise } from "./warnings";

const GRADIENT = "(85,12-86): warning X3595: gradient instruction used in a loop with varying iteration; partial derivatives may have undefined value";

test("hides only the two harmless library warnings", () => {
  expect(isKnownNoise("THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.")).toBe(true);
  expect(isKnownNoise("THREE.WebGLProgram: Program Info Log:", `${GRADIENT}\n${GRADIENT}\n\0`)).toBe(true);
});

test("still shows everything else", () => {
  expect(isKnownNoise("THREE.WebGLProgram: Program Info Log:", `${GRADIENT}\n(10,2): warning X4000: use of potentially uninitialized variable`)).toBe(false);
  expect(isKnownNoise("THREE.WebGLProgram: Program Info Log:", "")).toBe(false);
  expect(isKnownNoise("THREE.WebGLRenderer: Context Lost.")).toBe(false);
});
