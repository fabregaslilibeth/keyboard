import { Color, MeshPhysicalMaterial, type MeshPhysicalMaterialParameters, type Texture } from "three";

const NOISE = /* glsl */ `
float kHash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float kNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(kHash(i), kHash(i + vec3(1,0,0)), f.x), mix(kHash(i + vec3(0,1,0)), kHash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(kHash(i + vec3(0,0,1)), kHash(i + vec3(1,0,1)), f.x), mix(kHash(i + vec3(0,1,1)), kHash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

type Grain = { scale: number; strength: number };

/** A material with fine surface grain (in real millimeters) and, for keycaps, printed legends. */
export function grainMaterial(params: MeshPhysicalMaterialParameters, grain: Grain, legends?: { atlas: Texture; color: string }) {
  const material = new MeshPhysicalMaterial(params);
  const legendColor = { value: new Color(legends?.color ?? "#000") };
  material.userData.legendColor = legendColor;
  material.customProgramCacheKey = () => `grain-${Boolean(legends)}`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uGrain = { value: [grain.scale, grain.strength] };
    shader.uniforms.uLegendColor = legendColor;
    shader.uniforms.uAtlas = { value: legends?.atlas ?? null };
    const legendVertex = legends ? "attribute vec3 legend; varying vec3 vLegend;" : "";
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vGrain; ${legendVertex}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvGrain = position; ${legends ? "vLegend = legend;" : ""}`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vGrain; uniform vec2 uGrain; uniform mat3 normalMatrix;
        ${legends ? "varying vec3 vLegend; uniform sampler2D uAtlas; uniform vec3 uLegendColor;" : ""}\n${NOISE}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        ${legends ? `{
          float ink = texture2D(uAtlas, vLegend.xy).r;
          float edge = max(fwidth(ink) * .75, .02);
          diffuseColor.rgb = mix(diffuseColor.rgb, uLegendColor, smoothstep(.5 - edge, .5 + edge, ink) * step(.995, vLegend.z));
        }` : ""}`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 p = vGrain * uGrain.x;
          float fade = 1. - smoothstep(.35, 1.3, length(fwidth(p)));
          if (fade > 0.) {
            float n = kNoise(p);
            vec3 slope = vec3(kNoise(p + vec3(.35,0,0)) - n, kNoise(p + vec3(0,.35,0)) - n, kNoise(p + vec3(0,0,.35)) - n);
            normal = normalize(normal - uGrain.y * fade * (normalMatrix * slope) / max(length(normalMatrix[0]), 1e-5));
          }
        }`,
      );
  };
  return material;
}
