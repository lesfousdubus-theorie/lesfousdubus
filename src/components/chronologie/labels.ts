import {
  CanvasTexture,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type PerspectiveCamera,
} from "three";
import { futureStages, undatedStages, yearToX, type ChronologieBundle } from "./chronology";
import { RULER_LABELS_EN } from "./chronologie-en";
import { overlaps, type Box } from "./layout";

export function textPlane(label: string, tint: string, height: number, weight = 650) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d")!;
  const font = `${weight} 76px "DM Sans", sans-serif`;
  context.font = font;
  const lines = label.split("\n");
  const lineSpacing = 88;
  canvas.width = Math.ceil(Math.max(...lines.map((line) => context.measureText(line).width)) + 44);
  canvas.height = 128 + (lines.length - 1) * lineSpacing;
  context.font = font;
  const draw = () => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.font = font;
    context.textBaseline = "middle";
    context.textAlign = "center";
    context.fillStyle = "#031029c8";
    context.beginPath();
    context.roundRect(2, 20, canvas.width - 4, canvas.height - 40, 14);
    context.fill();
    context.fillStyle = tint;
    context.shadowColor = "#020b1f";
    context.shadowBlur = 7;
    lines.forEach((line, index) => {
      context.fillText(line, canvas.width / 2, 67 + index * lineSpacing, canvas.width - 28);
    });
  };
  draw();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const width = (height * canvas.width) / canvas.height;
  const material = new MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  });
  const mesh = new Mesh(new PlaneGeometry(width, height), material);
  document.fonts.load(font).then(() => {
    draw();
    texture.needsUpdate = true;
  }).catch(() => undefined);
  return { mesh, width, height };
}

type Label = ReturnType<typeof textPlane> & {
  priority: number;
  minZoom: number;
  goal: number;
  fixed: boolean;
  z: number;
};

