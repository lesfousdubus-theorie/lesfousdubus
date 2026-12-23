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
import { events, futureStages, periods, portalStages, undatedStages, yearToX } from "./chronology";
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
  rows: number;
  density: number;
  maxSpan: number;
};

export function timelineLabels(viewport: Vector2, outerArc: Vector3[], firstArrival: number) {
  const group = new Group();
  const labels: Label[] = [];

  function add(
    text: string,
    x: number,
    color: string,
    priority = 2,
    minZoom = 0,
    { fixedZ, density = 0, maxSpan = Infinity }: { fixedZ?: number; density?: number; maxSpan?: number } = {},
  ) {
    const rows = text.split("\n").length;
    const z = fixedZ ?? (rows > 1 ? 2.65 : 1.85);
    const label = textPlane(text, color, 1);
    label.mesh.rotation.order = "YXZ";
    label.mesh.rotation.x = -Math.PI / 2;
    label.mesh.position.set(x, 0.018, z);
    label.mesh.renderOrder = 1;
    group.add(label.mesh);
    labels.push({ ...label, priority, minZoom, goal: 1, fixed: fixedZ != null, z, rows, density, maxSpan });
  }

  const rulers = [
    { year: -5000, text: "-5000 ans", priority: 0, minZoom: 0 },
    { year: -4000, text: "-4000", priority: 2, minZoom: 1.1 },
    { year: -3000, text: "-3000", priority: 1, minZoom: 0.6 },
    { year: -1100, text: "-1100", priority: 2, minZoom: 1.2 },
    { year: -1000, text: "-1000 ans", priority: 0, minZoom: 0 },
    { year: -850, text: "Avant -800", priority: 2, minZoom: 0.9 },
    { year: -800, text: "-800 ans", compact: "-800", priority: -2, minZoom: 0 },
    { year: -700, text: "≈ -700 ans", compact: "-700", priority: -2, minZoom: 0 },
    { year: -600, text: "-600", priority: 3, minZoom: 1.5 },
    { year: -500, text: "-500", priority: 3, minZoom: 1.5 },
    { year: -400, text: "-400 ans", compact: "-400", priority: -2, minZoom: 0 },
    { year: -300, text: "-300", priority: 3, minZoom: 1.4 },
    { year: -200, text: "-200 ans", compact: "-200", priority: -1, minZoom: 0 },
    { year: -100, text: "-100", priority: 1, minZoom: 0 },
    { year: -80, text: "-100 à -60 ans", compact: "-100 à -60", priority: -1, minZoom: 0 },
    { year: -60, text: "-60", priority: 3, minZoom: 2.1 },
    { year: -38, text: "-38", priority: 1, minZoom: 1.1 },
    { year: -25, text: "-25", priority: 1, minZoom: 1.1 },
    { year: -24, text: "-24", priority: 2, minZoom: 1.3 },
    { year: -19, text: "Naissance de Luffy", priority: -1, minZoom: 0 },
    { year: -17, text: "-17", priority: 2, minZoom: 1.3 },
    { year: -15, text: "-15", priority: 2, minZoom: 1.3 },
    { year: -11, text: "-11", priority: 2, minZoom: 1.3 },
    { year: -2, text: "Départ de Luffy", priority: 1, minZoom: 0 },
    { year: 0, text: "Elbaf", priority: 0, minZoom: 0 },
  ];
  for (const spec of rulers) {
    add(spec.text, yearToX(spec.year), "#e2efff", spec.priority, spec.minZoom, { density: spec.compact ? 14 : 0 });
    if (spec.compact) {
      add(spec.compact, yearToX(spec.year), "#e2efff", spec.priority, 0, {
        density: -14,
        maxSpan: 7.8,
      });
    }
  }
  const nerona = undatedStages["Peu après -800 ans"];
  add("Peu après -800", nerona, "#98fff5", -1, 0, { density: 19 });
  add("Imu", nerona, "#98fff5", -1, 0, { density: -19 });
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
    if (event.period.id !== "present" || !narrativeDates[event.date] || seen.has(event.date)) continue;
    seen.add(event.date);
    add(narrativeDates[event.date], event.x, "#d4efff", 2, 1);
  }

  const epilogue: Record<string, string> = {
    "Après le portail": "Vivi et Lili",
    "Banquet final": "Banquet",
    "Après le banquet": "Zoro",
    "Vie de pirate": "Vie de pirate",
  };
  Object.entries(futureStages).forEach(([name, x]) => {
    const portal = portalStages.find((stage) => stage.date === name);
    if (portal) {
      const wide = portal === portalStages[0];
      add(portal.label, x, portal.color, -4, 0, { density: wide ? 9 : 0, maxSpan: 8.15 });
      if (wide) add("1 · Lili", x, portal.color, -4, 0, { density: -9, maxSpan: 8.15 });
      return;
    }
    if (name === "Laugh Tale : Découverte du One Piece") {
      add(name.replace(" : ", "\n"), x, "#e9d8ff", -3, 0, { density: 9 });
      add("Laugh Tale\nOne Piece", x, "#e9d8ff", -3, 0, { density: -9, maxSpan: 10 });
      return;
    }
    if (epilogue[name]) {
      add(epilogue[name], x, "#e9d8ff", -1, 0, { density: -18, maxSpan: 4.1 });
      const full = name === "Après le portail" ? "Retrouvailles" : name === "Après le banquet" ? "Départ de Zoro" : name;
      add(full, x, "#e9d8ff", -1, 0, { density: 18, maxSpan: 4.2 });
    } else if (name === "Grande guerre") add("Guerre finale", x, "#e9d8ff", 0);
    else if (name === "Après Laugh Tale") add("Créations", x, "#e9d8ff", 2, 0.9);
    else add(name, x, "#e9d8ff", 2, 0.9);
  });
  for (const period of periods) {
    add(period.label.toUpperCase(), (period.start + period.end) / 2, period.color, 0, 0, { fixedZ: -2.02 });
  }
  const arcCentre = outerArc[Math.floor(outerArc.length / 2)];
  add("RETOURS DANS LE PASSÉ", (firstArrival + outerArc[0].x) / 2, "#ffbd70", 0, 0, { fixedZ: arcCentre.z + 1.42 });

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
    const portrait = viewport.y > viewport.x * 1.14;
    const focalLength = 0.5 * viewport.y * camera.projectionMatrix.elements[5];
    for (const label of ordered) {
      const sideways = portrait && !label.fixed;
      const { mesh } = label;
      mesh.rotation.y = sideways ? -Math.PI / 2 : 0;
      const depth = -p.set(mesh.position.x, 0.018, label.z).applyMatrix4(camera.matrixWorldInverse).z;
      const pixelsPerUnit = focalLength / Math.max(0.01, depth);
      const density = sideways ? Infinity : pixelsPerUnit;
      if (zoom < label.minZoom || (label.density < 0 ? density >= -label.density : density < label.density)) {
        label.goal = 0;
        continue;
      }
      const ideal = label.rows > 1 ? 2.5 : 1.65;
      const small = portrait ? viewport.y < 670 : viewport.x < 970;
      const minHeight = label.rows > 1 ? (small ? 21 : 25) : (small ? 14 : 17);
      const maxHeight = label.rows > 1 ? 46 : 31;
      const height = MathUtils.clamp(ideal * pixelsPerUnit, minHeight, maxHeight);
      const widthLimit = sideways ? Math.min(viewport.x * 0.29, 155) : Math.min(204, label.maxSpan * pixelsPerUnit);
      const scale = Math.min(height / label.height, widthLimit / label.width) / pixelsPerUnit;
      mesh.scale.set(scale, scale * (portrait ? 1 : 1.78), 1);
      if (sideways) mesh.position.z = 1.2 + (label.width * scale) / 2;
      else if (label.fixed) mesh.position.z = label.z;
      else mesh.position.z = Math.max(label.z, 0.55 + label.height * mesh.scale.y * 0.5);
      const box = screenBox(label, camera);
      const footprint = {
        x: mesh.position.x,
        y: mesh.position.z,
        width: sideways ? label.height * mesh.scale.y : label.width * mesh.scale.x,
        height: sideways ? label.width * mesh.scale.x : label.height * mesh.scale.y,
      };
      const visible = Boolean(box)
        && box!.width > 8 && box!.height > 4
        && !occupied.some((other) => overlaps(other, footprint, 1 / pixelsPerUnit));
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
