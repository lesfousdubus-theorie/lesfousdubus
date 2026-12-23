import {
  Color,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type PerspectiveCamera,
  type Vector2,
} from "three";
import { events, futureStages, leftEnd, portalStages, yearToX } from "./chronology";
import { textPlane } from "./labels";

const midpoint = (a: number, b: number) => (a + b) / 2;
const giantsStart = leftEnd + 0.5;
const giantsEnd = 4.225;
const firstStart = midpoint(yearToX(-1.92), yearToX(-0.05));
const elbafSplit = midpoint(yearToX(-0.05), yearToX(0));
const thirdSplit = midpoint(yearToX(0), futureStages["Grande guerre"]);
const thirdEnd = midpoint(futureStages["Laugh Tale : Découverte du One Piece"], futureStages["Après Laugh Tale"]);
const portalStart = portalStages[0].x - 1.7;
const portalSplit = 65.35;
const portalEnd = portalStages[1].x + 6.1;
const zoroStart = futureStages["Après le banquet"] - 1.75;
const zoroEnd = futureStages["Après le banquet"] + 1.75;

type CurtainGroup = "giants" | "harley" | "portal" | "zoro";
const worlds: { title: string; start: number; end: number; color: string; group: CurtainGroup }[] = [
  { title: "LES GÉANTS DOMINENT LES MERS", start: giantsStart, end: giantsEnd, color: "#2ad4a5", group: "giants" },
  { title: "1ER MONDE", start: firstStart, end: elbafSplit, color: "#ff5478", group: "harley" },
  { title: "2E MONDE", start: elbafSplit, end: thirdSplit, color: "#38b6ff", group: "harley" },
  { title: "3E MONDE", start: thirdSplit, end: thirdEnd, color: "#a868ff", group: "harley" },
  { title: "", start: portalStart, end: portalSplit, color: "#ffb82e", group: "portal" },
  { title: "", start: portalSplit, end: portalEnd, color: "#ffb82e", group: "portal" },
  { title: "", start: zoroStart, end: zoroEnd, color: "#ffb82e", group: "zoro" },
];

const vertex = `
  varying vec2 uvPosition;
  void main() {
    uvPosition = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

const fragment = `
  uniform vec3 tint;
  varying vec2 uvPosition;
  void main() {
    vec2 p = uvPosition;
    float side = exp(-min(p.x, 1. - p.x) * 55.);
    float top = exp(-(1. - p.y) * 70.);
    float floorLight = exp(-p.y * 10.);
    float rays = .035 * (sin(p.x * 47.) * .5 + .5);
    float edge = .28 * side + .24 * top + .12 * floorLight;
    float alpha = min(.54, .18 + .11 * (1. - p.y) + edge + rays);
    vec3 color = mix(tint * .84, tint * 1.12, clamp(edge * 2.2, 0., 1.));
    gl_FragColor = vec4(color, alpha);
  }