export function timelineLabels(
  viewport: Vector2,
  outerArc: Vector3[],
  firstArrival: number,
  bundle: ChronologieBundle,
) {
  const { events, periods, portalStages, locale, ui } = bundle;
  const localizeLabel = (text: string) => (locale === "en" ? (RULER_LABELS_EN[text] ?? text) : text);
  const group = new Group();
  const labels: Label[] = [];

  function add(
    text: string,
    x: number,
    color: string,
    priority = 2,
    minZoom = 0,
    { fixedZ, maxSpan = Infinity, raw = false }: { fixedZ?: number; maxSpan?: number; raw?: boolean } = {},
  ) {
    const displayText = raw ? text : localizeLabel(text);
    const rows = displayText.split("\n").length;
    const z = fixedZ ?? (rows > 1 ? 1.85 : 1.2);
    const label = textPlane(displayText, color, 1);
    const worldHeight = fixedZ != null ? 1.22 : rows > 1 ? 1.28 : 0.74;
    const scale = Math.min(worldHeight / label.height, maxSpan / label.width);
    label.mesh.scale.set(scale, scale * 1.78, 1);
    label.mesh.rotation.order = "YXZ";
    label.mesh.rotation.x = -Math.PI / 2;
    const finalZ = fixedZ != null ? z : Math.max(z, 0.5 + label.height * label.mesh.scale.y * 0.5);
    label.mesh.position.set(x, 0.018, finalZ);
    label.mesh.renderOrder = 1;
    group.add(label.mesh);
    labels.push({ ...label, priority, minZoom, goal: 1, fixed: fixedZ != null, z: finalZ });
  }

  const rulers = [
    { year: -5000, text: "-5000 ans", priority: 0, minZoom: 0 },
    { year: -4000, text: "-4000", priority: 2, minZoom: 1.1 },
    { year: -3000, text: "-3000", priority: 1, minZoom: 0.6 },
    { year: -1100, text: "-1100", priority: 2, minZoom: 1.2 },
    { year: -1000, text: "-1000 ans", priority: 0, minZoom: 0 },
    { year: -900, text: "-1000 à -800", priority: 2, minZoom: 0.9 },
    { year: -800, text: "-800 ans", priority: -2, minZoom: 0 },
    { year: -750, text: "-750", priority: 2, minZoom: 1.1 },
    { year: -700, text: "≈ -700 ans", priority: -2, minZoom: 0 },
    { year: -600, text: "-600", priority: 3, minZoom: 1.5 },
    { year: -500, text: "-500", priority: 3, minZoom: 1.5 },
    { year: -400, text: "-400 ans", priority: -2, minZoom: 0 },
    { year: -300, text: "-300", priority: 3, minZoom: 1.4 },
    { year: -200, text: "-200 ans", priority: -1, minZoom: 0 },
    { year: -100, text: "-100", priority: 1, minZoom: 0 },
    { year: -80, text: "-100 à -60 ans", priority: -1, minZoom: 0 },
    { year: -60, text: "-60", priority: 3, minZoom: 2.1 },
    { year: -38, text: "-38", priority: 1, minZoom: 1.1 },
    { year: -25, text: "-25", priority: 1, minZoom: 1.1 },
    { year: -24, text: "-24", priority: 2, minZoom: 1.3 },
    { year: -19, text: "Naissance de Luffy", priority: -1, minZoom: 0 },
    { year: -15, text: "-15", priority: 2, minZoom: 1.3 },
    { year: -11, text: "-11", priority: 2, minZoom: 1.3 },
    { year: -2, text: "Départ de Luffy", priority: 1, minZoom: 0 },
    { year: 0, text: "Elbaf", priority: 0, minZoom: 0 },
  ];
  for (const spec of rulers) {
    add(spec.text, yearToX(spec.year), "#e2efff", spec.priority, spec.minZoom);
  }
  const nerona = undatedStages["Peu après -800 ans"];
  add("Peu après -800", nerona, "#98fff5", -1, 0, { maxSpan: 2.7 });
  const uranusStage = undatedStages["Entre -800 et -750 ans"];
  add("-800 à -750", uranusStage, "#e2efff", 2, 1.1, { maxSpan: 2.7 });
  const narrativeDates: Record<string, string> = {
    "Water 7": "Water 7",
    "Thriller Bark": "Thriller Bark",
    "Ellipse de deux ans": "Ellipse",
    "Hommes-Poissons": "Ryugu",
    "Punk Hazard": "Punk Hazard",
    "Rêverie": "Rêverie",
    Wano: "Wano",
    Egghead: "Egghead",
  };
  const seen = new Set<string>();
  for (const event of events) {
    if (event.period.id !== "present" || !narrativeDates[event.rawDate] || seen.has(event.rawDate)) continue;
    seen.add(event.rawDate);
    add(narrativeDates[event.rawDate], event.x, "#d4efff", 2, 1);
  }

  const epilogue: Record<string, string> = {
    "Après le portail": "Retrouvailles",
    "Banquet final": "Banquet final",
    "Vie de pirate": "Vie de pirate",
  };
  Object.entries(futureStages).forEach(([name, x]) => {
    const portal = portalStages.find((stage) => stage.date === name);
    if (portal) {
      const maxSpan = name === "Porte temporelle · 3e temps" ? 6.2 : 8.15;
      add(portal.label, x, portal.color, -4, 0, { maxSpan, raw: true });
      return;
    }
    if (name === "Laugh Tale : Découverte du One Piece") {
      add(name.replace(" : ", "\n"), x, "#e9d8ff", -3, 0, { maxSpan: 5.6 });
      return;
    }
    if (epilogue[name]) {
      add(epilogue[name], x, "#e9d8ff", -1, 0, { maxSpan: 4.1 });
    } else if (name === "Grande guerre") add("Guerre finale", x, "#e9d8ff", 0);
    else if (name === "Après Laugh Tale") add("Créations", x, "#e9d8ff", 2, 0.9);
    else add(name, x, "#e9d8ff", 2, 0.9);
  });
  for (const period of periods) {
    add(period.label.toUpperCase(), (period.start + period.end) / 2, period.color, 0, 0, { fixedZ: -2.02, raw: true });
  }
  const arcCentre = outerArc[Math.floor(outerArc.length / 2)];
  add(ui.returnsBanner, (firstArrival + outerArc[0].x) / 2, "#ffbd70", 0, 0, { fixedZ: arcCentre.z + 1.42, raw: true });

  const ordered = [...labels].sort((a, b) => a.priority - b.priority || Number(b.fixed) - Number(a.fixed));
  const p = new Vector3();

  function screenBox(label: Label, camera: PerspectiveCamera): Box | undefined {
    const { mesh } = label;
    const width = label.width * mesh.scale.x;
    const height = label.height * mesh.scale.y;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const x of [-width / 2, width / 2]) {
      for (const y of [-height / 2, height / 2]) {
        p.set(x, y, 0).applyQuaternion(mesh.quaternion).add(mesh.position).project(camera);
        if (p.z < -1 || p.z > 1) return;
        const sx = ((p.x + 1) * viewport.x) / 2;
        const sy = ((1 - p.y) * viewport.y) / 2;
        minX = Math.min(minX, sx);
        maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy);
        maxY = Math.max(maxY, sy);
      }
    }
    const box = { x: (minX + maxX) / 2, y: (minY + maxY) / 2, width: maxX - minX, height: maxY - minY };
    if (box.x + box.width / 2 < 0 || box.x - box.width / 2 > viewport.x
      || box.y + box.height / 2 < 0 || box.y - box.height / 2 > viewport.y) return;
    return box;
  }

  function layout(camera: PerspectiveCamera, zoom: number) {
    const occupied: Box[] = [];
    const curtainZ = -0.34;
    const cameraSide = camera.position.z - curtainZ;
    for (const label of ordered) {
      const { mesh } = label;
      mesh.rotation.y = 0;
      if (zoom < label.minZoom) {
        label.goal = 0;
        continue;
      }
      mesh.renderOrder = (mesh.position.z - curtainZ) * cameraSide < 0 ? -3 : 1;
      const box = screenBox(label, camera);
      const footprint = {
        x: mesh.position.x,
        y: mesh.position.z,
        width: label.width * mesh.scale.x,
        height: label.height * mesh.scale.y,
      };
      const visible = Boolean(box)
        && !occupied.some((other) => overlaps(other, footprint, 0.25));
      label.goal = visible ? 1 : 0;
      if (visible) occupied.push(footprint);
    }
  }

  function update(smoothing: number) {
    for (const label of labels) {
      const material = label.mesh.material;
      material.opacity = MathUtils.lerp(material.opacity, label.goal, smoothing);
      label.mesh.visible = material.opacity > 0.012;
    }
  }

  return { group, layout, update };
}
