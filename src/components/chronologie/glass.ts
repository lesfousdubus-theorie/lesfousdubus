import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Mesh,
  Scene,
  ShaderMaterial,
  type PerspectiveCamera,
  type WebGLRenderer,
} from "three";

import type { TimelineEvent } from "./chronology";

export const cardHeight = 0.77;
const cornerRadius = 0.162;
export const glassDepth = 0.184;
const bevel = 0.056;

const faceWidth = 512;
const faceHeight = Math.round(faceWidth * cardHeight);
const font = '600 55px "DM Sans", sans-serif';

function caseFace(
  events: TimelineEvent[],
  typeface: Promise<unknown>,
  disposed: () => boolean,
  imuErrorLabel: string,
) {
  const canvas = document.createElement("canvas");
  canvas.width = faceWidth;
  canvas.height = faceHeight * events.length;
  const ctx = canvas.getContext("2d")!;
  const texture = new CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  events.forEach((event, index) => {
    const image = new Image();
    image.src = event.image;
    Promise.all([image.decode().catch(() => undefined), typeface]).then(() => {
      if (disposed()) return;
      ctx.save();
      ctx.translate(0, faceHeight * index);
      drawSection(ctx, image, event, imuErrorLabel);
      if (index > 0) {
        ctx.fillStyle = event.color + "a8";
        ctx.fillRect(0, -2, faceWidth, 4);
      }
      ctx.restore();
      texture.needsUpdate = true;
    });
  });
  return texture;
}

function drawSection(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  event: TimelineEvent,
  imuErrorLabel: string,
) {
  const inset = faceWidth * 0.056;
  const width = faceWidth - 2 * inset;
  const lines = [event.title];
  ctx.font = font;
  const identity = event.imuError
    ? (() => {
        const frIdx = event.title.indexOf(" pour ");
        if (frIdx > 0) return frIdx;
        return event.title.indexOf(" for ");
      })()
    : -1;
  if (identity > 0) {
    lines[0] = event.title.slice(0, identity);
    lines[1] = event.title.slice(identity + 1);
  } else if (ctx.measureText(event.title).width > width * 1.18) {
    const words = event.title.split(" ");
    let bestWidth = Infinity;
    for (let split = 1; split < words.length; split++) {
      const top = words.slice(0, split).join(" ");
      const bottom = words.slice(split).join(" ");
      const required = Math.max(ctx.measureText(top).width, ctx.measureText(bottom).width);
      if (required < bestWidth) {
        bestWidth = required;
        lines[0] = top;
        lines[1] = bottom;
      }
    }
  }
  const height = faceHeight * (lines.length > 1 ? 0.55 : 0.62);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(inset, inset, width, height, faceWidth * 0.115);
  ctx.clip();
  if (image.naturalWidth) {
    const zoom = Math.max(0.4, Math.min(2.5, (event.imageZoom ?? 100) / 100));
    const coverScale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const contain = Boolean(event.showWholeImage);
    const baseScale = contain
      ? Math.min(width / image.naturalWidth, height / image.naturalHeight)
      : coverScale;
    const focusY = (event.imageFocusY ?? 50) / 100;
    const offsetX = Math.max(-60, Math.min(60, event.imageOffsetX ?? 0)) / 100;
    const offsetY = Math.max(-60, Math.min(60, event.imageOffsetY ?? 0)) / 100;
    const drawW = image.naturalWidth * baseScale * zoom;
    const drawH = image.naturalHeight * baseScale * zoom;
    const drawX = (faceWidth - drawW) * 0.5 + width * offsetX;
    const drawY = inset + (height - drawH) * focusY + height * offsetY;
    ctx.imageSmoothingQuality = "high";
    if (contain || drawX > inset + 0.5 || drawX + drawW < inset + width - 0.5 || drawY > inset + 0.5 || drawY + drawH < inset + height - 0.5) {
      const bgW = image.naturalWidth * coverScale;
      const bgH = image.naturalHeight * coverScale;
      ctx.filter = "blur(18px) brightness(.53)";
      ctx.drawImage(image, (faceWidth - bgW) * 0.5, inset + (height - bgH) * focusY, bgW, bgH);
      ctx.filter = "none";
    }
    ctx.drawImage(image, drawX, drawY, drawW, drawH);
  }
  ctx.lineWidth = event.hasAccent || event.imuError ? 10 : 7;
  ctx.strokeStyle = event.hasAccent || event.imuError ? event.color + "cc" : "#e5f7ff77";
  ctx.stroke();
  ctx.restore();
  if (event.adapted) {
    const cx = inset + width - 50;
    const cy = inset + 48;
    const radius = 33;
    ctx.save();
    ctx.shadowColor = "rgba(2, 10, 28, 0.9)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    const grad = ctx.createLinearGradient(cx, cy - radius, cx, cy + radius);
    grad.addColorStop(0, "#ffea8f");
    grad.addColorStop(1, "#ffaa2b");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#061530";
    ctx.stroke();
    const outer = 19;
    const inner = 6.4;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "#061530";
    ctx.fill();
    ctx.restore();
  }
  if (event.imuError) {
    ctx.save();
    ctx.font = '700 31px "DM Sans", sans-serif';
    const x = inset + 22;
    const y = inset + height - 56;
    ctx.beginPath();
    ctx.roundRect(x, y, ctx.measureText(imuErrorLabel).width + 32, 43, 19);
    ctx.fillStyle = "rgba(7,18,42,.93)";
    ctx.fill();
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffdb99";
    ctx.fillText(imuErrorLabel, x + 16, y + 23);
    ctx.restore();
  }
  if (lines.length > 1) ctx.font = '600 43px "DM Sans", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "#020f2b";
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = "#fff";
  const bandTop = inset + height;
  const bandBottom = faceHeight * (1 - bevel / cardHeight);
  const centre = (bandTop + bandBottom) / 2 + 2;
  lines.forEach((line, i) => {
    const offset = (i - (lines.length - 1) / 2) * 47;
    ctx.fillText(line, faceWidth / 2, centre + offset, faceWidth * 0.85);
  });
}

