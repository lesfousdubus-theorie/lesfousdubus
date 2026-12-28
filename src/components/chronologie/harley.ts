import {
  Color,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Raycaster,
  ShaderMaterial,
  Vector2,
  Vector3,
  type PerspectiveCamera,
} from "three";
import type { Locale } from "@/lib/i18n-shared";
import { getChronologieUi } from "./chronologie-en";
import { futureStages, portalStages, yearToX, type ChronologieBundle } from "./chronology";
import { textPlane } from "./labels";

export type HarleyWorldInfo = {
  id: "premier_monde" | "deuxieme_monde" | "troisieme_monde";
  shortTitle: string;
  title: string;
  color: string;
  pdf: string;
  videoUrl?: string;
  videoThumb?: string;
};

const baseHarleyWorlds: readonly {
  id: HarleyWorldInfo["id"];
  color: string;
  pdf: string;
  pdfEn: string;
  videoUrl?: string;
  videoThumb?: string;
}[] = [
  {
    id: "premier_monde",
    color: "#ff5478",
    pdf: "/chronologie/pdfs/harley_premier_monde.pdf",
    pdfEn: "/chronologie/pdfs/harley_premier_monde_en.pdf",
  },
  {
    id: "deuxieme_monde",
    color: "#38b6ff",
    pdf: "/chronologie/pdfs/harley_deuxieme_monde.pdf",
    pdfEn: "/chronologie/pdfs/harley_deuxieme_monde_en.pdf",
    videoUrl: "https://youtu.be/k74TyqPum0U",
    videoThumb: "/chronologie/images/video_deuxieme_monde_yt.webp",
  },
  {
    id: "troisieme_monde",
    color: "#a868ff",
    pdf: "/chronologie/pdfs/harley_troisieme_monde.pdf",
    pdfEn: "/chronologie/pdfs/harley_troisieme_monde_en.pdf",
  },
];

export function getHarleyWorlds(locale: Locale = "fr"): HarleyWorldInfo[] {
  const ui = getChronologieUi(locale);
  return baseHarleyWorlds.map((world) => ({
    id: world.id,
    color: world.color,
    pdf: locale === "en" ? world.pdfEn : world.pdf,
    videoUrl: world.videoUrl,
    videoThumb: world.videoThumb,
    shortTitle: ui.worldTitles[world.id].shortTitle,
    title: ui.worldTitles[world.id].title,
  }));
}

export const harleyWorlds: HarleyWorldInfo[] = getHarleyWorlds("fr");

const midpoint = (a: number, b: number) => (a + b) / 2;
const giantsStart = midpoint(yearToX(-1100) + 1.25, yearToX(-1000) - 2.7);
const giantsEnd = 4.225;
const firstStart = midpoint(yearToX(-1.92), yearToX(-0.05));
const elbafSplit = midpoint(yearToX(-0.05), yearToX(0));
const thirdSplit = midpoint(yearToX(0), futureStages["Grande guerre"]);
const thirdEnd = midpoint(futureStages["Laugh Tale : Découverte du One Piece"], futureStages["Réveil de la Galley-La"]);
const portalStart = portalStages[0].x - 1.7;
const portalSplit = 65.35;
const portalEnd = portalStages[1].x + 6.1;
const zoroStart = portalStages[2].x - 3.2;
const zoroEnd = portalStages[2].x + 3.2;

type CurtainGroup = "giants" | "harley" | "portal" | "zoro";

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