`;

export function harleyCurtains() {
  const group = new Group();
  const geometry = new PlaneGeometry(1, 1);
  const curtains = worlds.map((world) => {
    const material = new ShaderMaterial({
      uniforms: { tint: { value: new Color(world.color).convertLinearToSRGB() } },
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
    const curtain = new Mesh(geometry, material);
    curtain.renderOrder = -2;
    group.add(curtain);
    let label: ReturnType<typeof textPlane> | undefined;
    if (world.title) {
      label = textPlane(world.title, world.color, world.group === "harley" ? 1.32 : 1.64);
      label.mesh.renderOrder = -1;
      group.add(label.mesh);
    }
    return { world, curtain, label };
  });

  function heading(text: string, tint: string, size: number, start: number, end: number) {
    const bar = new Mesh(geometry, new MeshBasicMaterial({
      color: tint,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
    }));
    const title = textPlane(text, tint, size, 700);
    bar.renderOrder = title.mesh.renderOrder = -1;
    group.add(bar, title.mesh);
    return { bar, title, centre: midpoint(start, end), width: end - start };
  }

  const harley = heading("LE HARLEY", "#eef5ff", 1.82, firstStart, thirdEnd);
  const portal = heading("PORTE TEMPORELLE", "#ffdf7a", 1.9, portalStart, portalEnd);
  const zoroPortal = heading("PORTE\nTEMPORELLE", "#ffdf7a", 1.6, zoroStart, zoroEnd);

  const viewPosition = new Vector3();

  function update(positions: Vector3[], portrait: boolean, camera: PerspectiveCamera, viewport: Vector2, smoothing: number) {
    const focalLength = 0.5 * viewport.y * camera.projectionMatrix.elements[5];
    let portalDesired = 2.8;
    let zoroDesired = 2.8;
    const shellTop = (event: (typeof events)[number], position: Vector3) => {
      const halfHeight = portrait ? 1.25 : (event.trip?.members.length ?? 1) * 0.97;
      return (portrait ? -position.z : position.y) + halfHeight;
    };
    for (const event of events) {
      const top = shellTop(event, positions[event.index]);
      if (event.portal) portalDesired = Math.max(portalDesired, top + 0.35);
      else if (event.id === "depart_ryuma") zoroDesired = Math.max(zoroDesired, top + 0.45);
    }
    const rawDesired = worlds.map((world) => {
      if (world.group === "portal") return portalDesired;
      if (world.group === "zoro") return zoroDesired;
      let desired = 2.8;
      for (let i = 0; i < events.length; i++) {
        const event = events[i];
        if (event.x >= world.start && event.x < world.end) {
          desired = Math.max(desired, shellTop(event, positions[i]) + 0.65);
        }
      }
      return desired;
    });
    const harleyDesired = Math.max(...rawDesired.filter((_, i) => worlds[i].group === "harley"));
    let harleyHeight = harleyDesired;
    let portalHeight = portalDesired;
    let zoroHeight = zoroDesired;

    curtains.forEach(({ world, curtain, label }, index) => {
      const desired = world.group === "harley" ? harleyDesired : rawDesired[index];
      const width = world.end - world.start;
      const centre = midpoint(world.start, world.end);
      const current = curtain.scale.y > 1 ? curtain.scale.y : desired;
      const height = current + (desired - current) * smoothing;
      if (world.group === "harley") harleyHeight = height;
      if (world.group === "portal") portalHeight = height;
      if (world.group === "zoro") zoroHeight = height;
      curtain.scale.set(width, height, 1);
      curtain.rotation.x = portrait ? -Math.PI / 2 : 0;
      curtain.position.set(centre, portrait ? -0.035 : height / 2, portrait ? -height / 2 : -0.34);

      if (label) {
        label.mesh.rotation.x = curtain.rotation.x;
        const labelOffset = world.group === "harley" ? 0.76 : 0.8;
        label.mesh.position.set(centre, portrait ? 0.014 : height + labelOffset, portrait ? -height - labelOffset : -0.32);
        const depth = -viewPosition.copy(label.mesh.position).applyMatrix4(camera.matrixWorldInverse).z;
        const labelScale = MathUtils.clamp(
          Math.min(
            (width * 0.94) / label.width,
            (240 * depth) / (label.width * focalLength),
            (46 * depth) / (label.height * focalLength),
          ),
          0.001,
          1,
        );
        label.mesh.scale.setScalar(labelScale);
      }
    });

    function place({ bar, title, centre, width }: typeof harley, level: number) {
      bar.scale.set(width, 0.075, 1);
      bar.rotation.x = portrait ? -Math.PI / 2 : 0;
      bar.position.set(centre, portrait ? 0.012 : level, portrait ? -level : -0.32);
      title.mesh.rotation.x = bar.rotation.x;
      const probeLevel = level + title.height * 0.4 + 0.12;
      viewPosition.set(centre, portrait ? 0.015 : probeLevel, portrait ? -probeLevel : -0.32);
      const depth = -viewPosition.applyMatrix4(camera.matrixWorldInverse).z;
      const scale = MathUtils.clamp(
        Math.min(
          (width * 0.98) / title.width,
          (260 * depth) / (title.width * focalLength),
          (64 * depth) / (title.height * focalLength),
        ),
        0.001,
        1,
      );
      const titleLevel = level + (title.height * scale) / 2 + 0.16;
      title.mesh.position.set(centre, portrait ? 0.015 : titleLevel, portrait ? -titleLevel : -0.32);
      title.mesh.scale.setScalar(scale);
    }

    place(harley, harleyHeight + 1.56);
    place(portal, portalHeight + 0.25);
    place(zoroPortal, zoroHeight + 0.25);
  }

  return { group, update };
}