function roundedCase(rows: number) {
  const vertices: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const arcSegments = 16;
  const sideCount = 4 * (arcSegments + 1);
  const rimSegments = 12;
  const last = 2 * rimSegments + 1;
  for (let layer = 0; layer <= last; layer++) {
    const front = layer <= rimSegments;
    const inclination = ((front ? layer : layer - 1) * Math.PI) / (2 * rimSegments);
    const radius = cornerRadius - bevel * (1 - Math.sin(inclination));
    const z = (front ? 1 : -1) * (glassDepth / 2 - bevel) + bevel * Math.cos(inclination);
    for (let side = 0; side < 4; side++) {
      const centreX = (side === 1 || side === 2 ? -1 : 1) * (0.5 - cornerRadius);
      const centreY = (side < 2 ? 1 : -1) * ((rows * cardHeight) / 2 - cornerRadius);
      for (let step = 0; step <= arcSegments; step++) {
        const angle = ((side + step / arcSegments) * Math.PI) / 2;
        const x = Math.cos(angle);
        const y = Math.sin(angle);
        vertices.push(centreX + radius * x, centreY + radius * y, z);
        normals.push(x * Math.sin(inclination), y * Math.sin(inclination), Math.cos(inclination));
      }
    }
    for (let i = 0; i < sideCount; i++) {
      const current = layer * sideCount + i;
      const next = layer * sideCount + ((i + 1) % sideCount);
      if (layer < last) {
        indices.push(current, current + sideCount, next, next, current + sideCount, next + sideCount);
      }
      if (i > 0 && i < sideCount - 1) {
        if (layer === 0) indices.push(0, current, next);
        if (layer === last) indices.push(layer * sideCount, next, current);
      }
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  geo.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

const paneVertex = `
  varying vec3 localPosition;
  varying vec3 surface;
  void main() {
    localPosition = position;
    surface = normalMatrix * normal;
    gl_Position = projectionMatrix * (modelViewMatrix * vec4(position, 1.));
  }
`;

const paneFragment = `
  uniform sampler2D face;
  uniform float focus;
  uniform float linked;
  uniform vec3 tints[SECTION_COUNT];
  uniform float opacity;
  uniform float rows;
  uniform float activeRow;
  varying vec3 surface;
  varying vec3 localPosition;

  void main() {
    vec3 n = normalize(surface);
    vec2 p = localPosition.xy / vec2(1., rows);
    vec2 uv = vec2(p.x + .5, p.y / ${cardHeight} + .5);
    float row = clamp(floor((1. - uv.y) * rows), 0., rows - 1.);
    vec3 tint = tints[int(row)];
    vec2 d = abs(localPosition.xy) - vec2(.338, .385 * rows - .162);
    float edge = .162 - (length(max(d, 0.)) + min(max(d.x, d.y), 0.));
    float side = 1. - smoothstep(.003, .064, edge);
    float rim = pow(1. - abs(n.z), 3.);
    float edgeLight = exp(-abs(edge - .041) * 295.);
    float back = 1. - smoothstep(-.086, -.062, localPosition.z);
    float beam = exp(-6. * abs(p.x + p.y * .75 + .10));
    float glow = smoothstep(.1, .6, p.y - p.x * .58);
    float reflection = pow(max(0., dot(n, normalize(vec3(-.69, .74, .53)))), 23.);
    float caustic = pow(max(0., dot(n, normalize(vec3(.69, -.77, .43)))), 32.);
    float specular = exp(-pow(abs(n.z - .78) * 15., 2.)) * (.35 + .7 * glow);

    vec3 baseGlass = mix(vec3(.067, .16, .32), vec3(.24, .425, .63), .5 + p.y);
    vec3 colorGlass = mix(tint * .28, tint * .68, .5 + p.y);
    vec3 glass = mix(baseGlass, colorGlass, linked * .78);
    glass += mix(vec3(.095, .137, .203), tint * .22, linked) * (beam + glow);
    glass = mix(glass, mix(vec3(.055, .15, .31), tint * .42, linked * .82), side * .56);
    glass += mix(vec3(.17, .32, .59), tint * .62, linked * .85) * side * (.5 + .43 * cos(63. * localPosition.z));
    glass += mix(vec3(.74, .91, 1.), mix(vec3(.88, .95, 1.), tint * 1.15, .45), linked) * (specular + .78 * rim + .98 * reflection + .8 * caustic);
    glass += mix(vec3(.74, .86, 1.), tint * 1.1, linked * .65) * (edgeLight * (.32 + .26 * beam) + .66 * back);
    glass = mix(glass, tint * (.45 + .95 * rim + .55 * edgeLight + .28 * glow), (.65 + .22 * linked) * side);
    float a = .78 + .1 * linked + .18 * side + .24 * rim + .08 * beam + .2 * focus + .16 * edgeLight;
    float highlight = row == activeRow ? 1. : .32;
    glass += tint * (.05 + .18 * linked + .68 * focus * highlight) * (.55 + .55 * side);
    vec4 print = texture2D(face, uv, -.42) * smoothstep(.072, .091, localPosition.z);
    float base = min(1., a) * (1. - print.a);
    float alpha = base + print.a;
    gl_FragColor = vec4((glass * base + print.rgb) / alpha, alpha * opacity);
  }
`;

export function glassLayer(imuErrorLabel: string) {
  const scene = new Scene();
  const typeface = document.fonts.load(font).catch(() => undefined);
  let isDisposed = false;
  const depth = new ShaderMaterial({
    vertexShader: paneVertex,
    fragmentShader: "void main() { gl_FragColor = vec4(0.); }",
    colorWrite: false,
  });
  const shapes = new Map<number, BufferGeometry>();
  const textures: CanvasTexture[] = [];
  const materials: ShaderMaterial[] = [];

  function createCase(events: TimelineEvent[]) {
    const rows = events.length;
    if (!shapes.has(rows)) shapes.set(rows, roundedCase(rows));
    const event = events[0];
    const face = caseFace(events, typeface, () => isDisposed, imuErrorLabel);
    textures.push(face);
    const material = new ShaderMaterial({
      vertexShader: paneVertex,
      fragmentShader: paneFragment,
      defines: { SECTION_COUNT: rows },
      transparent: true,
      uniforms: {
        opacity: { value: 1 },
        focus: { value: 0 },
        linked: { value: event.hasAccent ? 1 : 0 },
        tints: { value: events.map((item) => new Color(item.color).convertLinearToSRGB()) },
        face: { value: face },
        rows: { value: rows },
        activeRow: { value: 0 },
      },
      depthWrite: false,
    });
    materials.push(material);
    const mesh = new Mesh(shapes.get(rows)!, material);
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }

  function render(renderer: WebGLRenderer, camera: PerspectiveCamera) {
    scene.overrideMaterial = depth;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    renderer.render(scene, camera);
  }

  function dispose() {
    isDisposed = true;
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    shapes.forEach((g) => g.dispose());
    depth.dispose();
  }

  return { createCase, render, dispose };
}