export function harleyCurtains(bundle: ChronologieBundle) {
  const { events, ui, locale } = bundle;
  const localizedHarleyWorlds = getHarleyWorlds(locale);
  const harleyWorldByTitle = new Map(localizedHarleyWorlds.map((w) => [w.shortTitle, w]));
  const worlds: { title: string; start: number; end: number; color: string; group: CurtainGroup }[] = [
    { title: ui.giantsBanner, start: giantsStart, end: giantsEnd, color: "#2ad4a5", group: "giants" },
    { title: ui.worldTitles.premier_monde.shortTitle, start: firstStart, end: elbafSplit, color: "#ff5478", group: "harley" },
    { title: ui.worldTitles.deuxieme_monde.shortTitle, start: elbafSplit, end: thirdSplit, color: "#38b6ff", group: "harley" },
    { title: ui.worldTitles.troisieme_monde.shortTitle, start: thirdSplit, end: thirdEnd, color: "#a868ff", group: "harley" },
    { title: "", start: portalStart, end: portalSplit, color: "#ffb82e", group: "portal" },
    { title: "", start: portalSplit, end: portalEnd, color: "#ffb82e", group: "portal" },
    { title: "", start: zoroStart, end: zoroEnd, color: "#ffb82e", group: "zoro" },
  ];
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
    const worldInfo = world.group === "harley" ? harleyWorldByTitle.get(world.title) : undefined;
    let label: ReturnType<typeof textPlane> | undefined;
    if (world.title) {
      label = textPlane(world.title, world.color, world.group === "harley" ? 1.32 : 1.64);
      label.mesh.renderOrder = -1;
      group.add(label.mesh);
    }
    return { world, worldInfo, curtain, label };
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

  const harley = heading(ui.harleyHeading, "#eef5ff", 1.82, firstStart, thirdEnd);
  const portal = heading(ui.portalHeading, "#ffdf7a", 1.9, portalStart, portalEnd);
  const zoroPortal = heading(ui.zoroPortalHeading, "#ffdf7a", 1.82, zoroStart, zoroEnd);

  const corner = new Vector3();
  const ndc = new Vector2();
  const ray = new Raycaster();
  const clickable = curtains.filter(
    (item): item is typeof item & { worldInfo: HarleyWorldInfo; label: ReturnType<typeof textPlane> } =>
      Boolean(item.worldInfo && item.label),
  );

  function pickWorld(x: number, y: number, camera: PerspectiveCamera, viewport: Vector2, touch = false) {
    ndc.set((2 * x) / viewport.x - 1, 1 - (2 * y) / viewport.y);
    ray.setFromCamera(ndc, camera);
    const meshes = clickable.map((item) => item.label.mesh);
    const hit = ray.intersectObjects(meshes, false)[0];
    if (hit) {
      return clickable.find((item) => item.label.mesh === hit.object)?.worldInfo;
    }
    const pad = touch ? 14 : 7;
    let best: { worldInfo: HarleyWorldInfo; dist: number } | undefined;
    for (const item of clickable) {
      const { mesh, width, height } = item.label;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      let valid = true;
      for (const sx of [-width / 2, width / 2]) {
        for (const sy of [-height / 2, height / 2]) {
          corner.set(sx, sy, 0).multiplyScalar(mesh.scale.x).applyQuaternion(mesh.quaternion).add(mesh.position).project(camera);
          if (corner.z < -1 || corner.z > 1) {
            valid = false;
            break;
          }
          const px = ((corner.x + 1) * viewport.x) / 2;
          const py = ((1 - corner.y) * viewport.y) / 2;
          minX = Math.min(minX, px);
          maxX = Math.max(maxX, px);
          minY = Math.min(minY, py);
          maxY = Math.max(maxY, py);
        }
        if (!valid) break;
      }
      if (!valid) continue;
      if (x >= minX - pad && x <= maxX + pad && y >= minY - pad && y <= maxY + pad) {
        const cx = (minX + maxX) / 2;
        const cy = (minY + maxY) / 2;
        const dist = (x - cx) ** 2 + (y - cy) ** 2;
        if (!best || dist < best.dist) best = { worldInfo: item.worldInfo, dist };
      }
    }
    return best?.worldInfo;
  }

  function update(positions: Vector3[], smoothing: number) {
    let portalDesired = 2.8;
    let zoroDesired = 2.8;
    const shellTop = (event: (typeof events)[number], position: Vector3) => {
      const halfHeight = (event.trip?.members.length ?? 1) * 0.97;
      return position.y + halfHeight;
    };
    for (const event of events) {
      const top = shellTop(event, positions[event.index]);
      if (event.rawDate === "Porte temporelle · 3e temps") zoroDesired = Math.max(zoroDesired, top + 0.45);
      else if (event.portal) portalDesired = Math.max(portalDesired, top + 0.35);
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
      curtain.rotation.x = 0;
      curtain.position.set(centre, height / 2, -0.34);

      if (label) {
        label.mesh.rotation.x = 0;
        const labelOffset = world.group === "harley" ? 0.76 : 0.8;
        label.mesh.position.set(centre, height + labelOffset, -0.32);
        const labelScale = MathUtils.clamp((width * 0.94) / label.width, 0.001, 1);
        label.mesh.scale.setScalar(labelScale);
      }
    });

    function place({ bar, title, centre, width }: typeof harley, level: number) {
      bar.scale.set(width, 0.075, 1);
      bar.rotation.x = 0;
      bar.position.set(centre, level, -0.32);
      title.mesh.rotation.x = 0;
      const scale = MathUtils.clamp((width * 0.98) / title.width, 0.001, 1);
      const titleLevel = level + (title.height * scale) / 2 + 0.16;
      title.mesh.position.set(centre, titleLevel, -0.32);
      title.mesh.scale.setScalar(scale);
    }

    place(harley, harleyHeight + 1.56);
    place(portal, portalHeight + 0.25);
    place(zoroPortal, zoroHeight + 0.25);
  }

  return { group, update, pickWorld };
}
