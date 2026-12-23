import {
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  type PerspectiveCamera,
  type Vector2,
  type WebGLRenderer,
} from "three";

const vertexShader = `
  uniform vec2 viewport;
  attribute vec4 endpoints;
  attribute vec2 appearance;
  attribute vec3 tint;
  varying vec2 offset;
  varying float span;
  varying vec2 style;
  varying vec3 color;

  void main() {
    vec2 start = endpoints.xy;
    vec2 delta = endpoints.zw - start;
    span = length(delta);
    style = appearance;
    color = tint;
    if (style.y <= 0. || span < 2.) {
      gl_Position = vec4(2., 2., 0., 1.);
      return;
    }

    vec2 direction = delta / span;
    vec2 normal = vec2(-direction.y, direction.x);
    offset = vec2(uv.x * (span + 12.) - 6., (uv.y - .5) * 12.);
    vec2 screen = start + direction * offset.x + normal * offset.y;
    gl_Position = vec4(2. * screen.x / viewport.x - 1., 1. - 2. * screen.y / viewport.y, 0., 1.);
  }
`;

const fragmentShader = `
  varying vec2 offset;
  varying float span;
  varying vec2 style;
  varying vec3 color;

  void main() {
    float along = clamp(offset.x, 0., span);
    float distanceToLine = length(vec2(offset.x - along, offset.y));
    float coverage = 1. - smoothstep(max(0., style.x * .5 - .5), style.x * .5 + .5, distanceToLine);
    float gradient = mix(.5, 1., abs(2. * along / span - 1.));
    float halo = .22 * exp(-distanceToLine * .85);
    float dotDistance = length(vec2(offset.x - span + 1., offset.y));
    float dotCoverage = 1. - smoothstep(1.4, 2.4, dotDistance);
    float dotHalo = .24 * exp(-dotDistance * .55);
    float opacity = max(max(coverage * gradient, halo), max(dotCoverage, dotHalo)) * style.y;
    gl_FragColor = vec4(mix(color, vec3(1.), dotCoverage), opacity);
  }
`;

export function createLeaders(viewport: Vector2, count: number) {
  const scene = new Scene();
  const geometry = new InstancedBufferGeometry();
  const quad = new PlaneGeometry(1, 1);
  geometry.setIndex(quad.index);
  geometry.setAttribute("position", quad.attributes.position);
  geometry.setAttribute("uv", quad.attributes.uv);
  geometry.instanceCount = count;
  const endpoints = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage);
  const appearance = new InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(DynamicDrawUsage);
  const tints = new InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
  geometry.setAttribute("endpoints", endpoints);
  geometry.setAttribute("appearance", appearance);
  geometry.setAttribute("tint", tints);
  const material = new ShaderMaterial({
    uniforms: { viewport: { value: viewport } },
    vertexShader,
    fragmentShader,
    transparent: true,
    side: DoubleSide,
    forceSinglePass: true,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const tint = new Color();
  let dirty = false;

  function set(
    index: number,
    x: number,
    y: number,
    dx: number,
    dy: number,
    length: number,
    width: number,
    opacity: number,
    color: string,
  ) {
    endpoints.setXYZW(index, x, y, x + dx * length, y + dy * length);
    appearance.setXY(index, width, opacity);
    tint.set(color).convertLinearToSRGB();
    tints.setXYZ(index, tint.r, tint.g, tint.b);
    dirty = true;
  }

  function hide(index: number) {
    appearance.setY(index, 0);
    dirty = true;
  }

  function render(renderer: WebGLRenderer, camera: PerspectiveCamera) {
    if (dirty) {
      endpoints.needsUpdate = appearance.needsUpdate = tints.needsUpdate = true;
      dirty = false;
    }
    renderer.render(scene, camera);
  }

  function dispose() {
    quad.dispose();
    geometry.dispose();
    material.dispose();
  }

  return { set, hide, render, dispose };
}
