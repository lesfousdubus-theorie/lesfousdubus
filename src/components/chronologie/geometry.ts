import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  Vector2,
  Vector3,
} from "three";

const projectLine = `
  uniform vec2 viewport;
  attribute vec3 tangentPoint;
  attribute float edgeSide;
  varying float offset;
  uniform float radius;
  void main() {
    vec4 projected = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    vec4 other = projectionMatrix * modelViewMatrix * vec4(tangentPoint, 1.);
    vec2 tangent = normalize((other.xy * projected.w - projected.xy * other.w) * viewport);
    vec2 normal = vec2(-tangent.y, tangent.x);
    projected.xy += 2. * radius * edgeSide * normal * projected.w / viewport;
    gl_Position = projected;
    offset = edgeSide * projected.w;
  }
`;

const stroke = `
  uniform float opacity;
  uniform float radius;
  uniform float thickness;
  uniform vec3 tint;
  varying float offset;
  void main() {
    float across = abs(offset) * gl_FragCoord.w;
    float x = across * radius;
    float width = thickness * .5;
    float line = 1. - smoothstep(max(.0, width - .53), width + .53, x);
    float halo = .22 * exp(-x * .27) + .11 * exp(-x * .105);
    if (radius < 10.) halo *= .24;
    vec3 rgb = mix(tint, vec3(1.), .13 * line);
    float glow = halo * (1. - smoothstep(.66, 1., across));
    gl_FragColor = vec4(rgb, opacity * min(1., line * .9 + glow));
  }
`;

function ribbon(points: Vector3[]) {
  const positions: number[] = [];
  const neighbours: number[] = [];
  const sides: number[] = [];
  const indices: number[] = [];
  for (let index = 0; index < points.length; index++) {
    const current = points[index];
    const before = points[Math.max(0, index - 1)];
    const after = points[Math.min(index + 1, points.length - 1)];
    const tangent = current.clone().add(after).sub(before);
    for (const side of [-1, 1]) {
      positions.push(current.x, current.y, current.z);
      neighbours.push(tangent.x, tangent.y, tangent.z);
      sides.push(side);
    }
    const a = index * 2;
    if (index > 0) indices.push(a - 2, a - 1, a, a, a - 1, a + 1);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("tangentPoint", new Float32BufferAttribute(neighbours, 3));
  geometry.setAttribute("edgeSide", new Float32BufferAttribute(sides, 1));
  geometry.setIndex(indices);
  return geometry;
}

export function lightPath(
  points: Vector3[],
  viewport: Vector2,
  color: string,
  { thickness = 1.8, opacity = 1, radius = 23 } = {},
) {
  const material = new ShaderMaterial({
    uniforms: {
      viewport: { value: viewport },
      tint: { value: new Color(color).convertLinearToSRGB() },
      thickness: { value: thickness },
      opacity: { value: opacity },
      radius: { value: radius },
    },
    vertexShader: projectLine,
    fragmentShader: stroke,
    transparent: true,
    blending: AdditiveBlending,
    side: DoubleSide,
    depthWrite: false,
    depthTest: false,
    forceSinglePass: true,
  });
  return new Mesh(ribbon(points), material);
}

export function returnPath(from: number, to: number, order: number) {
  const centre = (from + to) / 2;
  const halfSpan = (from - to) / 2;
  const maxDepth = 6.5 + (1 - order) * 24;
  const steps = 384;
  const points = Array.from({ length: steps + 1 }, (_, index) => {
    const theta = Math.PI * (index / steps);
    return new Vector3(
      centre + halfSpan * Math.cos(theta),
      0,
      maxDepth * Math.sin(theta),
    );
  });
  points[0].set(from, 0, 0);
  points[steps].set(to, 0, 0);
  return points;
}

export function arrowPlacement(curves: Vector3[][], index: number) {
  const points = curves[index];
  const seed = (index * 0.61803398875 + 0.25) % 1;
  const preferred = Math.round((0.3 + 0.4 * seed) * (points.length - 1));
  const clear = (candidate: number) =>
    curves.every((curve, i) =>
      i === index || curve.every((point) => point.distanceToSquared(points[candidate]) > 0.95 ** 2),
    );
  for (let shift = 0; shift < points.length * 0.4; shift += 3) {
    for (const pos of [preferred + shift, preferred - shift]) {
      if (pos > points.length * 0.23 && pos < points.length * 0.77 && clear(pos)) return pos;
    }
  }
  return preferred;
}

export function arrowHead(anchor: Vector3, direction: Vector3, color: string) {
  const positions: number[] = [];
  const colors: number[] = [];
  const tint = new Color(color);
  const white = new Color("#ffffff");
  const shade = tint.clone().multiplyScalar(0.1);
  function face(a: number[], b: number[], c: number[], light: number) {
    positions.push(...a, ...b, ...c);
    const base = light < 0 ? shade : white;
    const facet = tint.clone().lerp(base, Math.abs(light));
    colors.push(...facet.toArray(), ...facet.toArray(), ...facet.toArray());
  }
  const plan = [[0.385, 0], [-0.30, -0.32], [-0.092, 0], [-0.30, 0.32]];
  const cap = plan.map(([x, z]) => [x * 0.91, 0.073, z * 0.86]);
  const lip = plan.map(([x, z]) => [x, 0.045, z]);
  const base = plan.map(([x, z]) => [x, -0.043, z]);
  cap[2][1] = 0.108;
  face(cap[0], cap[1], cap[2], 0.16);
  face(cap[0], cap[2], cap[3], 0.94);
  face(base[0], base[1], base[2], -0.25);
  face(base[0], base[2], base[3], -0.25);
  for (let i = 0; i < plan.length; i++) {
    const next = (i + 1) % plan.length;
    const brightness = i === 0 || i === 3 ? -0.61 : -0.89;
    face(lip[i], lip[next], cap[next], 0.99);
    face(lip[i], cap[next], cap[i], 0.99);
    face(lip[i], base[i], base[next], brightness);
    face(lip[i], base[next], lip[next], brightness);
  }
  const arrow = new BufferGeometry();
  arrow.setAttribute("position", new Float32BufferAttribute(positions, 3));
  arrow.setAttribute("color", new Float32BufferAttribute(colors, 3));
  const mesh = new Mesh(arrow, new MeshBasicMaterial({
    side: DoubleSide,
    vertexColors: true,
    transparent: true,
    depthTest: true,
    depthWrite: true,
  }));
  mesh.renderOrder = 2;
  mesh.position.copy(anchor);
  mesh.rotation.y = Math.atan2(-direction.z, direction.x);
  return mesh;
}

export function circle(radius: number) {
  return Array.from({ length: 65 }, (_, i) => {
    const a = (i / 32) * Math.PI;
    return new Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius);
  });
}
