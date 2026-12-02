import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { islandTerrainHeight, sampleIslandTerrain } from "./one-piece-terrain";
import { mirrorSceneryPartsX, setSceneryParts } from "./world-visibility";

type Point = [number, number, number];
type MaterialKey = keyof typeof SCENERY_MATERIALS;

const elbafFlowTime = { value: 0 };

export function setElbafWaterTime(time: number) {
  elbafFlowTime.value = time;
}

function sceneryTerrainHeight(zone: number, x: number, z: number) {
  const renderedHeight = sampleIslandTerrain(zone, -x, z);
  return Number.isFinite(renderedHeight) ? renderedHeight : islandTerrainHeight(zone, -x, z);
}

function sampleMaxTerrainHeight(zone: number, x0: number, x1: number, z0: number, z1: number, step = 1.0) {
  let max = 0.008;
  for (let x = x0; x <= x1; x += step) {
    for (let z = z0; z <= z1; z += step) {
      max = Math.max(max, sceneryTerrainHeight(zone, x, z));
    }
  }
  return Math.max(max, sceneryTerrainHeight(zone, x1, z1));
}

export const SCENERY_BAKED_MATTE = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.92,
  metalness: 0,
});

// Shared materials keep façade details in the same meshes without allocating
// textures or lights for each destination.
export const SCENERY_MATERIALS = {
  sandstone: new THREE.MeshStandardMaterial({ color: "#c9894d", roughness: 1 }),
  sandLight: new THREE.MeshStandardMaterial({ color: "#f3d49a", roughness: 0.94 }),
  sandDune: SCENERY_BAKED_MATTE,
  cream: new THREE.MeshStandardMaterial({ color: "#fff0ca", roughness: 0.91 }),
  turquoise: new THREE.MeshStandardMaterial({ color: "#358f9f", roughness: 0.62 }),
  water: new THREE.MeshStandardMaterial({ color: "#43bdd7", roughness: 0.25, metalness: 0.08 }),
  foam: new THREE.MeshStandardMaterial({ color: "#c6f0ed", roughness: 0.75 }),
  coral: new THREE.MeshStandardMaterial({ color: "#cc7258", roughness: 0.9 }),
  peach: new THREE.MeshStandardMaterial({ color: "#e8ae7b", roughness: 0.9 }),
  blueHouse: new THREE.MeshStandardMaterial({ color: "#9db9c3", roughness: 0.9 }),
  roof: new THREE.MeshStandardMaterial({ color: "#9c4b3e", roughness: 0.84 }),
  dark: new THREE.MeshStandardMaterial({ color: "#293e4c", roughness: 0.9 }),
  cloud: new THREE.MeshStandardMaterial({ color: "#fffdf2", roughness: 1 }),
  cloudShade: new THREE.MeshStandardMaterial({ color: "#d5e5e5", roughness: 1 }),
  leaf: new THREE.MeshStandardMaterial({ color: "#5b9c54", roughness: 0.95 }),
  leafLight: new THREE.MeshStandardMaterial({ color: "#b5d884", roughness: 0.95 }),
  gold: new THREE.MeshStandardMaterial({ color: "#efbd42", metalness: 0.55, roughness: 0.36 }),
  oldGold: new THREE.MeshStandardMaterial({ color: "#ac7e35", metalness: 0.34, roughness: 0.58 }),
  wood: new THREE.MeshStandardMaterial({ color: "#694245", roughness: 0.95 }),
  vermilion: new THREE.MeshStandardMaterial({ color: "#a64c51", roughness: 0.91 }),
  jadeRoof: new THREE.MeshStandardMaterial({ color: "#346b6f", roughness: 0.8 }),
  blossom: new THREE.MeshStandardMaterial({ color: "#e98caa", roughness: 1 }),
  blossomLight: new THREE.MeshStandardMaterial({ color: "#ffd1d7", roughness: 1 }),
  rock: new THREE.MeshStandardMaterial({ color: "#70849c", roughness: 1 }),
  rockLight: new THREE.MeshStandardMaterial({ color: "#9bb1c4", roughness: 1 }),
  snow: new THREE.MeshStandardMaterial({ color: "#f4faff", roughness: 1 }),
  castle: new THREE.MeshStandardMaterial({ color: "#d5deef", roughness: 0.91 }),
  pine: new THREE.MeshStandardMaterial({ color: "#34666c", roughness: 1 }),
  lamp: new THREE.MeshStandardMaterial({ color: "#ffda8d", emissive: "#f39b38", emissiveIntensity: 0.45, roughness: 0.8 }),
  neonCyan: new THREE.MeshStandardMaterial({ color: "#8ff6ff", emissive: "#1cd4ff", emissiveIntensity: 0.75, roughness: 0.35 }),
  metal: new THREE.MeshStandardMaterial({ color: "#8d9db0", metalness: 0.62, roughness: 0.38 }),
  foliageDeep: new THREE.MeshStandardMaterial({ color: "#2d6f43", roughness: 0.94 }),
  eggCobalt: new THREE.MeshStandardMaterial({ color: "#1762df", roughness: 0.53 }),
  eggIndigo: new THREE.MeshStandardMaterial({ color: "#24398e", roughness: 0.53 }),
  eggAqua: new THREE.MeshStandardMaterial({ color: "#21bddd", roughness: 0.52 }),
  eggRed: new THREE.MeshStandardMaterial({ color: "#eb5147", roughness: 0.58 }),
  eggOrange: new THREE.MeshStandardMaterial({ color: "#ff981f", roughness: 0.56 }),
  eggYellow: new THREE.MeshStandardMaterial({ color: "#ffcc39", roughness: 0.52 }),
  eggMint: new THREE.MeshStandardMaterial({ color: "#50c6ab", roughness: 0.73 }),
  eggWindow: new THREE.MeshStandardMaterial({ color: "#b7faff", emissive: "#43d9ff", emissiveIntensity: 0.5, roughness: 0.34 }),
  eggTube: new THREE.MeshStandardMaterial({ color: "#a6edff", emissive: "#45baff", emissiveIntensity: 0.16,
    transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.28 }),
  elbafCliff: new THREE.MeshStandardMaterial({ color: "#957d6b", roughness: 1 }),
  elbafBark: new THREE.MeshStandardMaterial({ color: "#946139", roughness: 1 }),
  elbafGrass: new THREE.MeshStandardMaterial({ color: "#8fc344", roughness: 1 }),
  abyss: new THREE.MeshStandardMaterial({ color: "#050914", roughness: 1 }),
  elbafRainbow: new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide,
    transparent: true, opacity: .68, depthWrite: false, toneMapped: false }),
  elbafFalls: new THREE.MeshStandardMaterial({ color: "#70bfea", emissive: "#51a7e2", emissiveIntensity: .24,
    side: THREE.DoubleSide, transparent: true, opacity: .93, depthWrite: false }),
  corvoStone: new THREE.MeshStandardMaterial({ color: "#6d7561", roughness: 1 }),
  corvoCliff: new THREE.MeshStandardMaterial({ color: "#c9ba93", roughness: 1 }),
  corvoCliffShade: new THREE.MeshStandardMaterial({ color: "#9c8d6d", roughness: 1 }),
  corvoMoss: new THREE.MeshStandardMaterial({ color: "#76914d", roughness: 1 }),
  corvoBark: new THREE.MeshStandardMaterial({ color: "#6c543a", roughness: 1 }),
  corvoTimber: new THREE.MeshStandardMaterial({ color: "#c39c67", roughness: 1 }),
  corvoPlank: new THREE.MeshStandardMaterial({ color: "#988160", roughness: 1 }),
  corvoDirt: new THREE.MeshStandardMaterial({ color: "#9a825c", roughness: 1 }),
  corvoRoof: new THREE.MeshStandardMaterial({ color: "#9d4e3f", roughness: .96 }),
  wanoFuji: new THREE.MeshStandardMaterial({ color: "#427eb8", roughness: 0.96 }),
  wanoIndigo: new THREE.MeshStandardMaterial({ color: "#2d3f6e", roughness: 0.9 }),
  wanoPlum: new THREE.MeshStandardMaterial({ color: "#6c4878", roughness: 0.92 }),
  wanoRed: new THREE.MeshStandardMaterial({ color: "#c43d3d", roughness: 0.9 }),
  wanoOchre: new THREE.MeshStandardMaterial({ color: "#dfb183", roughness: 0.96 }),
};

SCENERY_MATERIALS.elbafRainbow.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
    outgoingLight = diffuseColor.rgb;
    #include <opaque_fragment>
  `);
};

SCENERY_MATERIALS.elbafFalls.onBeforeCompile = (shader) => {
  shader.uniforms.elbafFlowTime = elbafFlowTime;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vElbafFlow;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvElbafFlow = position;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform float elbafFlowTime;\nvarying vec3 vElbafFlow;")
    .replace("#include <color_fragment>", `
      #include <color_fragment>
      float stream = sin(vElbafFlow.z * 17.0 + sin(vElbafFlow.z * 5.0)) * .36;
      float flow = sin(vElbafFlow.y * 2.1 + elbafFlowTime * 5.8 + vElbafFlow.z * 4.2);
      float foam = smoothstep(.22, .95, .34 + stream + flow * .27);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .98, 1.0), .21 + foam * .72);
    `);
};

export const SCENERY_BAKED_SHINY = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.38,
  metalness: 0.55,
});

function isBakeableOpaque(material: THREE.MeshStandardMaterial): boolean {
  // Batch compatible finishes. Water and coloured glass keep their individual response to light.
  const { r, g, b } = material.emissive;
  const similarFinish = material.metalness >= 0.3
    ? Math.abs(material.metalness - SCENERY_BAKED_SHINY.metalness) <= .075
      && Math.abs(material.roughness - SCENERY_BAKED_SHINY.roughness) <= .045
    : material.metalness === 0 && material.roughness >= .88;
  return !material.transparent
    && !material.vertexColors
    && (material.emissiveIntensity === 0 || (r === 0 && g === 0 && b === 0))
    && material.side === THREE.FrontSide
    && similarFinish
    && material.opacity >= 1;
}

function bakeVertexColor(geometry: THREE.BufferGeometry, color: THREE.Color): void {
  const pos = geometry.getAttribute("position");
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < colors.length; i += 3) {
    colors[i] = color.r;
    colors[i + 1] = color.g;
    colors[i + 2] = color.b;
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
}

export interface SceneryBatch {
  material: THREE.MeshStandardMaterial;
  geometry: THREE.BufferGeometry;
  section: number | null;
}

class Builder {
  private pieces = new Map<string, { key: MaterialKey; section: number | null; shapes: THREE.BufferGeometry[] }>();

  constructor(private readonly splitForeground = false, public readonly distantLod = false) {}

  add(geometry: THREE.BufferGeometry, material: MaterialKey, position: Point, rotation: Point = [0, 0, 0], scale: Point = [1, 1, 1]) {
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...position),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
      new THREE.Vector3(...scale),
    );
    const plain = geometry.index ? geometry.toNonIndexed() : geometry;
    if (plain !== geometry) geometry.dispose();
    for (const attr of Object.keys(plain.attributes)) {
      if (attr !== "position" && attr !== "normal" && !(SCENERY_MATERIALS[material].vertexColors && attr === "color")) {
        plain.deleteAttribute(attr);
      }
    }
    if (!plain.hasAttribute("normal")) plain.computeVertexNormals();
    plain.applyMatrix4(matrix);
    plain.computeBoundingBox();
    const bounds = plain.boundingBox!;
    if (this.distantLod) {
      const maxDim = Math.max(
        bounds.max.x - bounds.min.x,
        bounds.max.y - bounds.min.y,
        bounds.max.z - bounds.min.z,
      );
      if (maxDim < 0.85) {
        plain.dispose();
        return;
      }
    }
    // Les canaux et autres bandes continues gardent leur lot d'origine.
    const section = this.splitForeground && bounds.max.y > .5 && bounds.max.z - bounds.min.z < 28
      ? Math.floor((bounds.min.z + bounds.max.z) / 80) : null;
    const id = `${material}:${section}`;
    const group = this.pieces.get(id) ?? { key: material, section, shapes: [] };
    group.shapes.push(plain);
    this.pieces.set(id, group);
  }

  box(material: MaterialKey, position: Point, size: Point, rotation: Point = [0, 0, 0]) {
    this.add(new THREE.BoxGeometry(...size), material, position, rotation);
  }

  cylinder(material: MaterialKey, position: Point, top: number, bottom: number, height: number, segments = 12, rotation: Point = [0, 0, 0]) {
    const seg = this.distantLod ? Math.max(4, Math.round(segments * 0.35)) : segments;
    this.add(new THREE.CylinderGeometry(top, bottom, height, seg), material, position, rotation);
  }

  sphere(material: MaterialKey, position: Point, radius: number, scale: Point = [1, 1, 1], segments = 12) {
    const wSeg = this.distantLod ? Math.max(4, Math.round(segments * 0.35)) : segments;
    const hSeg = this.distantLod ? 3 : 8;
    this.add(new THREE.SphereGeometry(radius, wSeg, hSeg), material, position, [0, 0, 0], scale);
  }

  dome(material: MaterialKey, position: Point, radius: number, scale: Point = [1, 1, 1]) {
    this.add(
      new THREE.SphereGeometry(radius, this.distantLod ? 6 : 16, this.distantLod ? 3 : 8, 0, Math.PI * 2, 0, Math.PI / 2),
      material,
      position,
      [0, 0, 0],
      scale,
    );
  }

  ring(material: MaterialKey, position: Point, radius: number, tube: number, rotation: Point = [Math.PI / 2, 0, 0]) {
    this.add(new THREE.TorusGeometry(radius, tube, this.distantLod ? 3 : 5, this.distantLod ? 6 : 24), material, position, rotation);
  }

  curve(material: MaterialKey, points: Point[], radius: number, segments = 16) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const tSeg = this.distantLod ? Math.max(4, Math.round(segments * 0.35)) : segments;
    this.add(new THREE.TubeGeometry(curve, tSeg, radius, this.distantLod ? 3 : 6, false), material, [0, 0, 0]);
  }

  // A hip roof with raised eave corners, rather than a four-sided cone.
  roof(material: MaterialKey, position: Point, width: number, depth: number, height: number) {
    const perimeter = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    const vertices: number[] = [];
    const rings = [[1, 1, 0], [0.71, 0.73, height * 0.28], [0.1, 0.55, height]];
    const vertex = (ring: number, edge: number): Point => {
      const [x, z] = perimeter[edge % 8];
      const [w, d, y] = rings[ring];
      return [x * width * w / 2, y + (ring === 0 && edge % 2 === 0 ? height * 0.22 : 0), z * depth * d / 2];
    };
    for (let ring = 0; ring < 2; ring++) {
      for (let edge = 0; edge < 8; edge++) {
        const a = vertex(ring, edge), b = vertex(ring, edge + 1);
        const c = vertex(ring + 1, edge + 1), d = vertex(ring + 1, edge);
        vertices.push(...a, ...c, ...b, ...a, ...d, ...c);
      }
    }
    // Fermer le sommet au faîtage (ring 2) et le soffite sous ring 0 (-Y) contre le backface culling.
    const ridgeTop: Point = [0, height, 0];
    const soffitCenter: Point = [0, 0, 0];
    for (let edge = 0; edge < 8; edge++) {
      const topA = vertex(2, edge), topB = vertex(2, edge + 1);
      vertices.push(...ridgeTop, ...topB, ...topA);
      const botA = vertex(0, edge), botB = vertex(0, edge + 1);
      vertices.push(...soffitCenter, ...botA, ...botB);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    geometry.computeVertexNormals();
    this.add(geometry, material, position);
  }

  finish(): SceneryBatch[] {
    const mergedBuckets = new Map<
      string,
      { material: THREE.MeshStandardMaterial; section: number | null; shapes: THREE.BufferGeometry[] }
    >();
    for (const { key, section, shapes } of this.pieces.values()) {
      const mat = SCENERY_MATERIALS[key];
      if (isBakeableOpaque(mat) && key !== "elbafRainbow" && key !== "elbafFalls") {
        const targetMat = mat.metalness >= 0.3 ? SCENERY_BAKED_SHINY : SCENERY_BAKED_MATTE;
        const bucketId = `${targetMat.uuid}:${section}`;
        let bucket = mergedBuckets.get(bucketId);
        if (!bucket) {
          bucket = { material: targetMat, section, shapes: [] };
          mergedBuckets.set(bucketId, bucket);
        }
        for (const shape of shapes) {
          bakeVertexColor(shape, mat.color);
          bucket.shapes.push(shape);
        }
      } else {
        const bucketId = `${mat.uuid}:${section}`;
        let bucket = mergedBuckets.get(bucketId);
        if (!bucket) {
          bucket = { material: mat, section, shapes: [] };
          mergedBuckets.set(bucketId, bucket);
        }
        bucket.shapes.push(...shapes);
      }
    }

    return Array.from(mergedBuckets.values(), ({ material, section, shapes }) => {
      const geometry = shapes.length === 1 ? shapes[0] : mergeGeometries(shapes, false)!;
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      setSceneryParts(geometry, shapes);
      if (shapes.length > 1) shapes.forEach((shape) => shape.dispose());
      return { material, geometry, section };
    });
  }
}

function arch(b: Builder, x: number, y: number, z: number, width: number, height: number, wall: MaterialKey = "cream") {
  // Entrances/windows face west, towards the road, with a rounded stone crown.
  b.box("dark", [x, y + height * 0.36, z], [0.09, height * 0.72, width]);
  b.dome("dark", [x - 0.005, y + height * 0.72, z], width / 2, [0.08, 1, 1]);
  b.box(wall, [x - 0.08, y + height * 0.35, z - width * 0.6], [0.2, height * 0.75, width * 0.16]);
  b.box(wall, [x - 0.08, y + height * 0.35, z + width * 0.6], [0.2, height * 0.75, width * 0.16]);
}

function palaceTower(b: Builder, x: number, y: number, z: number, height: number, radius: number) {
  b.cylinder("cream", [x, y + height / 2, z], radius * 0.9, radius, height);
  b.cylinder("sandLight", [x, y + height * 0.8, z], radius * 1.12, radius * 1.12, 0.4);
  b.cylinder("sandLight", [x, y + height, z], radius * 1.15, radius, 0.45);
  b.dome("turquoise", [x, y + height + 0.2, z], radius * 1.17, [1, 1.35, 1]);
  b.cylinder("gold", [x, y + height + radius * 1.65, z], 0, 0.16, radius * 0.8, 6);
  arch(b, x - radius * 0.94, y + height * 0.52, z, radius * 0.58, radius * 1.4);
}

function oasisPalm(b: Builder, x: number, y: number, z: number, height: number, lowPower: boolean) {
  const lean = Math.sin(z * 0.4) * height * 0.12;
  const crown: Point = [x + lean, y + height, z + height * 0.05];
  b.curve("wood", [[x, y - 0.12, z], [x + lean * 0.35, y + height * 0.55, z], crown], 0.15, 5);
  b.cylinder("sandstone", [x, y + 0.17, z], 0.18, 0.29, 0.58, 6);
  b.sphere("foliageDeep", crown, 0.3, [0.85, 1, 0.85], 7);

  const fronds = b.distantLod ? 4 : lowPower ? 5 : 8;
  const sections = b.distantLod ? 3 : lowPower ? 4 : 7;
  for (let i = 0; i < fronds; i++) {
    const angle = i / fronds * Math.PI * 2 + z * 0.16;
    const length = height * (0.36 + i % 3 * 0.06);
    const droop = 0.38 + i % 3 * 0.19;
    const at = (t: number, side: number): Point => {
      const serration = Math.round(t * sections) % 2 === 0 ? 1 : 0.72;
      const cross = side * length * 0.15 * Math.sin(Math.PI * t) * serration;
      return [
        Math.cos(angle) * length * t - Math.sin(angle) * cross,
        length * (0.22 * Math.sin(Math.PI * t) - droop * t * t * 0.63) - Math.abs(cross) * 0.52,
        Math.sin(angle) * length * t + Math.cos(angle) * cross,
      ];
    };
    const points: number[] = [];
    for (let segment = 0; segment < sections; segment++) {
      const start = segment / sections;
      const end = (segment + 1) / sections;
      const rib = at(start, 0), nextRib = at(end, 0);
      for (const edge of [-1, 1]) {
        const outer = at(start, edge), nextOuter = at(end, edge);
        const faces = edge === -1 ? [rib, nextRib, nextOuter, rib, nextOuter, outer] : [rib, nextOuter, nextRib, rib, outer, nextOuter];
        points.push(...faces.flat(), ...[faces[2], faces[1], faces[0], faces[5], faces[4], faces[3]].flat());
      }
    }
    const leaf = new THREE.BufferGeometry();
    leaf.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    b.add(leaf, i % 3 === 0 ? "leafLight" : "leaf", crown);
  }
}

function erodedRockLayers(b: Builder, x: number, z: number, depthScale: number,
  rings: Array<[height: number, radius: number, material: MaterialKey]>, lowPower: boolean) {
  const count = b.distantLod ? 11 : lowPower ? 16 : 25;
  const point = (angle: number, layer: number): Point => {
    const [y, radius] = rings[layer];
    const edge = radius * (1 + Math.sin(angle * 5 + 0.7) * 0.06 + Math.cos(angle * 9) * 0.035);
    const ridge = Math.sin(angle * 3 + layer * 0.25) * (layer === rings.length - 1 ? 0 : 0.23);
    return [edge * Math.cos(angle), y + ridge, edge * Math.sin(angle) * depthScale];
  };
  for (let layer = 1; layer < rings.length; layer++) {
    const vertices: number[] = [];
    for (let i = 0; i < count; i++) {
      const start = i / count * Math.PI * 2, end = ((i + 1) % count) / count * Math.PI * 2;
      const a = point(start, layer - 1), d = point(start, layer);
      const c = point(end, layer), e = point(end, layer - 1);
      vertices.push(...a, ...d, ...c, ...a, ...c, ...e);
      if (layer === rings.length - 1) vertices.push(0, rings[layer][0], 0, ...c, ...d);
    }
    const rock = new THREE.BufferGeometry();
    rock.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    b.add(rock, rings[layer][2], [x, 0, z]);
  }
}

function alabastaPortal(b: Builder, x: number, y: number, z: number, span: number, rise: number, lowPower: boolean) {
  const archShape = (radius: number, footing: number) => {
    const shape = new THREE.Shape();
    shape.moveTo(-radius, footing);
    shape.lineTo(radius, footing);
    shape.lineTo(radius, rise);
    shape.absarc(0, rise, radius, 0, Math.PI, false);
    shape.closePath();
    return shape;
  };
  const detail = lowPower ? 4 : 8;
  b.add(new THREE.ShapeGeometry(archShape(span * 0.64, -0.12), detail), "turquoise", [x, y, z], [0, -Math.PI / 2, 0]);
  b.add(new THREE.ShapeGeometry(archShape(span * 0.53, 0.04), detail), "cream", [x - 0.035, y, z], [0, -Math.PI / 2, 0]);
  b.add(new THREE.ShapeGeometry(archShape(span * 0.45, 0.1), detail), "dark", [x - 0.065, y, z], [0, -Math.PI / 2, 0]);
  if (!lowPower) {
    for (const offset of [-0.23, 0, 0.23]) {
      b.box("oldGold", [x - 0.09, y + rise * 0.53, z + offset * span], [0.055, rise * 0.87, 0.055]);
    }
    b.box("oldGold", [x - 0.09, y + rise * 0.68, z], [0.065, 0.08, span * 0.79]);
  }
}

function alabasta(b: Builder, lowPower: boolean) {
  // ALABASTA — Plateau d'Alubarna, Palais Royal des Nefertari, Tour de l'Horloge et grand escalier cérémoniel.
  // 1. Plateau rocheux en grès chaud avec contreforts sculptés.
  erodedRockLayers(b, 0, 0, 1.05, [
    [-0.18, 17.1, "sandstone"], [1.35, 16.9, "sandstone"], [2.7, 16.0, "peach"],
    [3.1, 16.1, "sandLight"], [5.55, 15.3, "sandstone"], [6.15, 15.4, "peach"],
    [7.85, 14.7, "sandstone"], [8.78, 15.45, "sandLight"],
  ], lowPower);
  for (const [x, z, width, height] of [[-13.5, 9.5, 3.7, 4.2], [-15.5, -8.7, 2.8, 3.4], [-7.8, 15, 3.2, 2.6], [6.3, -15.9, 4.2, 4.1]]) {
    erodedRockLayers(b, x, z, 0.79, [[-0.18, width, "sandstone"], [height * 0.63, width * 0.63, "sandstone"],
      [height * 0.77, width * 0.63, "peach"], [height, width * 0.44, "sandLight"]], lowPower);
  }

  // 2. Palais Royal d'Alubarna (marbre crème, coupoles turquoise royales, incrustations géométriques et or).
  b.cylinder("cream", [0, 9.2, 0], 12.8, 13.7, 1.0, 16);
  b.box("sandLight", [0, 12.9, 0], [11.6, 6.8, 12.2]);
  b.box("cream", [-0.1, 16.35, 0], [12.5, 0.65, 13.0]);
  b.box("turquoise", [-0.1, 16.8, 0], [12.1, 0.25, 12.6]);
  // Pavillon supérieur et grande coupole turquoise royale avec flèche dorée.
  b.box("cream", [-1.2, 18.0, 0], [7.2, 3.0, 8.2]);
  b.dome("turquoise", [-1.2, 19.55, 0], 4.35, [1, 1.28, 1]);
  b.ring("gold", [-1.2, 19.65, 0], 4.3, 0.14);
  if (!lowPower) {
    for (let rib = 0; rib < 10; rib++) {
      const angle = rib * Math.PI / 5;
      const ribPoints = [0.02, 0.38, 0.76, 1.14, 1.47].map((p): Point => [
        -1.2 + Math.cos(angle) * Math.cos(p) * 4.37,
        19.55 + Math.sin(p) * 5.59,
        Math.sin(angle) * Math.cos(p) * 4.37,
      ]);
      b.curve("jadeRoof", ribPoints, 0.065, 8);
    }
  }
  b.cylinder("gold", [-1.2, 25.4, 0], 0, 0.24, 1.8, 8);
  b.sphere("gold", [-1.2, 26.35, 0], 0.36);

  // 4 minarets à coupoles turquoise + ailes latérales du palais.
  for (const side of [-1, 1]) {
    palaceTower(b, -2.5, 9.6, side * 8.2, 7.9, 1.55);
    palaceTower(b, 6.4, 9.6, side * 6.6, 10.4, 1.38);
    b.box("cream", [-1.2, 11.3, side * 10.9], [9.2, 3.2, 3.3]);
    b.dome("turquoise", [-2.0, 12.95, side * 10.9], 1.7, [1.2, 0.88, 1]);
    b.cylinder("gold", [-2.0, 14.6, side * 10.9], 0, 0.1, 0.65, 6);
  }
  b.box("sandstone", [-5.82, 13.12, 0], [0.18, 4.0, 11.6]);
  for (const z of [-4.6, -2.6, 2.6, 4.6]) {
    alabastaPortal(b, -6.03, 11.62, z, 0.98, 1.45, lowPower);
  }
  for (const z of [-5.68, -3.61, -1.56, 1.56, 3.61, 5.68]) {
    b.box("cream", [-6.13, 12.64, z], [0.45, 5.6, 0.26]);
    b.box("oldGold", [-6.16, 15.24, z], [0.55, 0.19, 0.43]);
  }
  b.box("cream", [-6.12, 15.66, 0], [0.58, 0.52, 12.13]);
  b.box("turquoise", [-6.46, 15.68, 0], [0.18, 0.14, 11.75]);
  b.box("cream", [-5.99, 12.16, 0], [0.55, 4.92, 3.0]);
  alabastaPortal(b, -6.31, 9.82, 0, 2.12, 3.58, lowPower);
  b.box("oldGold", [-6.41, 14.64, 0], [0.18, 0.51, 0.51], [Math.PI / 4, 0, 0]);
  b.box("turquoise", [-7.4, 9.73, 0], [2.5, 0.10, 2.43]);

  // L'escalier longe le flanc visible du plateau et rejoint la terrasse par un palier.
  const stairCount = b.distantLod ? 8 : lowPower ? 14 : 22;
  const stairLength = 21.2;
  const stairStart = 15.8;
  const treadDepth = stairLength / stairCount;
  const stairWall = new THREE.Shape();
  stairWall.moveTo(stairStart, -0.22);
  for (let i = 0; i < stairCount; i++) {
    const top = 0.22 + 8.63 * (i + 1) / stairCount;
    const z = stairStart - (i + 0.5) * treadDepth;
    b.box("sandstone", [-16.95, (top - 0.22) / 2, z], [3.5, top + 0.22, treadDepth]);
    b.box(i % 2 ? "cream" : "sandLight", [-16.91, top, z], [3.62, 0.18, treadDepth - 0.018]);
    b.box("sandLight", [-18.81, top + 0.59, z], [0.52, 0.19, treadDepth - 0.025]);
    stairWall.lineTo(z + treadDepth / 2, top + 0.53);
    stairWall.lineTo(z - treadDepth / 2, top + 0.53);
  }
  stairWall.lineTo(stairStart - stairLength, -0.22);
  stairWall.closePath();
  b.add(new THREE.ExtrudeGeometry(stairWall, { depth: .39, bevelEnabled: false }), "peach", [-18.56, 0, 0], [0, -Math.PI / 2, 0]);
  for (const height of [0.84, 2.26, 3.68, 5.1, 6.52]) {
    const length = stairLength * (1 - (height - 0.31) / 8.63) - 0.52;
    b.box("sandstone", [-18.956, height, stairStart - stairLength + (length + 0.26) / 2], [0.032, 0.085, length]);
  }
  b.box("sandstone", [-15.8, 7.95, -6.45], [6.3, 1.9, 3.8]);
  b.box("cream", [-15.66, 8.9, -6.4], [6.42, 0.23, 3.95]);
  b.box("sandLight", [-10.65, 8.88, -4.85], [4.1, 0.26, 3.3]);

  if (!lowPower) {
    // Quartier d'Alubarna ceinturant le plateau : maisons blanches/ocre à dômes et auvents de souk.
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.42 + i * Math.PI * 0.14;
      const hx = Math.cos(a) * 12.2 + 0.4, hz = Math.sin(a) * 12.2;
      const hh = 2.0 + (i % 3) * 0.6;
      b.box(i % 2 ? "cream" : "peach", [hx, 8.75 + hh / 2, hz], [2.7, hh, 2.5]);
      b.box("sandLight", [hx, 8.75 + hh + 0.1, hz], [3.0, 0.22, 2.8]);
      if (i % 2 === 0) b.dome("cream", [hx, 8.75 + hh + 0.2, hz], 0.95, [1, 0.75, 1]);
      b.box(i % 2 ? "turquoise" : "coral", [hx - 1.4, 9.6, hz], [0.95, 0.14, 2.2], [0, 0, 0.28]);
    }
    // Rempart crénelé blanc tout autour du plateau d'Alubarna.
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      b.box("cream", [Math.cos(a) * 13.6, 9.15, Math.sin(a) * 13.6], [0.72, 0.9, 0.72]);
    }
    // Obélisques ancrés au pied (y = 0) et sur le plateau (y = 8.75, sans flottement !) + braseros royaux.
    for (const side of [-1, 1]) {
      b.cylinder("sandstone", [-18.2, 2.2, side * 3.8], 0.35, 0.6, 4.4, 4);
      b.cylinder("gold", [-18.2, 4.75, side * 3.8], 0, 0.35, 0.72, 4);
      b.cylinder("sandstone", [-9.6, 10.65, side * 3.5], 0.28, 0.45, 3.8, 4);
      b.cylinder("gold", [-9.6, 12.85, side * 3.5], 0, 0.28, 0.62, 4);
      b.cylinder("sandstone", [-8.0, 9.65, side * 2.5], 0.44, 0.54, 1.1, 8);
      b.sphere("lamp", [-8.0, 10.45, side * 2.5], 0.42);
    }
  }
  const cx = -16.8, cz = -10.4;
  b.box("sandstone", [cx, 0.9, cz], [3.8, 1.8, 3.8]);
  b.box("cream", [cx, 7.6, cz], [3.0, 11.8, 3.0]);
  b.box("turquoise", [cx, 13.5, cz], [3.2, 0.4, 3.2]);
  b.box("sandLight", [cx, 13.9, cz], [3.4, 0.38, 3.4]);
  b.dome("turquoise", [cx, 14.15, cz], 1.72, [1, 1.22, 1]);
  b.cylinder("gold", [cx, 16.9, cz], 0, 0.16, 1.5, 8);
  b.cylinder("cream", [cx - 1.55, 11.2, cz], 0.95, 0.95, 0.14, 16, [0, 0, Math.PI / 2]);
  b.ring("oldGold", [cx - 1.62, 11.2, cz], 0.95, 0.08, [0, Math.PI / 2, 0]);
  b.box("dark", [cx - 1.72, 11.42, cz], [0.08, 0.56, 0.08]);
  b.box("dark", [cx - 1.72, 11.26, cz + 0.26], [0.08, 0.08, 0.52], [-0.27, 0, 0]);
  alabastaPortal(b, cx - 1.52, 1.8, cz, 1.08, 2.05, lowPower);
  alabastaPortal(b, cx - 1.52, 6.63, cz, 0.67, 1.10, lowPower);
}

function venetianWindow(b: Builder, material: MaterialKey, x: number, y: number, z: number,
  width: number, height: number, facing: -1 | 1, lowPower: boolean) {
  const radius = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(radius, 0);
  shape.lineTo(radius, height - radius);
  shape.absarc(0, height - radius, radius, 0, Math.PI, false);
  shape.closePath();
  b.add(new THREE.ShapeGeometry(shape, lowPower ? 3 : 6), material, [x, y, z], [0, facing * Math.PI / 2, 0]);
}

function venetianHouse(
  b: Builder,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  color: MaterialKey,
  lowPower: boolean,
  domed = false,
  facing: -1 | 1 = -1,
) {
  const depth = width * 0.84;
  const façade = x + facing * width / 2;
  // Socle en pierre ancré dans le sol/la terrasse pour éviter tout flottement.
  b.box("cream", [x, y + 0.22, z], [width + 0.24, 0.56, depth + 0.24]);
  b.box(color, [x, y + height / 2, z], [width, height, depth]);
  // Corniche supérieure en pierre claire.
  b.box("cream", [x, y + height - 0.14, z], [width + 0.36, 0.32, depth + 0.36]);
  if (domed) {
    b.cylinder("cream", [x, y + height + 0.45, z], width * 0.36, width * 0.4, 0.9, 12);
    b.dome("turquoise", [x, y + height + 0.85, z], width * 0.38, [1, 1.15, 1]);
    b.cylinder("gold", [x, y + height + 0.85 + width * 0.44 + 0.35, z], 0, 0.08, 0.75, 6);
  } else {
    b.roof("roof", [x, y + height, z], width + 0.75, depth + 0.65, 1.15);
    b.box("cream", [x + width * 0.24, y + height + 1.05, z + depth * 0.18], [0.34, 0.95, 0.38]);
    b.box("roof", [x + width * 0.24, y + height + 1.56, z + depth * 0.18], [0.46, 0.12, 0.5]);
  }
  const floors = lowPower ? 2 : Math.max(2, Math.min(4, Math.floor(height / 2.2)));
  for (let floor = 0; floor < floors; floor++) {
    const wy = y + 0.9 + floor * (height - 1.9) / Math.max(1, floors - 1);
    if (floor > 0) b.box("cream", [façade + facing * 0.035, wy - 0.27, z], [0.12, 0.11, depth]);
    for (const side of [-1, 1]) {
      // Fenêtres vénitiennes en pierre claire, volets et appuis en saillie côté canal.
      const lit = (floor + (side > 0 ? 1 : 0)) % 2 === 0;
      const wz = z + side * width * 0.23;
      const opening = Math.min(0.52, width * 0.22);
      venetianWindow(b, "cream", façade + facing * 0.06, wy - 0.10, wz, opening + 0.18, 1.09, facing, lowPower);
      venetianWindow(b, lit && !lowPower ? "lamp" : "dark", façade + facing * 0.075, wy - 0.04, wz, opening, 0.9, facing, lowPower);
      if (!lowPower) {
        b.box(color === "blueHouse" ? "jadeRoof" : "turquoise", [façade + facing * 0.08, wy + 0.29, wz + side * (opening / 2 + 0.12)], [0.15, 0.75, 0.18]);
        b.box("cream", [façade + facing * 0.13, wy - 0.07, wz], [0.21, 0.10, opening + 0.33]);
      }
      // Façades nord/sud.
      b.box(lit ? "lamp" : "dark", [x + side * width * 0.23, wy + 0.38, z - depth / 2 - 0.04], [0.5, 0.92, 0.07]);
      if (!lowPower) {
        b.box(lit ? "dark" : "lamp", [x + side * width * 0.23, wy + 0.38, z + depth / 2 + 0.04], [0.5, 0.92, 0.07]);
      }
    }
    if (!lowPower && floor === 1) {
      b.box("cream", [façade + facing * 0.32, wy - 0.12, z], [0.68, 0.14, depth * 0.72]);
      b.box("dark", [façade + facing * 0.64, wy + 0.29, z], [0.075, 0.08, depth * 0.72]);
      for (const rail of [-0.31, -0.15, 0, 0.15, 0.31]) {
        b.box("dark", [façade + facing * 0.62, wy + 0.1, z + rail * depth], [0.075, 0.38, 0.075]);
      }
    }
  }
}

function yagaraGondola(
  b: Builder,
  x: number,
  y: number,
  z: number,
  dir: 1 | -1,
  canopy: MaterialKey,
  lowPower: boolean,
) {
  // Coque de gondole vénitienne effilée.
  b.sphere("dark", [x, y + 0.14, z], 1, [0.76, 0.26, 2.35]);
  b.sphere("wood", [x, y + 0.26, z], 1, [0.58, 0.12, 1.95]);
  // Proue et poupe relevées typiques de Water 7.
  b.box("gold", [x, y + 0.42, z + dir * 2.15], [0.16, 0.42, 0.24], [dir * 0.35, 0, 0]);
  // Yagara Bull devant la gondole (corps turquoise, cou élancé, tête et crête).
  const yz = z - dir * 2.55;
  b.sphere("turquoise", [x, y + 0.24, yz], 0.56, [0.82, 0.62, 1.25]);
  b.cylinder("turquoise", [x, y + 0.62, yz - dir * 0.48], 0.24, 0.32, 0.76, 8, [-dir * 0.28, 0, 0]);
  b.sphere("turquoise", [x, y + 0.96, yz - dir * 0.66], 0.32, [0.88, 0.82, 1.15]);
  b.box("foam", [x, y + 1.14, yz - dir * 0.46], [0.1, 0.26, 0.34], [dir * 0.3, 0, 0]);
  if (!lowPower) {
    // Harnais doré et dais coloré au-dessus des passagers.
    b.box("gold", [x, y + 0.48, z - dir * 1.4], [0.62, 0.07, 1.35]);
    b.box(canopy, [x, y + 1.12, z + dir * 0.15], [1.08, 0.14, 1.95]);
    b.box("cream", [x, y + 1.03, z + dir * 0.15], [1.12, 0.06, 2.0]);
    for (const sx of [-0.46, 0.46]) {
      for (const sz of [-0.68, 0.98]) {
        b.cylinder("wood", [x + sx, y + 0.68, z + dir * sz], 0.045, 0.05, 0.84, 6);
      }
    }
    b.sphere("lamp", [x, y + 0.72, z + dir * 1.9], 0.14);
  }
}

function venetianBridge(b: Builder, centerX: number, z: number, lowPower: boolean) {
  const archProfile = new THREE.Shape();
  archProfile.moveTo(-4.65, -0.05);
  archProfile.lineTo(-2.51, -0.05);
  archProfile.lineTo(-2.51, 0.29);
  archProfile.absellipse(0, 0.29, 2.51, 1.43, Math.PI, 0, true, 0);
  archProfile.lineTo(2.51, -0.05);
  archProfile.lineTo(4.65, -0.05);
  archProfile.lineTo(4.65, 0.47);
  archProfile.quadraticCurveTo(2.1, 1.48, 1.36, 1.95);
  archProfile.quadraticCurveTo(0, 2.66, -1.36, 1.95);
  archProfile.quadraticCurveTo(-2.1, 1.48, -4.65, 0.47);
  archProfile.closePath();
  b.add(new THREE.ExtrudeGeometry(archProfile, { depth: 2.68, bevelEnabled: false, curveSegments: lowPower ? 5 : 10 }),
    "sandLight", [centerX, 0.08, z - 1.34]);

  const profile: Array<[number, number]> = [[-4.6, .55], [-3.1, 1.23], [-1.52, 2.0], [0, 2.36], [1.52, 2.0], [3.1, 1.23], [4.6, .55]];
  for (const side of [-1, 1]) {
    const edgeZ = z + side * 1.35;
    b.curve("cream", profile.map(([x, h]): Point => [centerX + x, h + 0.55, edgeZ]), 0.12, lowPower ? 8 : 14);
    b.curve("cream", profile.map(([x, h]): Point => [centerX + x, h + 0.03, edgeZ]), 0.11, lowPower ? 8 : 14);
    for (const [x, h] of profile) b.box("cream", [centerX + x, h + 0.3, edgeZ], [0.18, 0.57, 0.18]);
    const stoneArch = [Math.PI, Math.PI * .83, Math.PI * .67, Math.PI * .5, Math.PI * .33, Math.PI * .17, 0];
    b.curve("cream", stoneArch.map((angle): Point => [centerX + Math.cos(angle) * 2.55, 0.42 + Math.sin(angle) * 1.43, edgeZ]), 0.11, lowPower ? 7 : 12);
    if (!lowPower) b.box("oldGold", [centerX, 1.88, z + side * 1.39], [0.28, 0.45, 0.13]);
  }
  if (!lowPower) {
    // 4 lanternes vénitiennes aux entrées du pont.
    for (const edge of [-1, 1]) {
      for (const side of [-1, 1]) {
        const lx = centerX + edge * 4.35;
        const lz = z + side * 1.45;
        b.cylinder("dark", [lx, 1.58, lz], 0.06, 0.09, 2.02, 6);
        b.sphere("lamp", [lx, 2.67, lz], 0.20, [0.85, 1.24, 0.85], 7);
      }
    }
  }
}

function coastalCascade(b: Builder, centerX: number, centerZ: number, angle: number, startRadius: number,
  endRadius: number, top: number, bottom: number, width: number, lowPower: boolean) {
  const lengths = b.distantLod ? 3 : lowPower ? 5 : 8;
  const bands = b.distantLod ? 1 : lowPower ? 3 : 5;
  const radX = Math.cos(angle), radZ = Math.sin(angle);
  const point = (t: number, u: number): Point => {
    const fan = 0.7 + 0.18 * t + 0.36 * Math.pow(t, 3);
    const edgeWaver = 1 + Math.sin(angle * 7 + t * 9) * 0.10;
    const offset = (u - 0.5) * width * fan * edgeWaver;
    const radius = THREE.MathUtils.lerp(startRadius, endRadius, Math.pow(t, 0.78)) + Math.sin(u * Math.PI) * 0.045;
    return [centerX + radX * radius - radZ * offset, THREE.MathUtils.lerp(top, bottom, t * (0.62 + 0.38 * t)), centerZ + radZ * radius + radX * offset];
  };
  for (let i = 0; i < bands; i++) {
    const vertices: number[] = [];
    for (let n = 0; n < lengths; n++) {
      const start = n / lengths, end = (n + 1) / lengths;
      const left = i / bands, right = (i + 1) / bands;
      const a = point(start, left), d = point(end, left), c = point(end, right), e = point(start, right);
      vertices.push(...a, ...e, ...c, ...a, ...c, ...d, ...a, ...c, ...e, ...a, ...d, ...c);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    b.add(geometry, i === 1 ? "foam" : i === 0 && bands > 1 ? "turquoise" : "water", [0, 0, 0]);
  }
}

function waterSeven(b: Builder, lowPower: boolean) {
  // La cité-fontaine monumentale de Water 7, centrée sur wx ≈ 35.6 (x_local = 2.6),
  // dégagée du canal est (x_local = -11, wx = 22) et dans la berge est (wx <= 48).
  const cx = 2.6;

  // 1. Socle portuaire en pierre claire + 4 terrasses circulaires en gradins avec canaux annulaires.
  const tiers = [
    { r: 11.4, bottom: 0.0, h: 3.4 },
    { r: 9.1, bottom: 3.4, h: 3.7 },
    { r: 6.9, bottom: 7.1, h: 3.9 },
    { r: 4.8, bottom: 11.0, h: 3.9 },
  ];

  // Bassin-lagon turquoise au pied de l'île-fontaine.
  b.cylinder("water", [cx, 0.18, 0], 12.2, 12.4, 0.32, 28);
  b.ring("foam", [cx, 0.38, 0], 11.8, 0.22);

  for (let ti = 0; ti < tiers.length; ti++) {
    const { r, bottom, h } = tiers[ti];
    // Mur de soutènement en pierre calcaire + corniche supérieure + parapet.
    b.cylinder(ti % 2 ? "sandLight" : "cream", [cx, bottom + h / 2, 0], r, r + 0.55, h, 28);
    b.cylinder("sandLight", [cx, bottom + h - 0.18, 0], r + 0.24, r + 0.24, 0.34, 28);
    b.cylinder("cream", [cx, bottom + h - 0.65, 0], r + 0.15, r + 0.19, 0.14, 28);
    // Canal annulaire bleu turquoise + écume sur chaque terrasse.
    b.cylinder("water", [cx, bottom + h + 0.06, 0], r - 0.08, r - 0.08, 0.16, 28);
    b.ring("foam", [cx, bottom + h + 0.18, 0], r - 0.26, 0.13);
    // Frise turquoise architecturale à la base de chaque niveau.
    b.cylinder("turquoise", [cx, bottom + 0.32, 0], r + 0.48, r + 0.54, 0.44, 28);

    // Arches d'aqueduc et cascades d'eau plongeant d'un étage à l'autre.
    const flowCount = lowPower ? 5 : 8;
    for (let flow = 0; flow < flowCount; flow++) {
      const angle = (flow / flowCount) * Math.PI * 2 + Math.PI + Math.sin(ti) * 0.17;
      const ca = Math.cos(angle), sa = Math.sin(angle);
      b.box("cream", [cx + ca * (r + 0.12), bottom + h - 0.15, sa * (r + 0.12)], [0.87, 0.38, 1.54], [0, -angle, 0]);
      coastalCascade(b, cx, 0, angle, r + 0.08, r + 0.74, bottom + h + 0.09, bottom + 0.20, flow === 0 ? 1.49 : 1.11, lowPower);
      if (!lowPower) {
        b.sphere("foam", [cx + ca * (r + 0.73), bottom + 0.28, sa * (r + 0.73)], 0.39, [1.35, 0.37, 1.35], 8);
      }
      const midA = angle + Math.PI / flowCount;
      const rWall = r + 0.53;
      const wallX = cx + Math.cos(midA) * rWall, wallZ = Math.sin(midA) * rWall;
      const shape = new THREE.Shape();
      shape.moveTo(-0.49, 0);
      shape.lineTo(0.49, 0);
      shape.lineTo(0.49, 0.91);
      shape.absarc(0, 0.91, 0.49, 0, Math.PI, false);
      shape.closePath();
      b.add(new THREE.ShapeGeometry(shape, lowPower ? 3 : 6), "jadeRoof", [wallX, bottom + 0.48, wallZ], [0, Math.PI / 2 - midA, 0]);
    }
  }

  // 2. Grande Fontaine Sommitale emblématique de Water 7 (y = 14.9 → 26.8).
  b.cylinder("cream", [cx, 16.7, 0], 2.9, 3.8, 3.6, 20);
  b.cylinder("sandLight", [cx, 18.6, 0], 3.55, 3.1, 0.55, 20);
  // Vasque supérieure débordante.
  b.cylinder("water", [cx, 18.95, 0], 3.3, 3.3, 0.22, 20);
  b.ring("foam", [cx, 19.1, 0], 3.1, 0.16);
  // Flèche centrale sculptée de la fontaine.
  b.cylinder("cream", [cx, 20.8, 0], 1.15, 2.0, 3.5, 16);
  b.cylinder("turquoise", [cx, 22.65, 0], 1.55, 1.25, 0.48, 16);
  b.cylinder("cream", [cx, 23.6, 0], 0.65, 1.05, 1.6, 12);
  b.cylinder("gold", [cx, 24.55, 0], 0.18, 0.42, 0.45, 10);
  // Panache d'eau jaillissant du sommet + 6 arcs d'eau retombant dans la vasque.
  b.curve("water", [[cx, 24.7, 0], [cx - 0.11, 25.55, 0.08], [cx + 0.28, 26.55, 0.19], [cx + 0.7, 26.32, 0.31]], 0.29, 12);
  b.sphere("foam", [cx + 0.6, 26.43, 0.32], 0.45, [1.4, 0.62, 1], 9);
  const jetCount = lowPower ? 4 : 8;
  for (let j = 0; j < jetCount; j++) {
    const a = (j / jetCount) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    b.curve(
      "water",
      [
        [cx + ca * 0.45, 25.0, sa * 0.45],
        [cx + ca * 1.75, 24.1, sa * 1.75],
        [cx + ca * 2.65, 21.8, sa * 2.65],
        [cx + ca * 2.95, 19.05, sa * 2.95],
      ],
      0.24,
      10,
    );
    if (!lowPower) {
      b.curve(
        "foam",
        [
          [cx + ca * 0.55, 25.25, sa * 0.55],
          [cx + ca * 1.85, 24.3, sa * 1.85],
          [cx + ca * 2.75, 22.0, sa * 2.75],
        ],
        0.1,
        8,
      );
    }
  }

  // 3. Maisons vénitiennes et palais densément étagés sur CHAQUE terrasse (posés proprement sur les rebords sans clipping).
  const mx = cx - 4.9, mz = -3.1, my = 11.0;
  const tx = cx - 3.45, tz = 6.65;
  const terraceRing = (
    count: number,
    ringRadius: number,
    baseY: number,
    minW: number,
    minH: number,
    angleOffset: number,
    skipAngle?: number,
  ) => {
    const palette: MaterialKey[] = ["coral", "peach", "cream", "blueHouse", "sandLight"];
    for (let i = 0; i < count; i++) {
      if (lowPower && i % 2 === 1) continue;
      const a = angleOffset + (i / count) * Math.PI * 2;
      if (skipAngle !== undefined && Math.abs(Math.atan2(Math.sin(a - skipAngle), Math.cos(a - skipAngle))) < 0.42) continue;
      const hx = cx + Math.cos(a) * ringRadius;
      const hz = Math.sin(a) * ringRadius;
      const w = minW + (i % 3) * 0.28;
      if (Math.hypot(hx - mx, hz - mz) < 1.8 + w * .55 || Math.hypot(hx - tx, hz - tz) < 1.84 + w * .55) continue;
      const h = minH + ((i * 7) % 4) * 0.65;
      const domed = !lowPower && i % 4 === 1;
      venetianHouse(b, hx, baseY, hz, w, h, palette[(i + Math.round(baseY)) % palette.length], lowPower, domed);
    }
  };
  // Terrasse 0 (y = 3.4, rebord entre r = 9.1 et 11.4 → r = 10.25)
  terraceRing(12, 10.05, 3.5, 1.85, 3.25, 0.15, Math.PI);
  // Terrasse 1 (y = 7.1, rebord entre r = 6.9 et 9.1 → r = 8.0)
  terraceRing(9, 7.9, 7.2, 1.76, 3.2, 0.45, Math.PI);
  // Terrasse 2 (y = 11.0, rebord entre r = 4.8 et 6.9 → r = 5.85)
  terraceRing(6, 5.91, 11.1, 1.70, 2.9, 0.98, Math.PI);

  // 4. Siège de la Galley-La (Manoir d'Iceburg) + Tour de l'Horloge sur les hauteurs face au bus.
  // Manoir d'Iceburg sur la terrasse supérieure nord-ouest (bien visible depuis la route).
  b.box("cream", [mx, my + 2.1, mz], [2.9, 4.2, 3.2]);
  b.box("sandLight", [mx, my + 4.3, mz], [3.2, 0.34, 3.5]);
  b.cylinder("cream", [mx, my + 5.05, mz], 1.15, 1.3, 1.2, 12);
  b.dome("turquoise", [mx, my + 5.65, mz], 1.32, [1, 1.25, 1]);
  b.cylinder("gold", [mx, my + 7.45, mz], 0, 0.12, 1.0, 6);
  if (!lowPower) {
    // Colonnade & fenêtre lumineuse du manoir tournées vers le bus (-X).
    for (const cz of [-1.1, -0.35, 0.35, 1.1]) {
      b.cylinder("cream", [mx - 1.62, my + 1.4, mz + cz], 0.11, 0.13, 2.8, 6);
    }
    b.box("sandLight", [mx - 1.62, my + 2.9, mz], [0.42, 0.24, 2.7]);
    b.box("lamp", [mx - 1.48, my + 3.55, mz], [0.06, 0.75, 1.35]);
  }

  // Tour de l'Horloge Galley-La dominant la cité-fontaine.
  b.cylinder("coral", [tx, 12.98, tz], 1.32, 1.68, 11.8, 8);
  for (const level of [8.28, 13.16, 15.8]) b.cylinder("cream", [tx, level, tz], 1.68, 1.68, 0.19, 8);
  b.cylinder("sandLight", [tx, 7.45, tz], 1.8, 1.9, 0.67, 8);
  b.cylinder("cream", [tx, 18.85, tz], 1.82, 1.82, 0.48, 8);
  b.dome("turquoise", [tx, 19.1, tz], 1.85, [1, 1.15, 1]);
  b.cylinder("gold", [tx, 21.85, tz], 0, 0.14, 1.4, 6);
  // Cadran d'horloge orienté vers le bus (-X) avec aiguilles.
  b.cylinder("cream", [tx - 1.38, 17.2, tz], 0.82, 0.82, 0.14, 16, [0, 0, Math.PI / 2]);
  b.ring("gold", [tx - 1.45, 17.2, tz], 0.82, 0.07, [0, Math.PI / 2, 0]);
  b.box("dark", [tx - 1.48, 17.38, tz], [0.08, 0.5, 0.08]);
  b.box("dark", [tx - 1.49, 17.2, tz + 0.22], [0.08, 0.08, 0.44]);

  // 5. Passerelle piétonne vénitienne enjambant le canal est (x_local = -11, wx = 22).
  venetianBridge(b, -11.0, -9.0, lowPower);

  // 6. Dock 1 de la Galley-La : quai en bois, cale sèche avec coque en chantier, grue navale et Yagara Bull.
  b.box("wood", [-13.3, 0.66, 9.5], [2.8, 0.24, 10.6]);
  for (const px of [-14.4, -12.2]) {
    for (const pz of [4.8, 8.0, 11.2, 14.4]) {
      b.cylinder("wood", [px, 0.25, pz], 0.12, 0.14, 0.88, 6);
    }
  }
  // Yagara Bull + gondole amarrée le long du quai dans le canal (x_local = -10.7, wx = 22.3).
  yagaraGondola(b, -10.7, 0.12, 11.8, 1, "coral", lowPower);

  if (!lowPower) {
    // Cale de chantier naval avec coque de navire en bois en construction sur tréteaux.
    b.box("wood", [-13.6, 1.1, 11.4], [1.4, 0.55, 3.6]);
    b.sphere("wood", [-13.6, 1.45, 11.4], 1, [0.95, 0.48, 2.2]);
    b.box("cream", [-13.6, 1.92, 11.4], [1.45, 0.14, 3.2]);
    b.cylinder("wood", [-13.6, 3.1, 11.4], 0.1, 0.14, 2.4, 6);
    // Grue navale de la Galley-La posée sur le quai, flèche treillis orientée vers le canal.
    b.cylinder("metal", [-13.6, 3.4, 6.2], 0.24, 0.36, 6.6, 8);
    b.box("metal", [-11.8, 6.45, 6.2], [4.4, 0.3, 0.34], [0, 0, 0.16]);
    b.box("metal", [-12.6, 5.4, 6.2], [2.4, 0.16, 0.18], [0, 0, 0.62]);
    b.cylinder("gold", [-9.9, 5.25, 6.2], 0.05, 0.05, 2.6, 6);
    b.box("wood", [-9.9, 3.75, 6.2], [1.4, 0.48, 0.95]);
    // Arche d'entrée bleue "Dock 1" et lanternes de port sur le quai.
    for (const pz of [4.8, 14.4]) {
      b.cylinder("dark", [-14.4, 1.85, pz], 0.07, 0.1, 2.2, 6);
      b.sphere("lamp", [-14.4, 3.05, pz], 0.26);
    }
  }
}

type CragBand = [height: number, radius: number, edgeVariation: number, material: MaterialKey];

/** Contiguous rock layers with a shared irregular edge at every seam. */
function sculptedCrag(b: Builder, x: number, z: number, depth: number, phase: number, bands: CragBand[], sides: number) {
  const rings = bands.map(([y, radius, uneven], ring) => Array.from({ length: sides }, (_, side): Point => {
    const angle = side * Math.PI * 2 / sides;
    const fold = Math.sin(angle * 3 + phase) * .075 + Math.cos(angle * 7 - phase) * .055;
    const r = radius * (1 + fold + Math.sin(angle * 5 + ring * .65 + phase) * .025);
    return [x + Math.cos(angle) * r, y + Math.sin(angle * 5 + phase + ring * .32) * uneven, z + Math.sin(angle) * r * depth];
  }));
  const faces = new Map<MaterialKey, number[]>();
  function face(material: MaterialKey, ...points: Point[]) {
    const vertices = faces.get(material) ?? [];
    for (const point of points) vertices.push(...point);
    faces.set(material, vertices);
  }
  const top = rings.length - 1;
  for (let side = 0; side < sides; side++) {
    const next = (side + 1) % sides;
    for (let ring = 0; ring < top; ring++) {
      const lower = rings[ring], upper = rings[ring + 1];
      face(bands[ring][3], lower[side], upper[next], lower[next], lower[side], upper[side], upper[next]);
    }
    face(bands[top][3], [x, bands[top][0], z], rings[top][next], rings[top][side]);
  }
  for (const [material, vertices] of faces) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    b.add(geometry, material, [0, 0, 0]);
  }
}

function skyVineLeaf(b: Builder, root: Point, angle: number, length: number) {
  const [x, y, z] = root;
  const dx = Math.cos(angle), dz = Math.sin(angle);
  const tip: Point = [x + dx * length, y + length * .12, z + dz * length];
  const ridge: Point = [x + dx * length * .54, y + length * .25, z + dz * length * .54];
  const left: Point = [ridge[0] - dz * length * .3, y + length * .07, ridge[2] + dx * length * .3];
  const right: Point = [ridge[0] + dz * length * .24, y + length * .04, ridge[2] - dx * length * .24];
  const facets: Array<[MaterialKey, Point, Point]> = [["leafLight", left, root], ["leaf", root, right], ["leafLight", tip, left], ["leaf", right, tip]];
  for (const [material, a, c] of facets) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...ridge, ...c, ...c, ...ridge, ...a], 3));
    b.add(geometry, material, [0, 0, 0]);
  }
}

function sceneryRibbon(
  b: Builder, material: MaterialKey, points: Point[], width: number, segments: number,
  surfaceHeight?: (x: number, z: number) => number,
) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const edges = Array.from({ length: segments + 1 }, (_, step) => {
    const position = curve.getPoint(step / segments);
    const tangent = curve.getTangent(step / segments);
    const halfWidth = width * (.45 + Math.sin(step * .42) * .05);
    const left: Point = [position.x - tangent.z * halfWidth, position.y, position.z + tangent.x * halfWidth];
    const right: Point = [position.x + tangent.z * halfWidth, position.y, position.z - tangent.x * halfWidth];
    if (surfaceHeight) {
      left[1] = surfaceHeight(left[0], left[2]);
      right[1] = surfaceHeight(right[0], right[2]);
    }
    return [left, right];
  });
  const vertices: number[] = [];
  for (let i = 0; i < segments; i++) {
    const [a, d] = edges[i], [c, e] = edges[i + 1];
    vertices.push(...a, ...c, ...d, ...d, ...c, ...e);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  b.add(geometry, material, [0, 0, 0]);
}

function skyPortGate(b: Builder, x: number, z: number, lowPower: boolean) {
  const at = (u: number, y: number, front = 0): Point => [x + u * .59 + front * .81, y, z + u * .81 - front * .59];
  for (const side of [-1, 1]) {
    const u = side * 4.12;
    b.cylinder("cloudShade", at(u, 1.3), .87, 1.04, 2.6, 10);
    b.cylinder("cloud", at(u, 4.22), .55, .72, 5.84, 10);
    b.ring("oldGold", at(u, 3.14), .72, .11);
    b.ring("gold", at(u, 6.62), .68, .10);
    b.sphere("cloud", at(u, 7.12), .69, [1.08, .73, 1.05], 9);
    for (let feather = 0; feather < (lowPower ? 2 : 3); feather++) {
      b.curve("cloud", [at(side * 4.42, 4.9 + feather * .25), at(side * (5.6 + feather * .22), 6.4 + feather * .4), at(side * (6.2 + feather * .46), 7.9 + feather * .54)], .27 - feather * .04, 7);
    }
  }
  b.curve("cloud", [at(-4.12, 6.61), at(-2.61, 8.13), at(0, 8.89), at(2.61, 8.13), at(4.12, 6.61)], .48, 14);
  b.curve("oldGold", [at(-4.08, 6.75, .36), at(-2.5, 8.26, .36), at(0, 9.02, .36), at(2.5, 8.26, .36), at(4.08, 6.75, .36)], .105, 14);
  b.sphere("lamp", at(0, 8.66, .53), .32, [1, 1.06, 1], 8);
}

function skypiea(b: Builder, lowPower: boolean) {
  // The lower cloud bank recedes in large, shaded masses instead of a uniform ring.
  b.sphere("cloudShade", [1.0, 2.4, 0.7], 10.8, [1.17, .27, 1.05], 14);
  const cloudBank = [[-9.6, 3.8, -9.5, 5.1], [-10.2, 3.1, 1.2, 5.8], [-7.4, 4.2, 10, 5.4], [1.6, 3.2, 12.2, 4.6], [7, 3.6, 6.4, 3.9], [6.8, 3.4, -7, 4.6]];
  for (const [i, [x, y, z, radius]] of cloudBank.entries()) {
    b.sphere("cloud", [x, y, z], radius, [1.12, .51, .93], 10);
    if (!lowPower) b.sphere(i % 2 ? "snow" : "cloudShade", [x - 2.0, y - .78, z + 1.9], radius * .53, [1.15, .55, 1], 9);
  }

  // Upper Yard is a broken shelf of real earth above the White Sea.
  sculptedCrag(b, .35, .4, .94, 1.1, [
    [2.4, 4.7, .35, "elbafCliff"], [4.1, 8.6, .75, "wood"], [5.8, 10.55, .4, "elbafCliff"],
    [7.05, 9.7, .34, "foliageDeep"], [7.65, 9.3, .11, "leaf"],
  ], lowPower ? 10 : 18);
  const jungleMounds: Array<[number, number, number, number, MaterialKey]> = [
    [-6.2, 8.2, -4.6, 3.2, "foliageDeep"],
    [-7.6, 8.0, 2.8, 2.9, "leaf"],
    [-3.2, 8.3, 6.4, 3.0, "foliageDeep"],
    [7.2, 8.1, -5.8, 2.8, "leaf"],
    [6.8, 8.0, 5.6, 2.9, "foliageDeep"],
    [-1.2, 8.2, -6.5, 2.7, "leafLight"],
  ];
  for (const [jx, jy, jz, jr, mat] of jungleMounds) {
    b.sphere(mat, [jx, jy, jz], jr, [1.2, 0.62, 1.1]);
  }
  const jungleTrees = [[-5.8, 7.2, 5.3], [6.5, -4.2, 6.2], [6.9, 4.2, 4.2], [-3.6, -7.6, 3.8]];
  for (const [tx, tz, th] of jungleTrees.slice(0, lowPower ? 2 : 4)) {
    b.curve("elbafBark", [[tx, 7.4, tz], [tx - .48, 7.4 + th * .6, tz], [tx + .5, 7.4 + th, tz + .4]], .38, 6);
    b.sphere("foliageDeep", [tx, 7.6 + th, tz], 2.24, [1.12, .60, 1.32], 9);
    b.sphere("leaf", [tx + .75, 8.4 + th, tz - .5], 1.48, [1.0, .61, 1.22], 9);
    if (!lowPower) b.sphere("leafLight", [tx - .45, 8.65 + th, tz + .6], .85, [1.12, .5, 1.11], 8);
  }

  // Shandora's stone terraces and gilded friezes stay visible below the temple.
  const templeX = 1.15, templeZ = -1.55;
  for (let i = 0; i < 4; i++) {
    const w = 10.6 - i * 1.75;
    const d = 10.2 - i * 1.65;
    const y = 8.15 + i * 1.05;
    b.box(i % 2 ? "peach" : "sandstone", [templeX, y, templeZ], [w, 1.0, d]);
    b.box("oldGold", [templeX, y + 0.48, templeZ], [w + .28, .22, d + .28]);
    for (const side of [-1, 1]) {
      b.box("oldGold", [templeX - w / 2 - .09, y, templeZ + side * d * .39], [.19, .8, d * .16]);
      if (!lowPower) b.box("gold", [templeX - w / 2 - .18, y + .05, templeZ + side * d * .39], [.17, .38, .44], [Math.PI / 4, 0, 0]);
    }
  }
  for (let s = 0; s < 10; s++) {
    const height = .28 + s * .36;
    b.box(s % 3 ? "sandLight" : "peach", [-6.6 + s * .49, 7.63 + height / 2, templeZ], [.55, height, 2.55]);
  }
  for (const side of [-1, 1]) {
    b.box("sandstone", [-4.3, 9.63, templeZ + side * 1.47], [5.75, .37, .42], [0, 0, .63]);
    b.cylinder("oldGold", [-6.82, 8.2, templeZ + side * 1.54], .28, .38, 1.05, 8);
  }
  b.box("sandstone", [templeX, 12.69, templeZ], [3.05, 1.75, 4.05]);
  b.box("oldGold", [templeX, 13.64, templeZ], [3.55, .28, 4.55]);
  arch(b, templeX - 1.54, 11.83, templeZ, 1.15, 1.62, "oldGold");
  if (!lowPower) {
    for (const [x, z, h] of [[-1.6, 5.45, 2.4], [1.65, 5.8, 2.4], [4.5, 5.3, 1.2]]) {
      b.box("sandstone", [x, 7.8 + h / 2, z], [1.05, h, 1.05]);
      b.box("oldGold", [x, 7.87 + h, z], [1.29, .3, 1.29]);
    }
    b.box("sandstone", [0, 10.3, 5.61], [4.2, .5, 1.2]);
    b.box("dark", [-5.45, 8.63, 3.85], [1.45, 1.9, 1.65]);
    for (let mark = 0; mark < 9; mark++) {
      b.box("oldGold", [-6.19, 8.25 + .34 * Math.floor(mark / 3), 3.51 + .32 * (mark % 3)], [.04, .12, .17], [mark * .74, 0, 0]);
    }
  }

  const jackCenter = (t: number): Point => [-2.4 + Math.sin(t * 7.1) * 2.0, 6 + t * 32.7, 3.55 + Math.sin(t * 5.1) * 1.5];
  const stalk = Array.from({ length: 14 }, (_, i) => jackCenter(i / 13));
  b.curve("foliageDeep", stalk, 1.13, 30);
  for (let strand = 0; strand < 2; strand++) {
    const points: Point[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const [x, y, z] = jackCenter(t);
      const a = t * 14 + strand * Math.PI;
      points.push([x + Math.cos(a) * .94, y, z + Math.sin(a) * .94]);
    }
    b.curve(strand ? "leafLight" : "leaf", points, strand ? .36 : .57, lowPower ? 24 : 36);
  }
  const [tipX, tipY, tipZ] = jackCenter(1);
  b.sphere("foliageDeep", [tipX, tipY - .15, tipZ], 1.12, [1, .61, 1], 9);
  b.curve("leaf", [[tipX, tipY, tipZ], [tipX + .56, tipY + 1.18, tipZ + .16], [tipX + 1.85, tipY + 2.06, tipZ + .77], [tipX + 2.66, tipY + 1.25, tipZ + 1.78]], .35, 10);
  skyVineLeaf(b, [tipX + .6, tipY + .61, tipZ - .36], -1.03, 3.2);
  skyVineLeaf(b, [tipX - .25, tipY + .17, tipZ + .25], 2.70, 2.8);
  for (let i = 0; i < (lowPower ? 6 : 9); i++) {
    const a = .8 + i * 2.36;
    const [x, y, z] = jackCenter(.16 + i * (lowPower ? .135 : .089));
    const dx = Math.cos(a), dz = Math.sin(a);
    const root: Point = [x + dx * 1.85, y + 1.04, z + dz * 1.85];
    b.curve("foliageDeep", [[x, y - .5, z], [x + dx * .82, y + .54, z + dz * .82], root], .19, 5);
    skyVineLeaf(b, root, a, 3.25 + i % 3 * .55);
  }

  // The belfry faces the road, with its supporting piers visible on both sides of the bell.
  const bx = -2.2, by = 22.8, bz = -8.2;
  sculptedCrag(b, bx + .3, bz + .55, 1.13, 1.82, [
    [2.4, 4.2, .28, "elbafCliff"], [7.4, 4.75, .48, "rock"], [11.6, 3.75, .42, "elbafCliff"],
    [16.4, 3.35, .39, "wood"], [19.9, 3.98, .28, "elbafCliff"],
    [by - .24, 4.55, .07, "foliageDeep"], [by - .14, 4.65, 0, "leaf"],
  ], b.distantLod ? 9 : lowPower ? 11 : 17);
  b.sphere("cloudShade", [bx + .3, by - 2.10, bz + .35], 5.5, [1.04, .36, 1.08], 11);
  b.sphere("cloud", [bx - 2.3, by - 1.52, bz - 2.3], 3.6, [1.12, .43, .95], 11);
  b.sphere("cloud", [bx + .8, by - 1.05, bz + 3.1], 3.0, [1.1, .41, 1.14], 11);
  for (let i = 0; i < 3; i++) {
    b.box(i % 2 ? "sandLight" : "oldGold", [bx, by + i * .38, bz], [6.4 - i * .65, .39, 9.2 - i * .55]);
  }
  for (const side of [-1, 1]) {
    const pierZ = bz + side * 3.42;
    b.box("sandstone", [bx, by + 5.26, pierZ], [1.22, 8.85, 1.32]);
    b.box("oldGold", [bx - .62, by + 5.38, pierZ], [.26, 7.25, .94]);
    for (const y of [by + 1.45, by + 2.47, by + 9.62]) b.box("gold", [bx, y, pierZ], [1.57, .33, 1.67]);
    b.box("sandLight", [bx, by + 9.99, pierZ], [1.86, .3, 1.84]);
    b.curve("gold", [[bx, by + 10.33, bz + side * 4.12], [bx, by + 11.42, bz + side * 3.42], [bx, by + 10.65, bz + side * 2.22]], .24, 8);
    if (!lowPower) {
      for (let relief = 0; relief < 4; relief++) {
        b.box("gold", [bx - .81, by + 3.15 + relief * 1.34, pierZ], [.19, .45, .45], [Math.PI / 4, 0, 0]);
      }
    }
  }
  b.box("oldGold", [bx, by + 10.28, bz], [1.6, .54, 8.5]);
  b.box("gold", [bx, by + 10.63, bz], [1.9, .22, 8.75]);
  b.cylinder("oldGold", [bx, by + 8.62, bz], .15, .15, 2.94, 8);
  b.cylinder("gold", [bx, by + 7.24, bz], .34, .48, .34, 8);
  const bellProfile = [[1.87, .1], [2.49, 0], [2.56, .26], [2.17, .63], [1.74, 1.48], [1.63, 3.14], [1.24, 3.92], [.46, 4.18], [0, 4.18]];
  b.add(new THREE.LatheGeometry(bellProfile.map(([r, y]) => new THREE.Vector2(r, y)), b.distantLod ? 10 : 24), "gold", [bx, by + 3.08, bz]);
  b.ring("oldGold", [bx, by + 3.28, bz], 2.48, .13);
  b.ring("sandLight", [bx, by + 3.55, bz], 2.26, .08);
  b.ring("oldGold", [bx, by + 5.24, bz], 1.69, .12);
  b.sphere("oldGold", [bx, by + 2.81, bz], .39, [1, 1.35, 1], 8);

  if (!lowPower) {
    for (const [x, y, z, width] of [[3.5, 17.4, 10.6, 3.7], [5.4, 18.1, 7.2, 2.7], [3.65, 26.3, -13.6, 3.4], [4.1, 26.95, -16.3, 2.2]]) {
      b.sphere("cloud", [x, y, z], 1, [1.35, .39, width], 9);
    }
  }
}

function cherryTree(b: Builder, x: number, y: number, z: number, size: number, lowPower: boolean) {
  b.curve("wood", [[x, y - 0.35, z], [x - size * .13, y + size * .52, z + size * .12], [x + size * .05, y + size * 1.36, z]], size * .13, b.distantLod ? 4 : 7);
  const crown: Array<[number, number, number, number]> = [[-.82, .98, -.28, .63], [.35, 1.24, -.58, .63], [-.10, 1.34, .43, .71], [.78, 1.08, .20, .58]];
  const seg = lowPower ? 6 : 8;
  for (const [i, [lx, ly, lz, mass]] of crown.entries()) {
    const branchX = x + lx * size, branchZ = z + lz * size;
    if (!b.distantLod) {
      b.curve("wood", [[x - size * .08, y + size * .58, z], [x + lx * size * .58, y + size * ly * .78, z + lz * size * .38], [branchX, y + size * ly, branchZ]], size * .07, 4);
    }
    b.sphere(i % 2 === 0 ? "blossom" : "blossomLight", [branchX, y + size * (ly + .08), branchZ], size * mass, [1.18, .62, .96], seg);
    if (!lowPower && i < 2) {
      b.sphere("blossomLight", [branchX - size * .19, y + size * (ly + .28), branchZ + size * .12], size * mass * .56, [1.12, .55, 1.08], 6);
    }
  }
  b.sphere("blossomLight", [x + size * .08, y + size * 1.56, z - size * .09], size * .60, [1.14, .57, 1.12], seg);
}

function machiyaHouse(
  b: Builder,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  facingX: 1 | -1,
  lowPower: boolean,
  roofMat: MaterialKey = "wanoIndigo",
  wallMat: MaterialKey = "cream",
  twoStory = false,
) {
  // Grounded stone plinth extending into terrain slopes so dense blocks never float.
  b.box("rock", [x, y - 0.12, z], [w + 0.36, 0.92, d + 0.36]);
  b.box("rockLight", [x, y + 0.36, z], [w + 0.24, 0.14, d + 0.24]);
  b.box("wood", [x, y + h * 0.34, z], [w, h * 0.56, d]);
  b.box(wallMat, [x, y + h * 0.78, z], [w * 0.95, h * 0.42, d * 0.95]);
  const fx = x + facingX * (w / 2 + 0.05);
  if (twoStory && !b.distantLod) {
    // Mid-level projecting eaves (hisashi) on larger Capital of Flowers townhouses.
    b.box(roofMat, [fx + facingX * 0.34, y + h * 0.57, z], [0.78, 0.14, d + 0.65], [0, 0, facingX * -0.24]);
  }
  b.roof("dark", [x, y + h - 0.14, z], w + 1.24, d + 1.24, 1.24);
  b.roof(roofMat, [x, y + h, z], w + 1.16, d + 1.16, 1.28);
  b.box("dark", [x, y + h + 1.28, z], [0.16, 0.14, d * 0.52]);
  if (!b.distantLod) {
    // Warm shoji windows + vermilion/indigo noren awning facing the street or bus.
    b.box("lamp", [fx, y + h * 0.40, z], [0.08, h * 0.34, d * 0.56]);
    b.box(roofMat === "corvoRoof" ? "wanoIndigo" : "wanoRed", [fx + facingX * 0.22, y + h * 0.62, z], [0.48, 0.11, d * 0.74], [0, 0, facingX * -0.22]);
    if (!lowPower) {
      for (const offset of [-0.24, 0, 0.24]) b.box("wood", [fx + facingX * 0.05, y + h * 0.40, z + offset * d], [0.10, h * 0.36, 0.10]);
      b.box("wood", [fx + facingX * 0.05, y + h * 0.40, z], [0.10, 0.11, d * 0.57]);
      b.box("lamp", [fx, y + h * 0.80, z], [0.08, h * 0.20, d * 0.40]);
      for (const lz of [-d * 0.30, d * 0.30]) {
        b.sphere("wanoRed", [fx + facingX * 0.30, y + h * 0.50, z + lz], 0.19, [0.85, 1.15, 0.85], 6);
      }
    }
  }
}

function wanoStall(
  b: Builder,
  x: number,
  y: number,
  z: number,
  facingX: 1 | -1,
  awningMat: MaterialKey,
  lowPower: boolean,
) {
  if (b.distantLod) return;
  b.box("rock", [x, y - 0.12, z], [2.4, 0.62, 3.0]);
  b.box("corvoTimber", [x + facingX * 0.42, y + 0.72, z], [0.78, 0.82, 2.45]);
  b.box("wood", [x + facingX * 0.42, y + 1.18, z], [0.92, 0.12, 2.62]);
  for (const px of [-0.88, 0.88]) {
    for (const pz of [-1.18, 1.18]) {
      b.box("wood", [x + px, y + 1.38, z + pz], [0.14, 2.32, 0.14]);
    }
  }
  b.roof(awningMat, [x, y + 2.42, z], 2.85, 3.45, 0.82);
  b.box(awningMat === "wanoRed" ? "wanoIndigo" : "wanoRed", [x + facingX * 0.96, y + 2.18, z], [0.10, 0.46, 2.35]);
  if (!lowPower) {
    b.sphere("lamp", [x + facingX * 1.04, y + 1.88, z - 0.95], 0.18, [0.85, 1.2, 0.85], 6);
    b.sphere("lamp", [x + facingX * 1.04, y + 1.88, z + 0.95], 0.18, [0.85, 1.2, 0.85], 6);
  }
}

function wanoTaperedTube(
  b: Builder,
  material: MaterialKey,
  points: Point[],
  radii: number[],
  segments: number,
  radialSegs: number,
) {
  const seg = b.distantLod ? Math.max(6, Math.round(segments * 0.45)) : segments;
  const rSeg = b.distantLod ? Math.max(5, Math.round(radialSegs * 0.55)) : radialSegs;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const centers: THREE.Vector3[] = [];
  const tangents: THREE.Vector3[] = [];
  const normals: THREE.Vector3[] = [];
  const binormals: THREE.Vector3[] = [];
  const rings: Point[][] = [];

  const sampleRadius = (t: number) => {
    const scaled = t * (radii.length - 1);
    const i = Math.min(radii.length - 2, Math.floor(scaled));
    return THREE.MathUtils.lerp(radii[i], radii[i + 1], scaled - i);
  };

  for (let s = 0; s <= seg; s++) {
    const t = s / seg;
    centers.push(curve.getPoint(t));
    tangents.push(curve.getTangent(t).normalize());
  }

  const initRef = Math.abs(tangents[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const n0 = new THREE.Vector3().crossVectors(initRef, tangents[0]).normalize();
  normals.push(n0);
  binormals.push(new THREE.Vector3().crossVectors(tangents[0], n0).normalize());

  for (let s = 1; s <= seg; s++) {
    const prevT = tangents[s - 1];
    const currT = tangents[s];
    const axis = new THREE.Vector3().crossVectors(prevT, currT);
    const nextN = normals[s - 1].clone();
    if (axis.lengthSq() > 1e-8) {
      axis.normalize();
      const angle = Math.acos(THREE.MathUtils.clamp(prevT.dot(currT), -1, 1));
      nextN.applyAxisAngle(axis, angle).normalize();
    }
    normals.push(nextN);
    binormals.push(new THREE.Vector3().crossVectors(currT, nextN).normalize());
  }

  for (let s = 0; s <= seg; s++) {
    const r = sampleRadius(s / seg);
    const c = centers[s];
    const n = normals[s];
    const bn = binormals[s];
    const ring: Point[] = [];
    for (let k = 0; k < rSeg; k++) {
      const a = (k / rSeg) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const gnarled = 1 + Math.sin(a * 3 + s * 0.7) * 0.08;
      ring.push([
        c.x + (n.x * ca + bn.x * sa) * r * gnarled,
        c.y + (n.y * ca + bn.y * sa) * r * gnarled,
        c.z + (n.z * ca + bn.z * sa) * r * gnarled,
      ]);
    }
    rings.push(ring);
  }

  const vertices: number[] = [];
  for (let s = 0; s < seg; s++) {
    for (let k = 0; k < rSeg; k++) {
      const next = (k + 1) % rSeg;
      const aP = rings[s][k], bP = rings[s][next], cP = rings[s + 1][next], dP = rings[s + 1][k];
      vertices.push(...aP, ...bP, ...cP, ...aP, ...cP, ...dP);
    }
  }
  // Close root and tip caps.
  const c0: Point = [centers[0].x, centers[0].y, centers[0].z];
  const cEnd: Point = [centers[seg].x, centers[seg].y, centers[seg].z];
  for (let k = 0; k < rSeg; k++) {
    const next = (k + 1) % rSeg;
    vertices.push(...c0, ...rings[0][next], ...rings[0][k]);
    vertices.push(...cEnd, ...rings[seg][k], ...rings[seg][next]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  b.add(geometry, material, [0, 0, 0]);
}

function wanoCliffPine(
  b: Builder,
  x: number,
  y: number,
  z: number,
  scale: number,
  dirX: number,
  dirZ: number,
  lowPower: boolean,
) {
  const len = Math.hypot(dirX, dirZ) || 1;
  const dx = dirX / len, dz = dirZ / len;
  const px = -dz, pz = dx;
  b.curve("corvoBark", [
    [x, y - 0.35 * scale, z],
    [x + dx * 0.75 * scale, y + 0.65 * scale, z + dz * 0.75 * scale],
    [x + dx * 1.65 * scale, y + 1.05 * scale, z + dz * 1.65 * scale],
  ], 0.16 * scale, b.distantLod ? 4 : 6);
  const seg = lowPower ? 6 : 8;
  const pads: Array<[number, number, number, number, MaterialKey]> = [
    [dx * 1.75 + px * 0.25, 1.25, dz * 1.75 + pz * 0.25, 1.15, "foliageDeep"],
    [dx * 0.95 - px * 0.55, 1.48, dz * 0.95 - pz * 0.55, 0.92, "corvoMoss"],
    [dx * 2.25 - px * 0.18, 0.92, dz * 2.25 - pz * 0.18, 0.78, "leaf"],
  ];
  for (const [i, [ox, oy, oz, r, mat]] of pads.entries()) {
    if (lowPower && i === 2) continue;
    b.sphere(mat, [x + ox * scale, y + oy * scale, z + oz * scale], r * scale, [1.35, 0.34, 1.08], seg);
  }
}

/** Convex bulging multi-ribbed waterfall torrent with physically grounded lip and base foam. */
function wanoCascade(
  b: Builder,
  topX: number,
  topY: number,
  topZ: number,
  dirX: number,
  dirZ: number,
  drop: number,
  forwardReach: number,
  topW: number,
  botW: number,
  lowPower: boolean,
  includeBaseFoam = true,
  deepTint = false,
) {
  const len = Math.hypot(dirX, dirZ) || 1;
  const dx = dirX / len, dz = dirZ / len;
  const rx = -dz, rz = dx; // right vector when looking outward along (dx, dz)
  const rows = b.distantLod ? 4 : lowPower ? 5 : 7;
  const cols = b.distantLod ? 4 : lowPower ? 5 : 7;
  const bulge = Math.min(topW, botW) * 0.24;

  const sample = (row: number, col: number, proud = 0): Point => {
    const t = row / rows;
    const u = col / cols - 0.5;
    const width = THREE.MathUtils.lerp(topW, botW, Math.pow(t, 0.85));
    // Parabolic lip curve forward, then plunging steeply into the pool.
    const reach = forwardReach * Math.pow(t, 0.62) + Math.cos(u * Math.PI) * bulge * (0.45 + 0.55 * Math.sin(t * Math.PI)) + proud;
    const y = topY - drop * (0.14 * t + 0.86 * t * t) + (1 - Math.abs(u) * 2) * 0.18 * (1 - t);
    const wave = Math.sin(t * 9 + col * 1.4) * 0.06;
    return [
      topX + dx * (reach + wave) + rx * u * width,
      y,
      topZ + dz * (reach + wave) + rz * u * width,
    ];
  };

  const waterVerts: number[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tl = sample(r, c), tr = sample(r, c + 1);
      const bl = sample(r + 1, c), br = sample(r + 1, c + 1);
      waterVerts.push(...tl, ...tr, ...br, ...tl, ...br, ...bl);
    }
  }
  const waterGeo = new THREE.BufferGeometry();
  waterGeo.setAttribute("position", new THREE.Float32BufferAttribute(waterVerts, 3));
  waterGeo.computeVertexNormals();
  b.add(waterGeo, deepTint ? "wanoFuji" : "water", [0, 0, 0]);

  // Crisp vertical white velocity streaks & crest foam riding proud of the convex torrent.
  const streakCount = b.distantLod ? 1 : lowPower ? 2 : 3;
  const foamVerts: number[] = [];
  for (let s = 0; s < streakCount; s++) {
    const cCenter = (s + 0.5) / streakCount * cols;
    const halfSpan = b.distantLod ? 0.35 : 0.28;
    const cL = Math.max(0.1, cCenter - halfSpan);
    const cR = Math.min(cols - 0.1, cCenter + halfSpan);
    for (let r = 0; r < rows; r++) {
      const tl = sample(r, cL, 0.12), tr = sample(r, cR, 0.12);
      const bl = sample(r + 1, cL, 0.12), br = sample(r + 1, cR, 0.12);
      foamVerts.push(...tl, ...tr, ...br, ...tl, ...br, ...bl);
    }
  }
  const foamGeo = new THREE.BufferGeometry();
  foamGeo.setAttribute("position", new THREE.Float32BufferAttribute(foamVerts, 3));
  foamGeo.computeVertexNormals();
  b.add(foamGeo, "foam", [0, 0, 0]);

  if (includeBaseFoam) {
    const footX = topX + dx * (forwardReach + bulge * 0.5);
    const footZ = topZ + dz * (forwardReach + bulge * 0.5);
    const footY = topY - drop;
    const puffs = b.distantLod ? 1 : lowPower ? 2 : 3;
    for (let p = 0; p < puffs; p++) {
      const u = puffs === 1 ? 0 : (p / (puffs - 1) - 0.5) * botW * 0.72;
      b.sphere(p % 2 === 0 ? "cloud" : "foam", [footX + rx * u, footY + 0.35 + (p % 2) * 0.25, footZ + rz * u], botW * 0.28, [1.25, 0.62, 1.05], lowPower ? 6 : 8);
    }
  }
}

function wanoMtFuji(b: Builder, fx: number, fz: number, lowPower: boolean) {
  // Reference 1: Extremely tall slender concave-flared blue-gray Fuji with uneven snowy tip.
  const sides = b.distantLod ? 10 : lowPower ? 16 : 24;
  sculptedCrag(b, fx, fz, 0.94, 0.75, [
    [-0.65, 15.6, 0.25, "dark"],
    [3.8, 10.8, 0.55, "dark"],
    [9.6, 6.9, 0.75, "wanoFuji"],
    [17.5, 4.55, 0.88, "wanoFuji"],
    [26.5, 3.15, 0.92, "wanoFuji"],
    [34.2, 2.38, 1.45, "rockLight"],
    [36.4, 2.18, 2.35, "snow"],
    [41.5, 1.62, 1.05, "snow"],
    [45.6, 1.18, 0.55, "snow"],
    [46.3, 0.55, 0.28, "snow"],
  ], sides);
  // Wide flanking volcanic aprons blending Fuji's foot naturally into the hinterland.
  sculptedCrag(b, fx + 5.8, fz + 8.5, 0.9, 1.6, [
    [-0.7, 9.4, 0.2, "dark"], [4.5, 6.8, 0.6, "pine"], [9.2, 3.8, 0.5, "rock"], [11.6, 1.2, 0.25, "rockLight"],
  ], lowPower ? 8 : 12);
  sculptedCrag(b, fx + 4.8, fz - 10.5, 0.92, 2.4, [
    [-0.7, 8.8, 0.2, "dark"], [4.2, 6.1, 0.55, "pine"], [8.4, 3.3, 0.45, "rock"], [10.4, 1.1, 0.22, "rockLight"],
  ], lowPower ? 8 : 12);

  // Chain of 6 soft green rounded One Piece foothills directly in front of Mt. Fuji's flared foot.
  const hills: Array<[number, number, number, number, number]> = [
    [-2.5, -31.5, 8.2, 6.2, 0.4],
    [-8.5, -37.5, 6.8, 5.4, 1.3],
    [1.6, -36.0, 9.6, 6.8, 2.1],
    [-4.8, -45.5, 8.8, 6.4, 3.0],
    [-11.2, -48.5, 6.2, 5.2, 4.1],
    [5.2, -55.8, 7.6, 5.8, 5.0],
  ];
  const hillSides = b.distantLod ? 8 : lowPower ? 10 : 14;
  for (const [i, [hx, hz, hh, hr, phase]] of hills.entries()) {
    sculptedCrag(b, hx, hz, 0.92, phase, [
      [-0.5, hr, 0.12, "foliageDeep"],
      [hh * 0.34, hr * 0.86, 0.16, "leaf"],
      [hh * 0.68, hr * 0.60, 0.18, "leaf"],
      [hh * 0.90, hr * 0.32, 0.12, i % 2 === 0 ? "elbafGrass" : "leaf"],
      [hh, hr * 0.10, 0.05, "elbafGrass"],
    ], hillSides);
    // Mottled darker forest canopy clusters across the rounded foothills (Ref 1 dotted hills).
    if (!b.distantLod) {
      const blobs = lowPower ? 2 : 4;
      for (let k = 0; k < blobs; k++) {
        const a = phase + k * 1.55;
        const dist = hr * (0.28 + (k % 2) * 0.24);
        const by = hh * (0.58 + (k % 2) * 0.24);
        b.sphere(k % 2 === 0 ? "foliageDeep" : "pine", [hx + Math.cos(a) * dist, by, hz + Math.sin(a) * dist * 0.9], hr * 0.24, [1.2, 0.52, 1.05], 6);
      }
    }
  }
  // Forest belt nestled between the rounded foothills and the coastal shelves.
  if (!b.distantLod) {
    const grove: Array<[number, number, number]> = [
      [-13.5, -33.5, 2.2], [-14.2, -42.5, 2.1], [-9.2, -54.5, 2.4], [-2.5, -53.8, 2.6],
      [-15.0, -54.0, 2.0], [1.5, -59.0, 2.3],
    ];
    for (const [i, [gx, gz, gs]] of grove.entries()) {
      if (lowPower && i % 2 === 1) continue;
      const gy = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + gx, gz);
      b.sphere(i % 2 === 0 ? "foliageDeep" : "leaf", [gx, gy + gs * 0.55, gz], gs, [1.35, 0.62, 1.15], 7);
    }
  }

  // Layered rocky coastal headlands + crescent pale sand cove along the north shoreline (z = -57..-70).
  const coveHeadlands: Array<[number, number, number, number, number]> = [
    [-16.2, -61.5, 4.4, 4.6, 0.6],
    [-13.0, -65.5, 3.2, 3.6, 1.9],
    [1.8, -63.0, 5.2, 5.2, 2.8],
    [6.5, -66.0, 4.1, 4.4, 3.9],
  ];
  for (const [hx, hz, hh, hr, phase] of coveHeadlands) {
    sculptedCrag(b, hx, hz, 0.85, phase, [
      [-0.85, hr * 1.12, 0.18, "corvoCliffShade"],
      [hh * 0.45, hr * 0.94, 0.26, "elbafCliff"],
      [hh * 0.72, hr * 0.82, 0.18, "leaf"],
      [hh, hr * 0.42, 0.10, "elbafGrass"],
    ], lowPower ? 8 : 12);
  }
  // Pale sand crescent beach sloping gently into turquoise cove shallows.
  const sandY = sampleMaxTerrainHeight(3, SET_PIECE_OFFSET_X - 14.5, SET_PIECE_OFFSET_X - 0.5, -67.5, -56.5, 2) + 0.06;
  b.cylinder("sandLight", [-7.6, sandY - 0.24, -62.2], 6.8, 7.8, 0.62, lowPower ? 10 : 18);
  b.cylinder("sandLight", [-5.4, sandY - 0.30, -65.6], 5.8, 6.8, 0.52, lowPower ? 10 : 16);
  // Turquoise cove bay water & white surf foam meeting the northern sea edge.
  b.cylinder("turquoise", [-6.4, -0.02, -70.4], 7.4, 8.0, 0.36, lowPower ? 10 : 16);
  b.cylinder("water", [-7.0, -0.26, -73.6], 6.8, 7.4, 0.24, lowPower ? 8 : 14);
  if (!b.distantLod) {
    b.curve("foam", [[-13.0, 0.14, -67.2], [-9.2, 0.16, -66.6], [-4.5, 0.16, -67.0], [-0.5, 0.14, -68.6]], 0.28, 10);
    // Tiny rocky sea stacks in the turquoise cove.
    for (const [sx, sz, sr] of [[-11.4, -70.2, 0.85], [-9.6, -71.5, 0.65], [-2.2, -70.8, 0.95]]) {
      b.add(new THREE.IcosahedronGeometry(sr, 0), "corvoCliffShade", [sx, 0.14, sz], [0.2, sx, 0.1], [1.0, 1.3, 0.9]);
      b.sphere("leaf", [sx, 0.14 + sr * 0.95, sz], sr * 0.58, [1.1, 0.48, 1.0], 6);
    }
  }

  // Stylized drifting Japanese clouds framing Mt. Fuji without obscuring its slender snowy peak.
  const clouds: Array<[number, number, number, number, number]> = [
    [fx - 4.5, 22.5, fz + 11.5, 2.2, 5.8],
    [fx - 2.2, 23.2, fz + 8.6, 1.8, 4.2],
    [fx + 3.2, 26.8, fz - 12.2, 2.1, 5.4],
    [fx + 0.8, 18.6, fz - 15.8, 1.9, 4.6],
    [fx - 9.5, 16.5, fz + 15.2, 1.6, 4.1],
  ];
  for (const [i, [cx, cy, cz, rx, rz]] of clouds.entries()) {
    if (lowPower && i >= 3) continue;
    b.sphere("cloud", [cx, cy, cz], 1, [rx, 0.46, rz], lowPower ? 6 : 8);
    if (!lowPower) {
      b.sphere("cloudShade", [cx - 0.15, cy - 0.28, cz], 1, [rx * 0.88, 0.26, rz * 0.86], 6);
    }
  }
}

function wanoSeaWaterfall(b: Builder, lowPower: boolean) {
  // Reference 2: Broad staggered seaward Wano waterfall between irregular warm tan/light-ochre rock walls.
  // Positioned in the south-west coastal band (authored ax = +3..+18, z = +24..+54 -> worldX = -36..-51).
  const gx = 8.2, gz = 33.8;
  const cliffSides = b.distantLod ? 7 : lowPower ? 10 : 14;

  // 1. Elevated headwater cliff plateau + upper highland river basin (physically coherent waterfall head).
  sculptedCrag(b, gx + 5.8, gz, 1.15, 0.5, [
    [-1.2, 9.6, 0.35, "corvoCliffShade"],
    [6.5, 8.8, 0.55, "wanoOchre"],
    [13.4, 7.6, 0.65, "corvoCliff"],
    [17.6, 6.4, 0.38, "peach"],
    [18.1, 5.8, 0.15, "wanoOchre"],
  ], cliffSides);
  // Highland river pool sitting inside the upper rock notch feeding the cascades.
  b.cylinder("turquoise", [gx + 3.8, 18.16, gz], 4.2, 4.4, 0.36, lowPower ? 8 : 14);
  b.cylinder("water", [gx + 2.4, 18.25, gz], 3.3, 3.6, 0.24, lowPower ? 8 : 12);

  // 2. Towering irregular warm tan / light-ochre framing cliff walls (north & south gorge sides).
  const wallCrags: Array<[number, number, number, number, number, number]> = [
    // North gorge wall (right of waterfall from camera)
    [gx + 3.2, gz - 7.8, 21.8, 5.6, 0.95, 1.1],
    [gx - 0.8, gz - 6.6, 16.4, 4.8, 0.92, 2.3],
    [gx - 4.4, gz - 6.8, 9.6, 4.1, 0.88, 3.5],
    // South gorge wall (left of waterfall from camera, curving toward the sea headland)
    [gx + 3.4, gz + 7.6, 20.6, 5.5, 0.96, 4.2],
    [gx - 0.4, gz + 7.0, 15.2, 4.7, 0.92, 5.4],
    [gx - 3.6, gz + 8.4, 8.8, 4.2, 0.90, 0.9],
    // Rear seaward cliff shoulder plunging straight into western ocean
    [gx + 8.4, gz - 4.8, 15.2, 5.4, 1.0, 2.8],
    [gx + 8.6, gz + 5.2, 14.5, 5.6, 1.0, 4.9],
  ];
  for (const [i, [wx, wz, wh, wr, depth, phase]] of wallCrags.entries()) {
    sculptedCrag(b, wx, wz, depth, phase, [
      [-1.25, wr * 1.12, 0.35, "corvoCliffShade"],
      [wh * 0.30, wr * 0.96, 0.65, "sandstone"],
      [wh * 0.62, wr * 0.78, 0.72, i % 2 === 0 ? "wanoOchre" : "corvoCliff"],
      [wh * 0.88, wr * 0.56, 0.52, "peach"],
      [wh, wr * 0.28, 0.22, i % 3 === 0 ? "corvoMoss" : "wanoOchre"],
    ], cliffSides);
  }

  // Faceted ochre rock buttresses & mossy cliff ledges for sharp manga-style cliff relief.
  if (!b.distantLod) {
    const ledges: Array<[number, number, number, Point, MaterialKey]> = [
      [gx - 1.2, 11.2, gz - 5.2, [2.2, 2.6, 2.0], "peach"],
      [gx - 3.6, 5.6, gz - 5.4, [2.4, 2.8, 2.2], "wanoOchre"],
      [gx - 1.0, 10.6, gz + 5.4, [2.3, 2.5, 2.1], "corvoCliff"],
      [gx - 3.4, 5.2, gz + 6.4, [2.5, 2.6, 2.3], "wanoOchre"],
      [gx + 1.8, 15.8, gz - 5.4, [2.1, 2.2, 1.9], "peach"],
      [gx + 1.6, 15.2, gz + 5.6, [2.0, 2.1, 1.9], "corvoCliff"],
    ];
    for (const [i, [lx, ly, lz, sc, mat]] of ledges.entries()) {
      b.add(new THREE.IcosahedronGeometry(1.15, 0), mat, [lx, ly, lz], [0.2 * i, i * 0.9, -0.15], sc);
      b.sphere(i % 2 === 0 ? "corvoMoss" : "leaf", [lx - 0.15, ly + sc[1] * 0.85, lz], 1.15, [1.25, 0.36, 1.1], 6);
    }
  }

  // 3. Three rugged mid-fall rocky islands splitting the waterfall into staggered torrents & pools.
  const islands: Array<[number, number, number, number, number, number]> = [
    [gx + 0.6, gz - 0.2, 16.4, 11.0, 2.15, 1.4], // Upper-center island
    [gx - 1.8, gz - 2.3, 11.6, 5.0, 2.05, 2.7],  // Mid-north island
    [gx - 2.4, gz + 2.4, 8.6, 1.8, 2.25, 3.8],   // Lower-south island
  ];
  for (const [ix, iz, topY, botY, r, phase] of islands) {
    sculptedCrag(b, ix, iz, 0.95, phase, [
      [botY - 1.4, r * 1.15, 0.25, "corvoCliffShade"],
      [THREE.MathUtils.lerp(botY, topY, 0.45), r * 0.95, 0.45, "wanoOchre"],
      [topY - 0.6, r * 0.78, 0.32, "peach"],
      [topY, r * 0.55, 0.14, "corvoMoss"],
    ], lowPower ? 7 : 10);
  }

  // Stepped rock shelves & pools catching the upper & mid torrents.
  sculptedCrag(b, gx + 0.65, gz, 1.10, 4.25, [
    [10.26, 4.15, .16, "corvoCliffShade"],
    [10.78, 4.53, .13, "wanoOchre"],
    [11.11, 4.55, .02, "corvoCliff"],
  ], cliffSides);
  sculptedCrag(b, gx - 1.35, gz + 0.2, 1.10, 2.2, [
    [4.94, 4.75, .16, "corvoCliffShade"],
    [5.59, 5.12, .12, "wanoOchre"],
    [6.02, 5.17, .02, "corvoCliff"],
  ], cliffSides);
  b.cylinder("turquoise", [gx - 0.2, 11.3, gz], 4.6, 4.9, 0.45, lowPower ? 8 : 12);
  b.cylinder("water", [gx - 2.2, 6.2, gz + 0.2], 5.2, 5.5, 0.42, lowPower ? 8 : 12);

  // 4. Seven broad staggered convex torrents facing east-southeast toward the camera & sea bay.
  // Upper tier (headwater lip to the first rock shelf).
  wanoCascade(b, gx + 1.4, 18.32, gz - 2.2, -0.94, 0.32, 7.12, 2.3, 3.25, 3.6, lowPower, true, true);
  wanoCascade(b, gx + 1.4, 18.29, gz + 2.1, -0.92, 0.38, 7.09, 2.4, 3.32, 3.8, lowPower, true, false);
  // Mid tier (stepped pools y = 11.4 -> lower ledges y = 6.0)
  wanoCascade(b, gx - 0.9, 11.4, gz - 4.2, -0.93, 0.36, 5.4, 2.4, 2.4, 3.1, lowPower, true, false);
  wanoCascade(b, gx - 0.6, 11.5, gz + 0.3, -0.90, 0.43, 5.5, 2.6, 2.8, 3.5, lowPower, true, true);
  // Lower tier (broad dramatic bulging torrents plunging into the foaming sea plunge bay at y = 0.22)
  wanoCascade(b, gx - 3.0, 6.4, gz - 3.6, -0.92, 0.39, 6.2, 2.8, 3.1, 4.1, lowPower, true, true);
  wanoCascade(b, gx - 2.9, 6.6, gz + 0.1, -0.88, 0.47, 6.4, 3.1, 3.5, 4.6, lowPower, true, false);
  wanoCascade(b, gx - 2.6, 7.6, gz + 4.4, -0.84, 0.54, 7.4, 3.2, 3.0, 4.2, lowPower, true, true);

  // 5. Asymmetrical cliff pines clinging to the ochre walls and central rocky islands.
  wanoCliffPine(b, gx - 1.4, 13.8, gz - 5.2, 1.25, -0.85, 0.52, lowPower);
  wanoCliffPine(b, gx - 1.2, 12.8, gz + 5.6, 1.35, -0.80, -0.60, lowPower);
  wanoCliffPine(b, gx + 0.4, 16.4, gz - 0.2, 0.95, -0.90, 0.35, lowPower);
  if (!lowPower) {
    wanoCliffPine(b, gx - 2.0, 11.6, gz - 2.3, 0.85, -0.85, 0.45, false);
    wanoCliffPine(b, gx - 2.6, 8.6, gz + 2.4, 0.82, -0.80, 0.55, false);
    wanoCliffPine(b, gx - 4.2, 8.8, gz + 7.8, 1.15, -0.75, -0.45, false);
  }

  // 6. Voluminous billowing foam clouds at base + plunge bay connecting directly into the western/southern ocean.
  const plungeY = sampleMaxTerrainHeight(3, SET_PIECE_OFFSET_X + gx - 14.0, SET_PIECE_OFFSET_X + gx - 1.0, gz - 4.5, gz + 8.5, 2) + 0.08;
  b.cylinder("rock", [gx - 7.2, plungeY / 2 - 0.25, gz + 2.2], 7.5, 8.3, plungeY + 0.55, lowPower ? 10 : 16);
  b.cylinder("water", [gx - 7.2, plungeY + 0.04, gz + 2.2], 7.1, 7.3, 0.14, lowPower ? 10 : 16);
  b.cylinder("turquoise", [gx - 6.8, plungeY + 0.08, gz + 1.8], 5.4, 5.6, 0.10, lowPower ? 8 : 14);

  // Stepped sea outlet bay flowing southwest from the plunge pool directly into the open ocean (SEA_LEVEL = -0.38).
  const outletY = sampleMaxTerrainHeight(3, SET_PIECE_OFFSET_X + gx - 7.5, SET_PIECE_OFFSET_X + gx + 3.5, gz + 6.5, gz + 15.0, 2) + 0.05;
  b.cylinder("rock", [gx - 2.2, outletY / 2 - 0.25, gz + 10.2], 6.7, 7.4, outletY + 0.5, lowPower ? 10 : 14);
  b.cylinder("water", [gx - 2.2, outletY + 0.03, gz + 10.2], 6.4, 6.6, 0.14, lowPower ? 10 : 14);
  b.cylinder("turquoise", [gx + 4.0, 0.02, gz + 14.8], 7.2, 7.8, 0.42, lowPower ? 10 : 14);
  b.cylinder("water", [gx + 9.8, -0.26, gz + 17.8], 7.0, 7.6, 0.28, lowPower ? 8 : 12);
  // Billowing white foam clouds churning along the entire waterfall foot.
  const foamClouds: Array<[number, number, number, number]> = [
    [gx - 5.6, plungeY + 0.75, gz - 4.6, 1.65],
    [gx - 6.2, plungeY + 1.05, gz - 1.6, 2.05],
    [gx - 6.1, plungeY + 1.15, gz + 1.6, 2.15],
    [gx - 5.4, plungeY + 0.95, gz + 4.8, 1.85],
    [gx - 4.2, plungeY + 0.65, gz + 7.2, 1.45],
  ];
  for (const [i, [fx, fy, fz, fr]] of foamClouds.entries()) {
    if (b.distantLod && i % 2 === 1) continue;
    b.sphere(i % 2 === 0 ? "cloud" : "foam", [fx, fy, fz], fr, [1.15, 0.72, 1.25], lowPower ? 6 : 8);
  }
  if (!b.distantLod) {
    // Surf foam & rocky sea boulders lining the sea channel into the ocean.
    b.curve("foam", [
      [gx - 8.2, plungeY + 0.14, gz + 7.2],
      [gx - 4.0, outletY + 0.14, gz + 11.4],
      [gx + 2.8, 0.24, gz + 15.6],
      [gx + 9.2, -0.14, gz + 18.8],
    ], 0.34, 10);
    for (const [bx, bz, br] of [[gx - 11.8, gz + 5.8, 1.45], [gx - 6.6, gz + 13.4, 1.65], [gx + 0.8, gz + 18.5, 1.55]]) {
      b.add(new THREE.IcosahedronGeometry(br, 0), "corvoCliffShade", [bx, 0.28, bz], [0.2, bx, 0.1], [1.2, 0.85, 1.05]);
    }
  }

  // 7. Optional subtle distant leaping koi climbing the lower torrents (high detail only).
  if (!lowPower && !b.distantLod) {
    const koiSpecs: Array<[number, number, number, MaterialKey, number]> = [
      [gx - 4.8, 3.6, gz - 2.6, "gold", 0.25],
      [gx - 4.9, 4.2, gz + 0.7, "foliageDeep", -0.18],
      [gx - 4.4, 3.4, gz + 4.8, "coral", 0.32],
    ];
    for (const [kx, ky, kz, mat, yaw] of koiSpecs) {
      b.sphere(mat, [kx, ky, kz], 0.34, [0.58, 1.85, 0.72], 6);
      b.cylinder("gold", [kx - 0.18, ky - 0.68, kz], 0.04, 0.34, 0.45, 5, [0.25, yaw, 0.35]);
    }
  }
}

function wanoCastleAndPine(b: Builder, cx: number, cz: number, lowPower: boolean) {
  // Reference 3: Tall rounded brown/green rocky pedestal with narrow front waterfalls,
  // multi-tiered cream castle with indigo roofs & red base railing, framed by a colossal S-curved green pine arch.
  const moatY = sampleMaxTerrainHeight(3, SET_PIECE_OFFSET_X + cx - 10.5, SET_PIECE_OFFSET_X + cx + 10.5, cz - 10.5, cz + 10.5) + 0.08;
  b.cylinder("rockLight", [cx, moatY / 2 - 0.12, cz], 9.8, 10.3, moatY + 0.32, lowPower ? 14 : 22);
  b.cylinder("water", [cx, moatY + 0.04, cz], 9.4, 9.5, 0.12, lowPower ? 14 : 22);
  b.ring("rock", [cx, moatY + 0.08, cz], 9.45, 0.22);

  // 1. Tall rounded brown/green rocky mountain pedestal (y = 0 -> 14.2).
  sculptedCrag(b, cx, cz, 0.96, 0.85, [
    [-0.3, 8.2, 0.18, "corvoBark"],
    [3.2, 7.5, 0.34, "elbafCliff"],
    [7.4, 6.7, 0.42, "corvoCliffShade"],
    [11.2, 5.9, 0.36, "elbafCliff"],
    [13.3, 5.4, 0.22, "corvoMoss"],
    [14.2, 5.1, 0.10, "leaf"],
  ], b.distantLod ? 10 : lowPower ? 14 : 22);
  // Organic vertical rocky buttress ribs wrapping the pedestal (matches Ref 3 rounded brown-mossy crag).
  if (!b.distantLod) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      const rx = cx + Math.cos(a) * 5.6, rz = cz + Math.sin(a) * 5.4;
      b.cylinder(i % 2 === 0 ? "corvoCliffShade" : "elbafCliff", [rx, 6.8, rz], 1.45, 2.25, 13.4, 7);
      b.sphere(i % 2 === 0 ? "corvoMoss" : "leaf", [rx, 13.5, rz], 1.55, [1.05, 0.58, 1.05], 6);
    }
  }

  // Narrow crisp castle waterfalls plunging down the front of the pedestal into the moat behind the gate.
  const castleFalls: Array<[number, number, number]> = [
    [-2.4, 13.5, 1.15],
    [0.0, 13.7, 1.45],
    [2.5, 13.4, 1.15],
  ];
  for (const [i, [oz, topY, w]] of castleFalls.entries()) {
    if (b.distantLod && i !== 1) continue;
    wanoCascade(b, cx - 5.1, topY, cz + oz, -1, oz * 0.08, topY - (moatY + 0.12), 1.85, w * 0.82, w * 1.15, lowPower, true, false);
  }

  // 2. Multi-tiered Cream Shogun's Castle with Red Base Railing & Deep Indigo Curved Roofs (y = 14.1 -> 28.4).
  // Stone base cap + iconic RED cantilevered balcony deck and railing wrapping the entire base.
  b.box("rock", [cx, 14.05, cz], [9.2, 0.9, 8.6]);
  b.box("wanoRed", [cx, 14.62, cz], [10.0, 0.38, 9.4]);
  b.box("wanoRed", [cx, 15.32, cz], [10.1, 0.16, 9.5]);
  // Perimeter red balustrade posts around the veranda.
  if (!b.distantLod) {
    for (let p = -4; p <= 4; p += lowPower ? 2 : 1) {
      b.box("wanoRed", [cx - 4.92, 14.98, cz + p * 1.12], [0.16, 0.72, 0.16]);
      b.box("wanoRed", [cx + 4.92, 14.98, cz + p * 1.12], [0.16, 0.72, 0.16]);
      b.box("wanoRed", [cx + p * 1.18, 14.98, cz - 4.62], [0.16, 0.72, 0.16]);
      b.box("wanoRed", [cx + p * 1.18, 14.98, cz + 4.62], [0.16, 0.72, 0.16]);
    }
  }

  // 4 stepped cream-plaster stories with indigo swept roofs & front gables.
  for (let tier = 0; tier < 4; tier++) {
    const y = 14.82 + tier * 2.75;
    const width = 8.4 - tier * 1.48;
    const depth = 7.8 - tier * 1.32;
    const faceX = cx - width / 2;
    b.box(tier % 2 === 0 ? "cream" : "castle", [cx, y + 1.12, cz], [width, 2.25, depth]);
    b.box("wanoRed", [cx, y + 0.24, cz], [width + 0.34, 0.22, depth + 0.34]);
    b.box("wood", [faceX - 0.10, y + 0.58, cz], [0.24, 0.14, depth + 0.36]);
    // Shoji windows & corner pillars on the front facade.
    if (!b.distantLod) {
      for (const side of [-1, 1]) {
        b.box("wanoRed", [faceX - 0.10, y + 1.14, cz + side * depth * 0.44], [0.22, 2.28, 0.22]);
        const wz = cz + side * depth * 0.21;
        b.box("wood", [faceX - 0.08, y + 1.32, wz], [0.16, 1.15, depth * 0.26]);
        b.box("lamp", [faceX - 0.16, y + 1.32, wz], [0.10, 0.88, depth * 0.21]);
        if (!lowPower) {
          b.box("wood", [faceX - 0.21, y + 1.32, wz], [0.08, 0.10, depth * 0.21]);
          b.box("lamp", [cx, y + 1.32, cz + side * (depth / 2 + 0.04)], [width * 0.36, 0.80, 0.10]);
        }
      }
    }
    // Sweeping deep indigo roofs with dark soffit & bright eave trim.
    b.roof("dark", [cx, y + 2.10, cz], width + 4.15, depth + 3.65, 1.65);
    b.roof("wanoIndigo", [cx, y + 2.28, cz], width + 4.05, depth + 3.55, 1.68);
    b.box(tier === 3 ? "gold" : "castle", [cx, y + 3.97, cz], [0.24, 0.18, (depth + 3.55) * 0.52]);
    // Decorative front gable pediment (chidori-hafu) on tiers 0–2.
    if (tier < 3 && !b.distantLod) {
      b.roof("wanoIndigo", [faceX - 0.85, y + 2.52, cz], 2.2 - tier * 0.25, 2.9 - tier * 0.38, 1.25 - tier * 0.12);
      b.box("cream", [faceX - 0.62, y + 2.32, cz], [0.42, 0.72, 1.85 - tier * 0.28]);
    }
    if (!lowPower && !b.distantLod) {
      for (const side of [-1, 1]) {
        b.box("gold", [faceX - 1.75, y + 2.55, cz + side * (depth / 2 + 1.55)], [0.46, 0.15, 0.40], [side * 0.18, 0, -0.15]);
      }
    }
  }
  // Golden Shachihoko finials at top keep ridge.
  for (const side of [-1, 1]) {
    b.curve("gold", [[cx, 26.8, cz + side * 1.25], [cx, 28.0, cz + side * 1.85], [cx, 28.6, cz + side * 1.15]], 0.22, 8);
  }
  if (!lowPower && !b.distantLod) {
    for (const side of [-1, 1]) {
      b.cylinder("wanoRed", [cx - 4.75, 16.4, cz + side * 4.3], 0.07, 0.09, 3.0, 6);
      b.box("gold", [cx - 4.75, 17.25, cz + side * 4.65], [0.10, 1.25, 0.72]);
    }
  }

  // 3. Colossal S-Curved Asymmetrical Living GREEN Pine Arch wrapping HIGH over the castle (Ref 3!).
  // Emerges from screen-right (-Z) of the pedestal, sweeps wide right, arches high over the keep, and dips to screen-left (+Z).
  const pinePath: Point[] = [
    [cx + 1.8, 5.2, cz - 4.4],
    [cx + 2.2, 11.8, cz - 7.8],
    [cx + 1.6, 18.8, cz - 10.6],
    [cx + 1.0, 26.4, cz - 8.6],
    [cx + 0.6, 31.4, cz - 3.0],
    [cx + 0.2, 31.8, cz + 2.8],
    [cx - 0.4, 28.2, cz + 7.2],
    [cx - 0.8, 23.2, cz + 9.4],
  ];
  const pineRadii = [2.45, 2.15, 1.82, 1.50, 1.24, 1.02, 0.72, 0.44];
  wanoTaperedTube(b, "elbafBark", pinePath, pineRadii, 22, 10);
  // Secondary gnarled bark rib & mossy root buttress anchoring the colossal pine into the pedestal.
  if (!b.distantLod) {
    wanoTaperedTube(b, "corvoBark", [
      [cx + 0.6, 3.8, cz - 5.2],
      [cx + 1.4, 10.6, cz - 8.6],
      [cx + 1.2, 18.2, cz - 11.4],
      [cx + 0.8, 25.4, cz - 9.4],
    ], [1.25, 0.95, 0.72, 0.42], 14, 7);
    // Lower left-side pine limb jutting out from the pedestal (exact Ref 3 composition).
    wanoTaperedTube(b, "elbafBark", [
      [cx + 0.8, 7.6, cz + 4.4],
      [cx + 0.2, 9.8, cz + 6.8],
      [cx - 0.6, 11.4, cz + 8.6],
    ], [1.05, 0.68, 0.38], 8, 6);
  }

  // Broad horizontal bonsai-style dark-green foliage pads bridging from right flank over crown to left tip.
  const pineCanopy: Array<[number, number, number, number, number, number]> = [
    // Right flank mid-branch pad
    [cx + 1.2, 19.6, cz - 11.6, 3.8, 1.15, 4.6],
    // Upper-right arch shoulder pad
    [cx + 0.8, 28.4, cz - 8.4, 3.6, 1.25, 4.4],
    // Massive crown apex layered pads directly arching above the castle
    [cx + 0.5, 33.0, cz - 2.6, 4.4, 1.65, 5.6],
    [cx + 0.2, 33.4, cz + 2.4, 4.2, 1.55, 5.0],
    // Upper-left arching pad
    [cx - 0.3, 29.6, cz + 6.8, 3.4, 1.15, 3.8],
    // Screen-left drooping tip pad
    [cx - 0.8, 23.6, cz + 9.8, 3.4, 1.15, 4.2],
    // Lower screen-left pedestal pine bough pad
    [cx - 0.6, 12.2, cz + 8.8, 2.8, 0.95, 3.3],
  ];
  const padSeg = lowPower ? 7 : 9;
  for (const [i, [px, py, pz, sx, sy, sz]] of pineCanopy.entries()) {
    b.sphere("foliageDeep", [px, py, pz], 1, [sx, sy, sz], padSeg);
    b.sphere(i % 2 === 0 ? "leaf" : "pine", [px - 0.35, py + sy * 0.58, pz + (i % 2 ? -0.3 : 0.3)], 1, [sx * 0.78, sy * 0.66, sz * 0.78], lowPower ? 6 : 8);
    if (!lowPower && !b.distantLod && (i === 2 || i === 3 || i === 0 || i === 5)) {
      b.sphere("elbafGrass", [px - 0.45, py + sy * 0.92, pz], 1, [sx * 0.50, sy * 0.42, sz * 0.52], 6);
    }
  }
}

function wanoBridgeAndGate(b: Builder, cx: number, cz: number, lowPower: boolean) {
  // 1. Grand Castle Gatehouse centered at the front foot of the rocky pedestal (Ref 3 dark & gold karahafu gate).
  const gx = cx - 8.4; // worldX ≈ -24.1
  const gy = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + gx, cz) - 0.06;
  b.box("rock", [gx, gy - 0.05, cz], [4.4, 1.05, 6.2]);
  b.box("dark", [gx, gy + 2.1, cz], [3.4, 3.6, 5.2]);
  b.box("wood", [gx - 1.72, gy + 1.85, cz], [0.22, 3.1, 3.6]);
  // Ornate golden double gates.
  b.box("oldGold", [gx - 1.84, gy + 1.78, cz - 0.78], [0.14, 2.85, 1.45]);
  b.box("oldGold", [gx - 1.84, gy + 1.78, cz + 0.78], [0.14, 2.85, 1.45]);
  b.box("gold", [gx - 1.92, gy + 2.45, cz], [0.12, 0.24, 3.1]);
  // Sweeping golden karahafu gate roof + upper indigo roof.
  b.roof("wanoIndigo", [gx + 0.1, gy + 3.85, cz], 4.8, 6.4, 1.55);
  b.curve("oldGold", [
    [gx - 2.05, gy + 4.05, cz - 2.85],
    [gx - 2.15, gy + 4.95, cz - 1.15],
    [gx - 2.20, gy + 5.28, cz],
    [gx - 2.15, gy + 4.95, cz + 1.15],
    [gx - 2.05, gy + 4.05, cz + 2.85],
  ], 0.34, 10);
  b.box("gold", [gx - 2.15, gy + 5.38, cz], [0.36, 0.26, 1.8]);

  // 2. Iconic Sweeping RED Arched Bridge framing the pedestal flanks + Twin Towering Vermilion Torii Gates (Ref 3!).
  const bridgeX = cx - 7.8;
  for (const side of [-1, 1]) {
    const steps = b.distantLod ? 5 : 8;
    const railPts: Point[] = [];
    const archPts: Point[] = [];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps; // 0 at outer Torii (z = ±11.6), 1 at pedestal shoulder (z = ±3.8)
      const z = cz + side * THREE.MathUtils.lerp(11.6, 3.8, t);
      const x = bridgeX + Math.sin(t * Math.PI * 0.5) * 1.4;
      const y = 0.72 + Math.sin(t * Math.PI * 0.58) * 5.25;
      archPts.push([x, y, z]);
      railPts.push([x - 0.95, y + 0.95, z]);
      b.box("wanoRed", [x, y, z], [2.1, 0.28, 1.18], [side * 0.46 * (1 - t * 0.45), 0, 0]);
      if (!b.distantLod && s % 2 === 0) {
        b.box("wanoRed", [x - 0.95, y + 0.48, z], [0.16, 1.05, 0.16]);
        if (!lowPower) b.box("wanoRed", [x + 0.95, y + 0.48, z], [0.16, 1.05, 0.16]);
      }
    }
    b.curve("wanoRed", archPts, 0.26, 10);
    b.curve("wanoRed", railPts, 0.12, 10);
    b.box("corvoCliffShade", [bridgeX + 1.77, 2.75, cz + side * 3.8], [1.65, 5.86, 1.42]);

    // Towering Vermilion Torii Gate & stone abutment anchoring each outer foot of the sweeping red bridge!
    const tz = cz + side * 11.6;
    const tx = bridgeX - 0.2;
    const ty = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + tx, tz) - 0.08;
    b.box("rockLight", [bridgeX, ty + 0.38, tz], [2.4, 1.15, 1.4]);
    for (const px of [tx - 1.65, tx + 1.65]) {
      b.cylinder("rock", [px, ty + 0.25, tz], 0.46, 0.56, 1.1, 8);
      b.cylinder("wanoRed", [px, ty + 3.45, tz], 0.28, 0.38, 6.5, 8);
    }
    b.box("wanoRed", [tx, ty + 5.75, tz], [4.6, 0.36, 0.48]);
    b.box("gold", [tx, ty + 6.20, tz], [0.68, 0.84, 0.26]);
    b.curve("dark", [[tx - 2.95, ty + 6.82, tz], [tx, ty + 6.32, tz], [tx + 2.95, ty + 6.82, tz]], 0.34, 10);
  }

  // 3. Walkable Arched Red Town Canal Bridge along the central avenue (ax = -15.0, worldX = -18.0, z = 0).
  const canalX = -15.0;
  const canalY = sampleMaxTerrainHeight(3, SET_PIECE_OFFSET_X + canalX - 2.4, SET_PIECE_OFFSET_X + canalX + 2.4, -20.5, 20.5) + 0.08;
  b.box("rock", [canalX, canalY / 2 - 0.12, 0], [4.2, canalY + 0.35, 41.2]);
  b.box("water", [canalX, canalY + 0.04, 0], [3.4, 0.10, 40.6]);
  for (const bank of [-1.85, 1.85]) {
    b.box("rockLight", [canalX + bank, canalY + 0.18, 0], [0.46, 0.36, 41.2]);
  }
  const rails: [Point[], Point[]] = [[], []];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const x = canalX - 3.6 + t * 7.2;
    const y = canalY + 0.56 + Math.sin(t * Math.PI) * 1.48;
    b.box(i % 2 === 0 ? "corvoTimber" : "wood", [x, y, cz], [0.78, 0.22, 3.45], [0, 0, Math.cos(t * Math.PI) * 0.44]);
    for (const side of [-1, 1]) {
      rails[side === -1 ? 0 : 1].push([x, y + 1.05, cz + side * 1.66]);
      if (!b.distantLod && i % 2 === 0) {
        b.box("wanoRed", [x, y + 0.54, cz + side * 1.66], [0.16, 1.18, 0.16]);
        if (!lowPower && (i === 0 || i === 5 || i === 10)) {
          b.sphere("gold", [x, y + 1.20, cz + side * 1.66], 0.14, [1, 1.1, 1], 6);
        }
      }
    }
  }
  for (const rail of rails) b.curve("wanoRed", rail, 0.13, 12);
  for (const ax of [canalX - 3.6, canalX + 3.6]) {
    b.box("rockLight", [ax, canalY + 0.22, cz], [0.98, 0.92, 3.6]);
  }
}

function wanoPagoda(b: Builder, x: number, z: number, lowPower: boolean) {
  // Reference 3 left-side 5-tier vermilion pagoda rising behind the dense rooftops.
  const baseY = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + x, z) - 0.08;
  b.box("rock", [x, baseY + 0.75, z], [6.4, 2.2, 6.4]);
  b.box("rockLight", [x, baseY + 1.92, z], [6.65, 0.24, 6.65]);
  for (let tier = 0; tier < 5; tier++) {
    const y = baseY + 2.0 + tier * 2.55;
    const w = 4.6 - tier * 0.58;
    b.box(tier % 2 === 0 ? "wanoRed" : "cream", [x, y + 0.85, z], [w, 1.75, w]);
    if (!b.distantLod) {
      b.box("wanoRed", [x, y + 0.22, z], [w + 0.36, 0.22, w + 0.36]);
    }
    b.roof("dark", [x, y + 1.56, z], w + 2.45, w + 2.45, 1.02);
    b.roof("wanoIndigo", [x, y + 1.68, z], w + 2.38, w + 2.38, 1.06);
  }
  const spireBase = baseY + 2.0 + 5 * 2.55 + 0.2;
  b.cylinder("gold", [x, spireBase + 1.85, z], 0.08, 0.22, 3.8, lowPower ? 5 : 8);
  if (!b.distantLod) {
    for (let r = 0; r < 3; r++) {
      b.ring("gold", [x, spireBase + 0.8 + r * 0.75, z], 0.32 - r * 0.05, 0.06);
    }
  }
}

function wanoEmeraldSpur(
  b: Builder,
  x: number,
  z: number,
  height: number,
  radius: number,
  phase: number,
  hasSakura: boolean,
  hasCascade: boolean,
  lowPower: boolean,
) {
  // Iconic steep ochre-cliff / emerald-turf rock spurs framing the Capital of Flowers (Ref 3).
  sculptedCrag(b, x, z, 0.92, phase, [
    [-0.6, radius * 1.15, 0.22, "corvoCliffShade"],
    [height * 0.35, radius * 0.95, 0.45, "elbafCliff"],
    [height * 0.68, radius * 0.82, 0.42, "corvoCliff"],
    [height * 0.84, radius * 0.74, 0.24, "leaf"],
    [height * 0.96, radius * 0.56, 0.14, "elbafGrass"],
    [height, radius * 0.26, 0.06, "elbafGrass"],
  ], b.distantLod ? 7 : lowPower ? 10 : 14);
  if (hasSakura) {
    cherryTree(b, x, height - 0.15, z, lowPower ? 2.4 : 2.9, lowPower);
  }
  if (hasCascade) {
    const footY = Math.max(0.18, sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + x - radius, z));
    wanoCascade(b, x - radius * 0.76, height * 0.82, z, -0.92, 0.38, height * 0.82 - footY, 1.45, 0.95, 1.35, lowPower, true, false);
  }
}

function wanoTown(b: Builder, lowPower: boolean) {
  // Paved central lantern-lit avenue from roadside (ax = -22, worldX = -11) across canal bridge to Castle Gate (ax = -9).
  sceneryRibbon(b, "corvoDirt", [[-22.2, 0, 0], [-18.5, 0, 0], [-11.5, 0, 0], [-8.4, 0, 0]], 3.6, lowPower ? 10 : 18,
    (x, z) => sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + x, z) + 0.07);
  // North-south canal promenade lanes cleanly flanking the canal banks (ax = -16.9 and -13.1).
  for (const laneX of [-18.0, -12.0]) {
    sceneryRibbon(b, "corvoDirt", [[laneX, 0, -20.5], [laneX, 0, -10], [laneX, 0, 0], [laneX, 0, 10], [laneX, 0, 20.5]], 1.9, lowPower ? 12 : 20,
      (x, z) => sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + x, z) + 0.06);
  }

  // Plastered stone castle courtyard walls flanking the Castle Gatehouse.
  for (const side of [-1, 1]) {
    const wz = side * 4.5;
    const wy = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X - 8.8, wz);
    b.box("rock", [-8.8, wy + 0.25, wz], [0.75, 0.95, 2.7]);
    b.box("cream", [-8.8, wy + 1.08, wz], [0.52, 0.95, 2.6]);
    b.box("wanoIndigo", [-8.8, wy + 1.66, wz], [0.85, 0.26, 2.85]);
  }

  // Dense Capital of Flowers city blocks: multicolored tiled machiya houses with varied heights, roofs & orientations.
  // Columns stay cleanly clear of road (ax >= -22.2 -> worldX <= -10.8), canal (ax = -15 ± 2.0), lanes, bridge/gate & moat.
  type HouseSpec = [x: number, z: number, w: number, h: number, d: number, facing: 1 | -1, roof: MaterialKey, wall: MaterialKey, twoStory: boolean, keepLow: boolean];
  const houses: HouseSpec[] = [
    // Front-Left Block (between road and west canal promenade, z = +4.8..+20)
    [-20.6, 5.2, 3.0, 3.3, 3.4, -1, "wanoIndigo", "cream", false, true],
    [-20.6, 9.6, 3.2, 4.1, 3.6, -1, "wanoPlum", "cream", true, true],
    [-20.5, 14.2, 3.1, 3.2, 3.5, -1, "corvoRoof", "sandLight", false, true],
    [-20.6, 18.6, 3.2, 3.8, 3.6, -1, "jadeRoof", "cream", false, false],
    // Front-Right Block (between road and west canal promenade, z = -4.8..-20)
    [-20.6, -5.2, 3.0, 3.4, 3.4, -1, "wanoPlum", "cream", false, true],
    [-20.6, -9.8, 3.2, 4.3, 3.7, -1, "wanoIndigo", "castle", true, true],
    [-20.5, -14.4, 3.1, 3.1, 3.4, -1, "jadeRoof", "cream", false, true],
    [-20.6, -18.8, 3.2, 3.7, 3.6, -1, "corvoRoof", "sandLight", false, false],
    // Mid-Left Block (east of canal promenade, flanking south of gate & torii, z = +7..+20.5)
    [-9.6, 7.0, 3.2, 3.5, 3.4, -1, "corvoRoof", "cream", false, true],
    [-10.2, 15.8, 3.5, 4.4, 3.8, -1, "wanoIndigo", "castle", true, true],
    [-10.4, 20.2, 3.2, 3.4, 3.4, -1, "wanoPlum", "cream", false, false],
    [-6.0, 15.8, 3.4, 4.0, 3.6, -1, "jadeRoof", "cream", true, true],
    [-6.2, 20.2, 3.2, 3.2, 3.4, -1, "dark", "sandLight", false, false],
    [-13.8, 22.0, 3.4, 3.5, 3.4, -1, "wanoIndigo", "cream", false, false],
    // Mid-Right Block (east of canal promenade, flanking north of gate & torii, z = -7..-20.5)
    [-9.6, -7.0, 3.2, 3.6, 3.4, -1, "jadeRoof", "cream", false, true],
    [-10.2, -15.8, 3.5, 4.5, 3.8, -1, "wanoPlum", "castle", true, true],
    [-10.4, -20.2, 3.2, 3.3, 3.5, -1, "wanoIndigo", "cream", false, false],
    [-6.0, -15.8, 3.4, 4.1, 3.6, -1, "corvoRoof", "cream", true, true],
    [-6.2, -20.2, 3.2, 3.3, 3.4, -1, "wanoIndigo", "sandLight", false, false],
    [-13.8, -22.2, 3.4, 3.5, 3.4, -1, "wanoPlum", "cream", false, false],
    // Inner Terrace & Samurai Mansion Blocks flanking the castle pedestal
    [-2.2, 15.4, 3.8, 4.4, 3.8, -1, "wanoIndigo", "castle", true, true],
    [-2.4, 19.8, 3.5, 3.6, 3.5, -1, "corvoRoof", "cream", false, false],
    [-2.2, -15.4, 3.8, 4.3, 3.8, -1, "wanoPlum", "castle", true, true],
    [-2.4, -19.8, 3.5, 3.5, 3.5, -1, "jadeRoof", "cream", false, false],
    [1.6, -12.6, 3.4, 3.6, 3.5, -1, "dark", "cream", false, true],
    [1.4, 10.6, 3.3, 3.4, 3.3, -1, "wanoIndigo", "cream", false, false],
  ];
  for (const [hx, hz, hw, hh, hd, facing, roof, wall, twoStory, keepLow] of houses) {
    if (lowPower && !keepLow) continue;
    const hy = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + hx, hz) - 0.06;
    machiyaHouse(b, hx, hy, hz, hw, hh, hd, facing, lowPower, roof, wall, twoStory);
  }

  // Market stalls lining the lively canal promenades without blocking bridges or lanes.
  const stalls: Array<[number, number, 1 | -1, MaterialKey]> = [
    [-18.0, 6.2, 1, "wanoRed"],
    [-18.0, -6.2, 1, "wanoIndigo"],
    [-12.0, 11.4, -1, "wanoRed"],
    [-12.0, -11.4, -1, "wanoPlum"],
    [-18.0, 12.2, 1, "jadeRoof"],
    [-18.0, -12.2, 1, "corvoRoof"],
  ];
  for (const [i, [sx, sz, facing, mat]] of stalls.entries()) {
    if (lowPower && i >= 3) continue;
    const sy = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + sx, sz) - 0.04;
    wanoStall(b, sx, sy, sz, facing, mat, lowPower);
  }

  // Pink Sakura trees woven naturally among the dense roofs and flanking the castle gate (NEVER blocking the castle!).
  const sakuras: Array<[number, number, number, boolean]> = [
    [-10.6, 4.5, 3.0, true],
    [-10.6, -4.5, 3.0, true],
    [-12.8, 13.8, 3.2, true],
    [-12.8, -13.8, 3.1, true],
    [-19.2, 2.8, 2.5, false],
    [-19.2, -2.8, 2.5, false],
    [-5.8, 12.8, 3.3, true],
    [-5.8, -12.8, 3.3, false],
    [-0.8, 18.8, 3.1, false],
  ];
  for (const [sx, sz, size, keepLow] of sakuras) {
    if (lowPower && !keepLow) continue;
    const sy = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + sx, sz) - 0.06;
    cherryTree(b, sx, sy, sz, size, lowPower);
  }

  // Festival Fire-Lantern avenue along the canal bank and central road.
  if (!lowPower && !b.distantLod) {
    for (const lz of [-15.5, -10.5, -5.5, 5.5, 10.5, 15.5]) {
      const ly = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X - 13.0, lz) - 0.04;
      b.cylinder("wood", [-13.0, ly + 1.65, lz], 0.08, 0.12, 3.4, 6);
      b.sphere("lamp", [-13.0, ly + 3.35, lz], 0.36, [0.85, 1.15, 0.85], 6);
      b.cylinder("wanoRed", [-13.0, ly + 3.74, lz], 0.22, 0.22, 0.12, 6);
    }
    for (const side of [-1, 1]) {
      for (const lx of [-21.4, -11.8]) {
        const ly = sceneryTerrainHeight(3, SET_PIECE_OFFSET_X + lx, side * 2.15) - 0.04;
        b.cylinder("rock", [lx, ly + 0.72, side * 2.15], 0.20, 0.28, 1.5, 6);
        b.box("lamp", [lx, ly + 1.68, side * 2.15], [0.46, 0.50, 0.46]);
        b.box("rock", [lx, ly + 2.04, side * 2.15], [0.74, 0.22, 0.74]);
      }
    }
  }
}

function wano(b: Builder, lowPower: boolean) {
  // Three iconic Wa no Kuni focal bands arranged along Z (authored x maps to world -33 - x):
  // 1. North band (z = -24..-70): Tall slender Mt. Fuji, rounded green foothills, layered rock coast & pale sand cove.
  wanoMtFuji(b, 7.5, -45.5, lowPower);

  // 2. Center band (z = -22..+22): Dense Capital of Flowers, Shogun's Castle on rocky waterfall pedestal,
  //    colossal S-curved living green pine arch, sweeping red arched bridge & torii, pagoda & emerald rock spurs.
  const cx = -0.5, cz = 0.0;
  wanoCastleAndPine(b, cx, cz, lowPower);
  wanoBridgeAndGate(b, cx, cz, lowPower);
  wanoPagoda(b, 2.8, 15.5, lowPower);
  wanoEmeraldSpur(b, 3.5, -17.5, 14.4, 4.4, 1.2, true, true, lowPower);
  wanoEmeraldSpur(b, 9.4, 18.8, 15.2, 4.5, 2.9, false, false, lowPower);
  wanoEmeraldSpur(b, 11.4, 13.4, 11.6, 3.6, 4.1, false, false, lowPower);
  wanoTown(b, lowPower);

  // 3. South band (z = +24..+56): Main seaward Wano waterfall gorge between irregular warm ochre rock walls.
  wanoSeaWaterfall(b, lowPower);
}

function drumCottage(b: Builder, x: number, y: number, z: number, size: number, facingX: 1 | -1, lowPower: boolean, plaster: boolean) {
  const frontX = x + facingX * size * 1.68;
  b.box("rock", [x, y + size * .14, z], [size * 3.48, size * .48, size * 3.64]);
  b.box(plaster ? "castle" : "wood", [x, y + size * 1.45, z], [size * 3.3, size * 2.45, size * 3.5]);
  b.roof("dark", [x, y + size * 2.66, z], size * 4.24, size * 4.48, size * 1.62);
  b.roof("snow", [x - size * .04, y + size * 2.79, z - size * .03], size * 4.12, size * 4.34, size * 1.61);
  b.box("wood", [frontX, y + 1.08 * size, z - .62 * size], [.15, 1.55 * size, .75 * size]);
  b.box("wood", [frontX, y + 1.54 * size, z + .59 * size], [.14, .87 * size, .98 * size]);
  b.box("lamp", [frontX + facingX * .08, y + 1.54 * size, z + .59 * size], [.10, .63 * size, .74 * size]);
  b.box("wood", [frontX + facingX * .13, y + 1.54 * size, z + .59 * size], [.08, .68 * size, .10]);
  b.box("rock", [x - facingX * .75 * size, y + 3.77 * size, z + .85 * size], [.46 * size, 1.16 * size, .54 * size]);
  b.box("snow", [x - facingX * .75 * size, y + 4.37 * size, z + .85 * size], [.56 * size, .15, .65 * size]);
  if (!lowPower) {
    b.sphere("cloudShade", [x - facingX * .69 * size, y + 4.95 * size, z + .91 * size], .35 * size, [1.12, .7, 1.08], 8);
    b.sphere("cloud", [x - facingX * .35 * size, y + 5.32 * size, z + 1.23 * size], .45 * size, [1.2, .60, 1.04], 8);
  }
}

function drum(b: Builder, lowPower: boolean) {
  // Sheer cliff stacks with slate bands, flared cornices and irregular ice tongues.
  const mesas: [number, number, number, number][] = [[0, 0, 26, 5.4], [-10.5, 7, 17.5, 4.6], [10, -6, 21.5, 4.9], [9, 10, 13.5, 4.1]];
  for (const [i, [x, z, height, radius]] of mesas.entries()) {
    const phase = i * 1.4 + .55;
    const depth = 1.05 - i * .06;
    sculptedCrag(b, x, z, depth, phase, [
      [-.36, radius * 1.32, .03, "dark"], [height * .17, radius * 1.05, .72, "rock"],
      [height * .39, radius * .96, .64, "rock"], [height * .57, radius * .92, .8, "rockLight"],
      [height * .62, radius * .89, .78, "rock"], [height * .81, radius * .9, .55, "rockLight"],
      [height - 1.46, radius * 1.035, .68, "castle"], [height - .73, radius * 1.12, .35, "snow"],
      [height + .35, radius * 1.15, .24, "snow"], [height + .59, radius * .95, .12, "snow"],
    ], lowPower ? 10 : 24);
    if (!lowPower) {
      for (let talus = 0; talus < 3; talus++) {
        const a = 1.8 + talus * .91 + i * .67;
        const rx = x + Math.cos(a) * radius * 1.14, rz = z + Math.sin(a) * radius * 1.14 * depth;
        sculptedCrag(b, rx, rz, 1, phase + talus, [
          [-.33, radius * .5, .15, "rock"], [.82 + .25 * talus, radius * .39, .2, "castle"],
          [1.57 + .30 * talus, radius * .12, .08, "snow"],
        ], 7);
      }
    }
  }
  // Kureha's isolated castle, perched on the tallest snowy mesa.
  const base = 26.49;
  b.box("rockLight", [0, base + .23, 0], [8.35, .63, 6.65]);
  b.box("castle", [0, base + 2.2, 0], [7.1, 4.4, 5.8]);
  b.box("rockLight", [-3.6, base + 3.98, 0], [.38, .31, 5.95]);
  b.box("castle", [-3.62, base + 4.4, 0], [.42, .39, 5.9]);
  for (const z of [-2.4, -1.2, 0, 1.2, 2.4]) b.box("castle", [-3.65, base + 4.72, z], [.52, .47, .56]);
  b.roof("dark", [0, base + 4.5, 0], 8.3, 6.8, 2.2);
  b.roof("snow", [0, base + 4.62, 0], 7.8, 6.5, 2.1);
  const towers: [number, number, number][] = [[-3.4, -2.3, 7.4], [-3.4, 2.3, 6.6], [3.4, -2.3, 8.5], [3.4, 2.3, 7.3]];
  for (const [x, z, height] of towers) {
    b.cylinder("castle", [x, base + height / 2, z], 1.05, 1.35, height, 10);
    b.cylinder("snow", [x, base + height - 0.2, z], 1.4, 1.4, 0.4, 10);
    b.cylinder("dark", [x, base + height + 1.15, z], 0, 1.65, 2.5, 10);
    b.cylinder("snow", [x, base + height + 1.6, z], 0, 1.2, 1.7, 10);
    b.cylinder("rockLight", [x, base + height * .44, z], 1.27, 1.31, .23, 10);
    arch(b, x - 1.13, base + height * .61, z, .6, 1.37, "rockLight");
    b.box("lamp", [x - 1.18, base + height * .61 + .55, z], [.065, .7, .38]);
    if (!lowPower) b.cylinder("metal", [x, base + height + 2.7, z], .07, .11, .65, 6);
  }
  b.cylinder("castle", [1, base + 5.5, 0], 1.35, 1.6, 11, 10);
  b.cylinder("rockLight", [1, base + 10.77, 0], 1.57, 1.37, .44, 10);
  b.cylinder("dark", [1, base + 12.3, 0], 0, 2.0, 3.5, 10);
  b.cylinder("snow", [1, base + 12.9, 0], 0, 1.45, 2.5, 10);
  b.box("lamp", [-.45, base + 8.65, 0], [.12, 1.15, .55]);
  // Drapeau pirate de sakura du Dr. Hiriluk au sommet du donjon.
  b.cylinder("metal", [1, base + 15.8, 0], 0.08, 0.1, 3.8, 6);
  b.box("dark", [1, base + 16.6, 1.25], [0.1, 1.65, 2.4]);
  b.sphere("blossom", [0.94, base + 16.6, 1.25], 0.38);
  for (const [py, pz] of [[0.38, 0], [-0.38, 0], [0, 0.38], [0, -0.38]]) {
    b.sphere("blossomLight", [0.92, base + 16.6 + py, 1.25 + pz], 0.2);
  }
  // Hiriluk's blossom snow drifts behind the keep; the roof and flag stay unobstructed.
  for (const [px, py, pz, width] of [[5.6, 12.82, -11.8, 2.15], [6.2, 13.37, -8.8, 2.68], [7, 14.11, -5.7, 3.05], [8.4, 13.91, -2.1, 2.74], [8.4, 13.24, 1.8, 2.40]]) {
    b.sphere("blossomLight", [px, base + py, pz], 1, [1.63, .77, width], 9);
    if (!lowPower) b.sphere("blossom", [px + .39, base + py - .26, pz + 1.05], 1, [1.23, .42, width * .64], 9);
  }
  if (!lowPower) {
    for (let i = 0; i < 13; i++) {
      const z = i * 1.85 - 11.3;
      const y = base + 12.6 - Math.abs(z) * .19 + Math.sin(i * 3.17) * 1.58;
      b.box(i % 3 ? "blossomLight" : "blossom", [-5.7 + Math.sin(i * 2.3) * .89, y, z], [.09, .18 + i % 2 * .10, .25], [i * .68, i * .57, 0]);
    }
  }
  arch(b, -3.62, base + 0.2, 0, 1.6, 3.1, "castle");
  for (const z of [-2.2, 2.2]) {
    arch(b, -3.64, base + 2.3, z, 0.62, 1.6, "castle");
    if (!lowPower) b.box("lamp", [-3.68, base + 2.75, z], [0.06, 0.85, 0.42]);
  }
  // Compact Bighorn cottages give the mountains and the cable car a visible sense of scale.
  const cottages: Array<[number, number, number, boolean]> = [[-11.2, -12.6, 1.08, false], [-6.0, -14.4, .94, true], [-13.9, 12.6, .96, false], [-7.3, 15.3, .88, true]];
  for (const [x, z, size, plaster] of cottages.slice(0, lowPower ? 2 : 4)) {
    const y = sceneryTerrainHeight(4, SET_PIECE_OFFSET_X + x, z) - .07;
    drumCottage(b, x, y, z, size, -1, lowPower, plaster);
  }
  if (!lowPower) {
    // Téléphérique du mont Drum : gare de départ, câble, bras porteur et cabine rouge éclairée.
    b.box("rock", [-13.5, 2.1, -5.5], [2.7, 4.2, 2.6]);
    b.roof("dark", [-13.5, 4.05, -5.5], 3.1, 3.05, .72);
    b.roof("snow", [-13.5, 4.12, -5.5], 3.06, 3.01, .72);
    b.sphere("lamp", [-14.88, 3.1, -5.5], .24, [1, 1, 1], 8);
    b.curve("metal", [[-13.5, 4.3, -5.5], [-8.5, 15.2, -2.5], [-3.8, base + 1.5, -0.5]], 0.08, 16);
    b.cylinder("metal", [-8.5, 14.85, -2.5], .08, .08, .75, 6);
    b.box("vermilion", [-8.5, 13.7, -2.5], [1.73, 1.57, 1.99]);
    b.box("dark", [-8.5, 14.46, -2.5], [1.92, .23, 2.16]);
    b.box("lamp", [-9.4, 13.9, -2.5], [.09, .60, 1.37]);
    b.box("vermilion", [-9.48, 13.9, -2.5], [.12, .65, .18]);
  }
}

function eggheadTower(b: Builder, x: number, z: number, radius: number, height: number,
  body: MaterialKey, trim: MaterialKey, lowPower: boolean, front = -1) {
  const drum = (material: MaterialKey, y: number, top: number, bottom: number, depth: number) =>
    b.cylinder(material, [x, y * height, z], radius * top, radius * bottom, depth * height, 16);
  drum("snow", .13, .9, .96, .26);
  drum(body, .34, 1, .91, .23);
  drum("eggWindow", .48, 1.01, 1.01, .14);
  drum(body, .62, .96, 1.02, .18);
  drum(trim, .71, 1, .96, .04);
  b.dome(body, [x, height * .7, z], radius * .97, [1, height * .29 / radius, 1]);
  for (const y of [.23, .405, .555, .685]) drum(trim, y, 1.035, 1.045, .023);
  const pillars = lowPower ? 7 : 10;
  for (let i = 0; i < pillars; i++) {
    const a = i * Math.PI * 2 / pillars;
    b.box(trim, [x + Math.cos(a) * radius * 1.01, height * .48, z + Math.sin(a) * radius * 1.01],
      [radius * .09, height * .13, radius * .085], [0, -a, 0]);
  }
  const rise = .14 / .29;
  const across = Math.sqrt(1 - rise * rise);
  const angle = Math.atan2(across / (radius * .97), rise / (height * .29));
  const porthole = (offset: number): Point => [
    x + front * (radius * .97 * across + Math.sin(angle) * offset),
    height * .84 + Math.cos(angle) * offset, z,
  ];
  const tilt: Point = [0, 0, -front * angle];
  b.cylinder(trim, porthole(.15), radius * .2, radius * .2, .26, 12, tilt);
  b.cylinder("eggWindow", porthole(.31), radius * .145, radius * .145, .08, 12, tilt);
  const doorX = x + front * radius * .96;
  const doorHeight = height * .17;
  b.box("dark", [doorX, .06 + doorHeight / 2, z], [.18, doorHeight, radius * .4]);
  b.dome("dark", [doorX, .06 + doorHeight, z], radius * .2, [.12, .78, 1]);
}

function eggheadTube(b: Builder, points: Point[], radius: number, lowPower: boolean) {
  const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
  const segments = lowPower ? 18 : 28;
  b.add(new THREE.TubeGeometry(curve, segments, radius, lowPower ? 8 : 12), "eggTube", [0, 0, 0]);
  const normal = new THREE.Vector3(0, 0, 1);
  const tangent = new THREE.Vector3(), center = new THREE.Vector3();
  const rotation = new THREE.Quaternion(), euler = new THREE.Euler();
  const collarCount = lowPower ? 5 : 8;
  for (let i = 0; i < collarCount; i++) {
    const t = i / (collarCount - 1);
    curve.getPointAt(t, center);
    curve.getTangentAt(t, tangent);
    euler.setFromQuaternion(rotation.setFromUnitVectors(normal, tangent));
    b.ring("eggYellow", [center.x, center.y, center.z], radius * 1.04, radius * .09, [euler.x, euler.y, euler.z]);
  }
  const rail = (offset: number): Point[] => points.map(([x, y, z]) => [x - radius * .45, y + radius * offset, z]);
  b.curve("eggWindow", rail(.88), .045, segments);
  b.curve("eggAqua", rail(-.88), .05, segments);
}

function eggheadPalm(b: Builder, x: number, z: number, height: number, lowPower: boolean, yBase = 0) {
  b.curve("peach", [[x, yBase, z], [x + .22, yBase + height * .44, z - .13], [x + .65, yBase + height, z]], height * .064, 8);
  const leaves = lowPower ? 5 : 7;
  for (let i = 0; i < leaves; i++) {
    const a = i * Math.PI * 2 / leaves;
    const length = height * (.46 + i % 3 * .075);
    const points = [
      0, 0, 0, length * .31, .18, -length * .13, length * .54, .33, 0,
      0, 0, 0, length * .54, .33, 0, length * .31, .18, length * .13,
      length * .31, .18, -length * .13, length * .75, .03, -length * .09, length * .54, .33, 0,
      length * .31, .18, length * .13, length * .54, .33, 0, length * .75, .03, length * .09,
      length * .54, .33, 0, length * .75, .03, -length * .09, length, -.38, 0,
      length * .54, .33, 0, length, -.38, 0, length * .75, .03, length * .09,
    ];
    const geometry = new THREE.BufferGeometry();
    const bothFaces = points.slice();
    for (let face = 0; face < points.length; face += 9) {
      bothFaces.push(...points.slice(face, face + 3), ...points.slice(face + 6, face + 9), ...points.slice(face + 3, face + 6));
    }
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(bothFaces, 3));
    b.add(geometry, i % 2 ? "leafLight" : "leaf", [x + .65, yBase + height, z], [0, -a, (i % 3 - 1) * .2]);
  }
}

function eggheadResearchWing(b: Builder, x: number, y: number, z: number, length: number, height: number,
  accent: MaterialKey, front: number, lowPower: boolean) {
  const segments = lowPower ? 10 : 14;
  const footprint = (material: MaterialKey, level: number, thickness: number, width: number, depth: number) =>
    b.add(new THREE.CylinderGeometry(.96, 1, thickness, segments), material,
      [x, y + level, z], [0, 0, 0], [depth, 1, width]);
  // The wings keep their authored doorway and tube elevations on uneven ground.
  const foundation = Math.max(.18, y + .14);
  footprint("eggIndigo", -.5 * foundation + .03, foundation, length * .49, length * .22);
  footprint("eggIndigo", height * .15, height * .3, length * .51, length * .23);
  footprint("snow", height * .43, height * .39, length * .52, length * .245);
  footprint("eggWindow", height * .67, height * .24, length * .5, length * .231);
  footprint(accent, height * .82, height * .11, length * .52, length * .248);
  b.dome("snow", [x, y + height * .86, z], 1, [length * .245, height * .23, length * .50]);
  for (const fraction of lowPower ? [-.64, .64] : [-.75, -.38, .38, .75]) {
    const face = x + front * length * .237 * Math.sqrt(1 - fraction * fraction);
    b.box(accent, [face, y + height * .68, z + fraction * length * .48], [.23, height * .26, .21]);
  }
  const entrance = x + front * length * .236;
  b.box("eggIndigo", [entrance, y + height * .2, z], [.25, height * .4, length * .14]);
  b.box("snow", [entrance + front * .38, y + height * .425, z], [1.32, .25, length * .25]);
  b.box("eggAqua", [entrance + front * .63, y + height * .31, z], [.47, .12, length * .21]);
  if (!lowPower) {
    b.box("dark", [x, y + height * 1.02, z - length * .17], [length * .16, .15, length * .32], [0, 0, -.12 * front]);
    for (const panel of [-.27, -.19, -.11, -.03]) {
      b.box("eggAqua", [x, y + height * 1.04, z + length * panel], [length * .146, .105, length * .07], [0, 0, -.12 * front]);
    }
  }
}

function eggheadWalkLight(b: Builder, x: number, y: number, z: number) {
  b.cylinder("eggIndigo", [x, y + .24, z], .23, .3, .48, 8);
  b.cylinder("eggWindow", [x, y + .54, z], .17, .205, .2, 8);
  b.cylinder("snow", [x, y + .7, z], .24, .26, .14, 8);
}

const VEGAPUNK_LETTERS = {
  V: ["10001", "10001", "10001", "01010", "00100"],
  E: ["11111", "10000", "11110", "10000", "11111"],
  G: ["01110", "10000", "10111", "10001", "01110"],
  A: ["01110", "10001", "11111", "10001", "10001"],
  P: ["11110", "10001", "11110", "10000", "10000"],
  U: ["10001", "10001", "10001", "10001", "01110"],
  N: ["10001", "11001", "10101", "10011", "10001"],
  K: ["10001", "10010", "11100", "10010", "10001"],
};

function vegapunkSign(b: Builder, x: number, y: number, z: number, unit: number) {
  const name = "VEGA PUNK";
  for (let i = 0; i < name.length; i++) {
    const glyph = VEGAPUNK_LETTERS[name[i] as keyof typeof VEGAPUNK_LETTERS];
    if (!glyph) continue;
    for (const [row, line] of glyph.entries()) {
      for (const run of line.matchAll(/1+/g)) {
        const width = run[0].length;
        const column = (run.index ?? 0) + (width - 1) * .5;
        // Miroir X des paysages : vu depuis le bus vers -X, la lecture gauche -> droite suit -Z.
        b.box("eggYellow", [x, y + (2 - row) * unit, z - (i * 6 + column - 26) * unit],
          [.085, unit * .9, unit * (width - .1)]);
      }
    }
  }
}

function egghead(b: Builder, lowPower: boolean) {
  b.add(new THREE.CylinderGeometry(.98, 1, .68, 20), "eggIndigo", [-1.6, .14, 0], [0, 0, 0], [13.7, 1, 24.1]);
  b.add(new THREE.CylinderGeometry(.97, 1, .31, 20), "snow", [-1.6, .56, 0], [0, 0, 0], [13.45, 1, 23.8]);
  b.add(new THREE.CylinderGeometry(1, 1, .19, 20), "eggMint", [-3.6, .77, 0], [0, 0, 0], [9.5, 1, 18.5]);
  b.cylinder("eggIndigo", [-7.1, .91, 0], 5.85, 6, .29, 20);
  b.cylinder("snow", [-7.1, 1.09, 0], 5.62, 5.78, .23, 20);
  b.ring("eggAqua", [-7.1, 1.23, 0], 4.73, .09);
  for (let i = 0; i < 4; i++) {
    b.box(i % 2 ? "eggAqua" : "eggIndigo", [-12.03 - i * .83, .67 - i * .135, 0],
      [1.05, .45, 5.7 - i * .64]);
  }
  for (const z of [-17, -11, 11, 17]) {
    const x = Math.abs(z) > 15 ? -10.2 : -12.4;
    eggheadWalkLight(b, x, .71, z);
  }

  // Le laboratoire forme la silhouette haute, avec sa passerelle suspendue et sa verrière.
  const labX = 3.3, labZ = -1.6;
  for (const [dx, dy, dz, size] of [
    [1, -.62, -6.9, 3.5], [-2.5, -.8, -3.2, 3.1], [-3.5, -.82, 2.5, 3.5], [.43, -.6, 6.7, 3.35],
    [4.3, .04, 4.1, 3], [4.1, .1, -3.8, 3.4],
  ]) {
    b.sphere(dy < -.5 ? "cloudShade" : "cloud", [labX + dx, 20.9 + dy, labZ + dz], size, [1.18, .52, 1.24], 10);
  }
  b.sphere("cloud", [labX, 21.5, labZ], 6.65, [1.12, .43, 1.41], 14);
  b.add(new THREE.CylinderGeometry(.93, 1, .56, 18), "eggIndigo", [labX, 23.64, labZ], [0, 0, 0], [6.8, 1, 7.1]);
  b.add(new THREE.CylinderGeometry(.98, 1, .37, 18), "eggAqua", [labX, 24.05, labZ], [0, 0, 0], [6.98, 1, 7.24]);
  b.sphere("snow", [labX, 27.1, labZ], 4.9, [1, 1.43, 1.01], 20);
  b.ring("eggIndigo", [labX, 25.8, labZ], 4.88, .18, [1.56, .05, -.14]);
  b.ring("eggAqua", [labX, 26.2, labZ], 4.855, .105, [1.56, .05, -.14]);
  b.cylinder("eggIndigo", [labX - 4.65, 27.65, labZ], 1.38, 1.38, .49, 14, [0, 0, Math.PI / 2]);
  b.cylinder("eggWindow", [labX - 4.95, 27.65, labZ], 1.08, 1.08, .18, 14, [0, 0, Math.PI / 2]);
  for (const z of [-.78, -.39, 0, .39, .78]) {
    b.box("eggAqua", [labX - 5.06, 27.65, labZ + z], [.09, 1.94 * Math.sqrt(1 - z * z), .07]);
  }
  b.dome("eggRed", [labX, 33.62, labZ], 1.68, [1, .74, 1]);
  b.curve("eggYellow", [[labX, 34, labZ], [labX + .02, 35, labZ], [labX - .58, 35.6, labZ - .65]], .13, 8);
  b.sphere("eggRed", [labX - .58, 35.6, labZ - .65], .22, [1, 1, 1], 8);

  eggheadTower(b, -6.6, -15.5, 4.8, 14.8, "eggCobalt", "eggIndigo", lowPower);
  b.cylinder("eggYellow", [-6.6, 16.1, -15.5], .22, 1.18, 2.95, 12);
  b.sphere("eggAqua", [-6.6, 17.8, -15.5], .64);
  b.ring("eggWindow", [-6.6, 16.65, -15.5], 1.64, .075, [1.02, 0, .38]);

  eggheadTower(b, -5.2, 16, 4.3, 12.1, "eggOrange", "eggRed", lowPower);
  b.cylinder("eggYellow", [-5.2, 15.4, 16], .7, 1.25, 7.1, 16);
  b.cylinder("eggCobalt", [-5.2, 18.9, 16], 2.14, .74, 1.6, 16);
  b.sphere("eggRed", [-5.2, 20.15, 16], 4.26, [1, .25, 1], 16);
  b.dome("eggCobalt", [-5.2, 20.4, 16], 2.58, [1, .52, 1]);
  b.ring("eggWindow", [-5.2, 19.6, 16], 3.41, .13);

  // Le globe et sa signalétique Vegapunk donnent un repère au milieu des tours.
  b.cylinder("eggIndigo", [-4.5, 1.68, 0], 3.03, 3.25, .48, 16);
  b.cylinder("eggRed", [-4.5, 3.63, 0], 2.1, 2.75, 3.43, 16);
  b.cylinder("eggIndigo", [-4.5, 5.42, 0], 2.56, 2.1, .92, 16);
  b.cylinder("eggWindow", [-4.5, 5.93, 0], 2.3, 2.53, .42, 16);
  b.cylinder("snow", [-4.5, 6.26, 0], 1.86, 2.39, .32, 16);
  b.cylinder("snow", [-4.5, 10.25, 0], .72, 1.08, 8.3, 12);
  for (const z of [-1.42, 1.42]) {
    b.curve("eggIndigo", [[-5.68, 6.24, z], [-5.4, 8.43, z * .68], [-5.05, 11.1, z * .55],
      [-5.36, 13.86, z]], .21, 10);
    b.curve("eggAqua", [[-5.84, 6.4, z], [-5.57, 8.43, z * .68], [-5.22, 11.1, z * .55],
      [-5.52, 13.82, z]], .068, 10);
  }
  b.cylinder("eggOrange", [-4.5, 14.2, 0], 3.16, 1.1, 1.28, 16);
  b.sphere("eggAqua", [-4.5, 17.1, 0], 3.24, [1, 1.04, 1], 18);
  b.ring("eggIndigo", [-4.5, 15.0, 0], 3.07, .2);
  b.box("eggIndigo", [-7.55, 17.25, 0], [.42, 1.45, 6.34]);
  vegapunkSign(b, -7.79, 17.25, 0, .109);
  b.cylinder("eggYellow", [-4.5, 20.68, 0], .08, .15, 1.4, 8);
  b.ring("eggOrange", [-4.5, 21.1, 0], .7, .055, [1.08, .18, .22]);

  // Les ailes basses et allongées laissent les deux tours colorées dominer la Fabriophase.
  eggheadResearchWing(b, 3.7, .07, -27.6, 10.8, 8.1, "eggAqua", -1, lowPower);
  eggheadResearchWing(b, 3.8, .06, 27.8, 11.8, 8.6, "eggOrange", -1, lowPower);
  eggheadResearchWing(b, 6, .72, -10.2, 10.5, 10.65, "eggCobalt", -1, lowPower);
  eggheadResearchWing(b, 6.7, .72, 7.35, 12.5, 9.4, "eggMint", -1, lowPower);
  if (!lowPower) {
    eggheadResearchWing(b, -.7, .08, -37, 7.3, 4.55, "eggOrange", -1, false);
    eggheadResearchWing(b, -.3, .08, 38.2, 8.65, 5.3, "eggCobalt", -1, false);
  }

  eggheadTube(b, [[-6.7, 10.8, -18.4], [-10, 10.82, -12.2], [-10.6, 12.62, -6], [-8.9, 12.3, 2.2],
    [-9.2, 10.1, 10.2], [-7.25, 10.1, 14.2]], .78, lowPower);
  eggheadTube(b, [[2.4, 7.33, -27], [-2.55, 9.65, -23], [-6.7, 11.4, -18.6]], .64, lowPower);
  eggheadTube(b, [[-5.3, 15, 16], [-9.3, 14.9, 21], [-6, 12.8, 26], [1.35, 7.72, 28]], .65, lowPower);
  for (const [x, y, z] of [[-10, 10.16, -12.2], [-9.2, 9.45, 10.2], [-6, 12.19, 26]]) {
    b.cylinder("snow", [x, y / 2, z], .24, .38, y, 10);
    b.box("eggIndigo", [x, y, z], [1.26, .27, .7]);
    b.cylinder("eggAqua", [x, .85, z], .39, .52, 1.17, 10);
  }
  b.sphere("eggRed", [-10.6, 12.62, -6], .66, [.78, .85, 1.54], 10);
  b.sphere("eggWindow", [-10.67, 12.8, -6], .48, [.83, .81, 1.48], 10);
}

function elbafBeam(b: Builder, material: MaterialKey, start: Point, end: Point, radius: number, taper = .8) {
  const direction = new THREE.Vector3(...end).sub(new THREE.Vector3(...start));
  const center = new THREE.Vector3(...start).addScaledVector(direction, .5);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  const { x, y, z } = new THREE.Euler().setFromQuaternion(rotation);
  b.cylinder(material, center.toArray(), radius * taper, radius, direction.length(), 7, [x, y, z]);
}

function elbafTerrace(b: Builder, x: number, z: number, floor: number, top: number,
  width: number, length: number, lowPower: boolean) {
  const height = top - floor;
  const sides = b.distantLod ? 9 : lowPower ? 11 : 17;
  const profile = [
    { y: floor, radius: 1.11, relief: .12 },
    { y: floor + height * .21, radius: 1.035, relief: .115 },
    { y: floor + height * .33, radius: .968, relief: .09 },
    { y: floor + height * .62, radius: .94, relief: .068 },
    { y: floor + height * .73, radius: .975, relief: .077 },
    { y: top - .38, radius: .948, relief: .055 },
    { y: top - .18, radius: .959, relief: .048 },
    { y: top + .15, radius: .935, relief: .043 },
  ];
  const point = (layer: number, edge: number): Point => {
    const angle = edge * Math.PI * 2 / sides;
    const { y, radius, relief } = profile[layer];
    const rib = Math.cos(angle * 5 + z * .089) * .68 + Math.sin(angle * 8 + x * .15) * .32;
    const span = radius + rib * relief;
    const uneven = layer > 0 && layer < 5 ? Math.sin(angle * 2 + z + layer * .32) * height * .038 : 0;
    return [x + Math.cos(angle) * width * span, y + uneven, z + Math.sin(angle) * length * span];
  };
  const faces = new Map<MaterialKey, number[]>();
  const addFace = (material: MaterialKey, ...points: Point[]) => {
    const vertices = faces.get(material) ?? [];
    for (const vertex of points) vertices.push(...vertex);
    faces.set(material, vertices);
  };
  for (let layer = 0; layer < profile.length - 1; layer++) {
    for (let edge = 0; edge < sides; edge++) {
      const a = point(layer, edge), d = point(layer + 1, edge);
      const c = point(layer + 1, edge + 1), e = point(layer, edge + 1);
      let material: MaterialKey = "elbafCliff";
      if (layer >= 5) material = layer === 5 ? "foliageDeep" : "leaf";
      else if (layer === 1 && edge % 4 === 1) material = "rockLight";
      else if (layer === 1 && edge % 4 === 2) material = "rock";
      else if (layer === 3 && edge % 4 < 2) material = "sandstone";
      else if ((edge + layer) % 7 === 0) material = "rock";
      addFace(material, a, d, e, e, d, c);
    }
  }
  for (let edge = 0; edge < sides; edge++) {
    const layer = profile.length - 1;
    addFace("elbafGrass", [x, top + .15, z], point(layer, edge + 1), point(layer, edge));
  }
  for (const [material, vertices] of faces) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    b.add(geometry, material, [0, 0, 0]);
  }
}

function elbafLodge(b: Builder, x: number, y: number, z: number, size: number, lowPower: boolean,
  front = -1, roof: MaterialKey = "roof") {
  const depth = size * 1.12, width = size, wall = size * .66;
  const rise = size * .73, span = size * .67;
  b.box("elbafCliff", [x, y + .1 * size, z], [depth * 1.04, size * .2, width * 1.04]);
  b.box("sandLight", [x, y + wall * .54, z], [depth, wall, width]);
  const shape = new THREE.Shape().moveTo(-width / 2, 0).lineTo(width / 2, 0).lineTo(0, rise).closePath();
  const gableDepth = depth - 0.04;
  const gable = new THREE.ExtrudeGeometry(shape, { depth: gableDepth, bevelEnabled: false }).translate(0, 0, -gableDepth / 2);
  b.add(gable, "elbafBark", [x, y + wall, z], [0, Math.PI / 2, 0]);
  const angle = Math.atan2(rise, span);
  for (const side of [-1, 1]) {
    b.box(roof, [x, y + wall + rise * .46, z + side * span / 2],
      [depth * 1.18, size * .07, Math.hypot(rise, span)], [side * angle, 0, 0]);
    for (const t of lowPower ? [.6] : [.28, .53, .78]) {
      b.box(t > .6 ? "leaf" : "wood", [x, y + wall + rise * (1 - t) + size * .025, z + side * span * t],
        [depth * 1.19, size * .046, size * .105], [side * angle, 0, 0]);
    }
  }
  const face = x + front * depth * .5;
  const faceY = y + wall;
  elbafBeam(b, "wood", [face, faceY + rise, z], [face - front * depth, faceY + rise, z], size * .046, 1);
  for (const side of [-1, 1]) {
    elbafBeam(b, "wood", [face + front * .07, faceY - size * .13, z + side * span],
      [face + front * .07, faceY + rise * 1.13, z - side * size * .12], size * .035);
    b.box("wood", [face + front * .025, y + wall * .56, z + side * width * .37], [.14, wall, size * .065]);
    b.box("lamp", [face + front * .045, y + wall * .67, z + side * width * .29], [.1, size * .16, size * .12]);
  }
  b.box("dark", [face + front * .055, y + wall * .3, z], [.16, wall * .54, size * .27]);
  b.box("wood", [face + front * .035, faceY + .05, z], [.18, size * .1, width * 1.09]);
}

function elbafPine(b: Builder, x: number, y: number, z: number, height: number) {
  b.cylinder("elbafBark", [x, y + height * .25, z], height * .045, height * .067, height * .5, 6);
  for (let i = 0; i < 3; i++) {
    const sway = i * height * .027;
    b.cylinder(i === 0 ? "foliageDeep" : "leaf", [x + sway, y + height * (.37 + i * .19), z - sway * .38],
      .05, height * (.25 - i * .052), height * (.48 - i * .065), 7, [.04, .27 * i, -.055]);
  }
}

function elbafTree(b: Builder, x: number, y: number, z: number, size: number, lowPower: boolean) {
  const point = (dx: number, dy: number, dz: number): Point => [x + dx * size, y + dy * size, z + dz * size];
  const lowFork = point(-.65, 10.1, -.28);
  const highFork = point(.1, 20.25, .65);
  elbafBeam(b, "elbafBark", point(.45, -.25, 0), lowFork, 4.25 * size, .65);
  elbafBeam(b, "elbafBark", lowFork, highFork, 2.8 * size, .72);
  elbafBeam(b, "elbafBark", highFork, point(1.1, 31.7, 1.9), 2.04 * size, .39);
  b.sphere("elbafBark", lowFork, 2.79 * size, [1.03, .76, .98], 10);
  b.sphere("elbafBark", highFork, 2.02 * size, [1.02, .84, 1.04], 10);

  for (const [dz, width] of [[-5.8, 1.05], [4.42, .85], [.32, 1.08]]) {
    const root = point(-6.8 + dz * .23, -.28, dz);
    const ridge = point(-4.25, 2.3, dz * .74);
    elbafBeam(b, "elbafBark", point(-1.4, 5.1, dz * .37), ridge, size * 1.56 * width, .7);
    elbafBeam(b, "elbafBark", ridge, root, size * 1.1 * width, .37);
    if (!b.distantLod) {
      b.curve("wood", [root, ridge, point(-3.28, 5.8, dz * .43), point(-2.61, 10.8, dz * .25),
        point(-2.73, 16.9, dz * .25)], size * .24 * width, 10);
    }
  }
  for (const [side, level, reach] of [[-1, 24.7, 7.7], [1, 28.2, 8.6]]) {
    const end = point(-2.35, level, side * reach);
    const elbow = point(-1.4, level - 4.9, side * reach * .54);
    elbafBeam(b, "elbafBark", side < 0 ? lowFork : highFork, elbow, size * 1.72, .58);
    elbafBeam(b, "elbafBark", elbow, end, size * 1.04, .36);
    elbafBeam(b, "elbafBark", elbow, point(-4.82, level, side * reach * .69), size * .69, .31);
  }
  const canopy = (material: MaterialKey, dx: number, dy: number, dz: number, scale: Point) =>
    b.add(new THREE.IcosahedronGeometry(size, b.distantLod ? 0 : 1), material, point(dx, dy, dz),
      [dy * .09, dz * .17, dx * .14], scale);
  canopy("foliageDeep", -.1, 28.9, .8, [6.8, 3.1, 7.5]);
  canopy("leaf", .5, 32.25, .65, [6.55, 3.63, 7.3]);
  canopy("foliageDeep", -2.55, 25.85, -7.15, [4.9, 2.8, 5.75]);
  canopy("leaf", -2.85, 28.3, -7.85, [4.85, 3, 5.94]);
  canopy("foliageDeep", -2.35, 29.1, 7.8, [4.85, 2.9, 5.6]);
  canopy("leaf", -1.9, 32.2, 8.9, [4.8, 3.05, 5.85]);
  canopy("elbafGrass", -.25, 34.35, -1.95, [4.3, 2.6, 4.7]);
  if (!lowPower) {
    canopy("leafLight", -3.2, 30.7, -9.1, [2.65, 1.8, 3.3]);
    canopy("elbafGrass", -2.75, 33.25, 10.2, [3, 1.87, 3.7]);
    canopy("leaf", 2.75, 30.9, 5.85, [3.2, 2.5, 4.15]);
  }
}

function elbafFalls(b: Builder, x: number, z: number, top: number, bottom: number, width: number) {
  const rim: Point[] = [[x + 1.55, top + .2, width * 1.11], [x + .05, top + .13, width * .89],
    [x - 1.12, top - .67, width * .82], [x - 1.54, bottom + .66, width * .69], [x - 1.92, bottom + .06, width]];
  const columns = b.distantLod ? 4 : 6;
  const vertices: number[] = [];
  const point = (row: number, column: number): Point => {
    const [px, y, w] = rim[row];
    const side = column * 2 / columns - 1;
    return [px + side * side * .2 + Math.sin(column * 1.95 + row * .72) * .075,
      y + (column % 3) * .042 * Math.sin(row + 1), z + side * w / 2];
  };
  for (let row = 0; row < rim.length - 1; row++) {
    for (let col = 0; col < columns; col++) {
      const left = point(row, col), right = point(row, col + 1);
      const nextLeft = point(row + 1, col), nextRight = point(row + 1, col + 1);
      vertices.push(...left, ...right, ...nextRight, ...left, ...nextRight, ...nextLeft);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  b.add(geometry, "elbafFalls", [0, 0, 0]);
  if (bottom > 0.1 && bottom < 1.0) {
    b.add(new THREE.CylinderGeometry(.93, 1.1, bottom + .06, 13), "elbafCliff",
      [x - 1.63, bottom / 2, z], [0, -.17, 0], [width * .94, 1, width * .84]);
  }
  b.sphere("water", [x - 1.62, bottom + .025, z], width * .95, [1.02, .041, .83], 12);
  for (const [offset, scale, depth] of [[-.35, .43, .23], [-.13, .33, .54], [.19, .46, .33], [.45, .29, .21]]) {
    b.add(new THREE.IcosahedronGeometry(width * scale, 0), "foam",
      [x - 2.08 - depth, bottom + .135, z + offset * width], [0, offset, 0], [1, .14, .6]);
  }
}

function elbafRiver(b: Builder, lowPower: boolean) {
  const shape = new THREE.Shape().moveTo(-1.9, -.6)
    .bezierCurveTo(-6, -2.2, -8.9, -.63, -13.1, -1.72)
    .bezierCurveTo(-17.4, -3.08, -18.3, -7.87, -21.2, -8.48)
    .bezierCurveTo(-23.73, -9.35, -24.24, -4.6, -22.91, -2.39)
    .bezierCurveTo(-21.75, -.25, -19.54, .52, -16.37, 1.65)
    .bezierCurveTo(-11.15, 3.26, -8.79, 1.77, -6.01, 2.42)
    .bezierCurveTo(-3.72, 2.76, -.3, 3.4, .45, 1.47)
    .quadraticCurveTo(1.37, -.35, -1.9, -.6).closePath();
  const segments = lowPower || b.distantLod ? 5 : 10;
  if (!b.distantLod) {
    const bank = shape.getPoints(segments);
    if (bank[0].equals(bank[bank.length - 1])) bank.pop();
    if (THREE.ShapeUtils.isClockWise(bank)) bank.reverse();
    const shore = bank.map((point, index) => {
      const before = bank[(index + bank.length - 1) % bank.length], after = bank[(index + 1) % bank.length];
      const tangent = after.clone().sub(before).normalize();
      const width = .91 + .21 * Math.sin(point.x * .7 + point.y * 1.2);
      const x = point.x + tangent.y * width, z = -point.y + tangent.x * width;
      const y = sceneryTerrainHeight(6, x + SET_PIECE_OFFSET_X, z) - .065;
      return { water: [point.x, .625, -point.y] as Point, bank: [x, y, z] as Point };
    });
    const vertices: number[] = [];
    for (let i = 0; i < shore.length; i++) {
      const start = shore[i], next = shore[(i + 1) % shore.length];
      vertices.push(...start.water, ...next.bank, ...next.water, ...start.water, ...start.bank, ...next.bank);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    b.add(geometry, "elbafCliff", [0, 0, 0]);
  }
  b.add(new THREE.ShapeGeometry(shape, segments), "water", [0, .627, 0], [-Math.PI / 2, 0, 0]);
  for (const [x, z, size] of [[-21.15, 8.6, 1.9], [-23.65, 5.85, 1.35], [-16.5, 3.72, 1.15], [-14.45, -1.65, 1.4]]) {
    b.add(new THREE.IcosahedronGeometry(size, 0), "rockLight", [x, .38, z],
      [.09 * z, z * .8, -.2], [.91, .44, .6]);
    b.add(new THREE.IcosahedronGeometry(size * .8, 0), "leaf", [x + .07, .72, z - .04],
      [.09 * z, z * .8, -.2], [.9, .18, .6]);
  }
  if (!lowPower) {
    for (const [x, z] of [[-20.1, 6.45], [-17.15, 3.35], [-12.7, .45], [-4.6, -.35]]) {
      b.sphere("foam", [x, .63, z], .76, [1.27, .034, .16], 8);
    }
  }
}

function elbafStoneBridge(b: Builder, x: number, z: number, deck: number, span: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-span, 0);
  shape.lineTo(-span, deck);
  shape.quadraticCurveTo(0, deck + 2.9, span, deck);
  shape.lineTo(span, 0);
  shape.lineTo(span * .78, 0);
  shape.bezierCurveTo(span * .78, deck * 1.06, -span * .78, deck * 1.06, -span * .78, 0);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 2.9, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -1.45);
  b.add(geometry, "elbafCliff", [x, 0, z], [0, Math.PI / 2, 0]);
  const height = (fraction: number) => deck + 1.45 * (1 - fraction * fraction);
  for (const side of [-1, 1]) {
    const edge = x + side * 1.42;
    b.curve("sandstone", [-1, -.5, 0, .5, 1].map(t => [edge, height(t) + .16, z + t * span]), .13, 12);
    b.curve("wood", [-1, -.5, 0, .5, 1].map(t => [edge, height(t) + .82, z + t * span]), .071, 12);
    for (const t of [-1, -.75, -.5, -.25, 0, .25, .5, .75, 1]) {
      b.box("sandLight", [edge, height(t) + .41, z + t * span], [.18, .74, .19]);
    }
  }
}

function ropeBridge(b: Builder, x: number, z1: number, z2: number, startY: number, endY: number, lowPower: boolean) {
  const floor = (t: number) => THREE.MathUtils.lerp(startY, endY, t) - Math.sin(t * Math.PI) * 1.2;
  const boards = lowPower ? 10 : 16;
  const spacing = (z2 - z1) / boards;
  for (let i = 0; i < boards; i++) {
    const t = (i + .5) / boards;
    const rise = floor((i + 1) / boards) - floor(i / boards);
    b.box("elbafBark", [x, floor(t), THREE.MathUtils.lerp(z1, z2, t)],
      [1.53, .17, Math.hypot(spacing, rise) * .98], [-Math.atan2(rise, spacing), 0, 0]);
  }
  for (const side of [-1, 1]) {
    const edge = x + side * .76;
    b.curve("wood", [0, .25, .5, .75, 1].map(t => [edge, floor(t) - .06, THREE.MathUtils.lerp(z1, z2, t)]), .077, 12);
    b.curve("wood", [0, .25, .5, .75, 1].map(t => [edge, floor(t) + 1, THREE.MathUtils.lerp(z1, z2, t)]), .073, 12);
    for (const t of [0, .25, .5, .75, 1]) {
      const endPost = t === 0 || t === 1;
      b.box("wood", [edge, floor(t) + (endPost ? .39 : .52), THREE.MathUtils.lerp(z1, z2, t)],
        [endPost ? .24 : .13, endPost ? 1.36 : 1.1, endPost ? .26 : .14]);
    }
  }
}

function elbafFootbridge(b: Builder, x: number, lowPower: boolean) {
  const startZ = -4.88, endZ = 9.94;
  const startY = sampleMaxTerrainHeight(6, x - 1.4, x + 1.4, startZ - .5, startZ + .5) + .17;
  const endY = sampleMaxTerrainHeight(6, x - 1.4, x + 1.4, endZ - .5, endZ + .5) + .17;
  for (const [end, deck] of [[startZ, startY], [endZ, endY]]) {
    const foundation = -.12;
    b.box("elbafCliff", [x, (deck + foundation) / 2, end], [2.91, deck - foundation, .77]);
  }
  const height = (t: number) => THREE.MathUtils.lerp(startY, endY, t) + Math.sin(t * Math.PI) * .88;
  const z = (t: number) => THREE.MathUtils.lerp(startZ, endZ, t);
  const planks = b.distantLod ? 8 : lowPower ? 13 : 20;
  for (let i = 0; i < planks; i++) {
    const t = (i + .5) / planks;
    const rise = height((i + 1) / planks) - height(i / planks);
    const span = (endZ - startZ) / planks;
    b.box(i % 4 === 2 ? "wood" : "elbafBark", [x, height(t), z(t)],
      [2.83, .14, Math.hypot(rise, span) * .98], [-Math.atan2(rise, span), 0, 0]);
  }
  if (b.distantLod) return;
  for (const side of [-1, 1]) {
    const edge = x + side * 1.31;
    b.curve("wood", [0, .25, .5, .75, 1].map(t => [edge, height(t) + .77, z(t)]), .081, 10);
    for (const t of [0, .24, .5, .76, 1]) {
      b.box("wood", [edge, height(t) + .2, z(t)], [.17, 1.1, .17]);
    }
  }
}

function elbafCastle(b: Builder, x: number, y: number, z: number, lowPower: boolean) {
  b.box("elbafCliff", [x, y + .24, z], [6.36, .51, 8.44]);
  b.box("castle", [x, y + 2.05, z], [5.65, 4.1, 7.9]);
  b.box("rockLight", [x, y + 3.92, z], [5.92, .42, 8.13]);
  b.box("cream", [x, y + 4.25, z], [6.2, .28, 8.33]);
  arch(b, x - 2.96, y + .12, z, 1.82, 2.8, "rockLight");
  for (const side of [-1, 1]) {
    b.cylinder("rockLight", [x - 3.02, y + 1.64, z + side * 1.16], .26, .36, 3.34, 8);
    b.box("cream", [x - 3.08, y + 3.35, z + side * 1.16], [.73, .22, .62]);
  }
  if (!lowPower) {
    // Fenêtres lumineuses et boucliers nordiques dorés sur la façade d'Aurust Castle.
    for (const fz of [-2.4, 2.4]) {
      b.box("lamp", [x - 2.86, y + 2.35, z + fz], [.08, 1.15, .62]);
      b.cylinder("gold", [x - 2.9, y + 4.15, z + fz], .42, .42, .12, 10, [0, 0, Math.PI / 2]);
    }
  }
  for (const [dx, dz, h, radius] of [[-.6, -2.88, 9.8, 1.51], [-.3, 2.6, 7.3, 1.19], [2.05, .25, 12.55, 1.13]]) {
    const tx = x + dx, tz = z + dz;
    b.cylinder("castle", [tx, y + h / 2, tz], radius * .92, radius, h, 12);
    b.cylinder("rockLight", [tx, y + h * .62, tz], radius, radius, .22, 12);
    b.cylinder("cream", [tx, y + h, tz], radius * 1.10, radius, .45, 12);
    b.cylinder("wood", [tx, y + h + .29, tz], radius * .94, radius * 1.22, .32, 12);
    b.cylinder("roof", [tx, y + h + 1.29, tz], radius * .44, radius * 1.18, 1.88, 12);
    b.cylinder("roof", [tx, y + h + 2.66, tz], 0, radius * .46, 1.16, 12);
    b.sphere("gold", [tx, y + h + 3.25, tz], .2);
    arch(b, tx - radius * .98, y + h * .61, tz, .36, .93, "castle");
    if (!lowPower) {
      b.box("lamp", [tx - radius * 1.0, y + h * .64, tz], [.06, .72, .3]);
      b.cylinder("gold", [tx, y + h + 3.9, tz], .04, .05, 1.4, 6);
      b.box("vermilion", [tx, y + h + 4.25, tz - .55], [.08, .55, 1.1]);
    }
  }
  const blocks = lowPower ? 5 : 8;
  for (let i = 0; i < blocks; i++) {
    b.box("castle", [x - 2.72, y + 4.54, z - 3.62 + i * 7.24 / (blocks - 1)], [.36, .55, .46]);
  }
}

function elbafColossalSword(b: Builder, x: number, y: number, z: number, lowPower: boolean) {
  // Chapitre 1130 : épée inclinée, enfouie dans la terrasse, avec une garde droite à médaillon spiralé.
  const rotation: Point = [0.08, 1.22, -0.46];
  const euler = new THREE.Euler(...rotation);
  const at = (u: number, v: number, w = 0): Point => {
    const point = new THREE.Vector3(u, v, w).applyEuler(euler);
    return [x + point.x, y + point.y, z + point.z];
  };
  const guardY = 9.2;
  const segments = lowPower ? 8 : 14;
  const blade = new THREE.Shape().moveTo(-.33, -1.65)
    .lineTo(-.96, 7.98).lineTo(-1.07, guardY).lineTo(1.07, guardY)
    .lineTo(.96, 7.98).lineTo(.33, -1.65).closePath();
  const bladeGeometry = new THREE.ExtrudeGeometry(blade, {
    depth: .39, bevelEnabled: true, bevelSize: .14, bevelThickness: .14, bevelSegments: 1,
  }).translate(0, 0, -.195);
  b.add(bladeGeometry, "metal", at(0, 0), rotation);
  for (const face of [-1, 1]) {
    b.box("rockLight", at(0, 4.7, face * .20), [.29, 8.6, .07], rotation);
  }

  const guard = new THREE.Shape().moveTo(-4.42, -.34).lineTo(-2.16, -.43)
    .lineTo(-1.22, -.68).lineTo(1.22, -.68).lineTo(2.16, -.43).lineTo(4.42, -.34)
    .lineTo(4.42, .34).lineTo(2.16, .43).lineTo(1.22, .62).lineTo(-1.22, .62)
    .lineTo(-2.16, .43).lineTo(-4.42, .34).closePath();
  const guardGeometry = new THREE.ExtrudeGeometry(guard, {
    depth: .7, bevelEnabled: true, bevelSize: .13, bevelThickness: .14, bevelSegments: 1,
  }).translate(0, 0, -.35);
  b.add(guardGeometry, "oldGold", at(0, guardY), rotation);

  const alongGuard = new THREE.Euler(...rotation);
  const guardAxis = new THREE.Quaternion().setFromEuler(alongGuard)
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2));
  alongGuard.setFromQuaternion(guardAxis);
  for (const side of [-1, 1]) {
    b.cylinder("gold", at(side * 4.14, guardY), .53, .53, .22, segments, [alongGuard.x, alongGuard.y, alongGuard.z]);
    b.add(new THREE.IcosahedronGeometry(.63, lowPower ? 0 : 1), "oldGold", at(side * 4.62, guardY), rotation, [.84, 1, .95]);
    if (!lowPower) {
      for (const distance of [2.4, 3.14]) {
        b.box("gold", at(side * distance, guardY, -.49), [.19, .45, .11],
          [rotation[0], rotation[1], rotation[2] + side * .25]);
      }
    }
  }
  // Le disque et sa spirale se lisent depuis les deux faces de la garde.
  b.add(new THREE.SphereGeometry(1.28, segments, lowPower ? 6 : 8), "oldGold", at(0, guardY), rotation, [1, 1, .48]);
  for (const face of [-1, 1]) {
    b.ring("gold", at(0, guardY, face * .50), .94, .13, rotation);
    const spiral = Array.from({ length: 10 }, (_, i): Point => {
      const t = i / 9;
      const a = face * (t * Math.PI * 2.45 + .4);
      const r = .12 + .58 * t;
      return at(Math.cos(a) * r, guardY + Math.sin(a) * r, face * (.642 - r * .12));
    });
    b.curve("gold", spiral, .094, lowPower ? 9 : 15);
  }

  b.cylinder("wood", at(0, 12.35), .61, .85, 5.65, segments, rotation);
  for (const level of [9.97, 11.02, 12.14, 13.26, 14.45]) {
    const radius = .86 - (level - 9.97) * .045;
    b.cylinder("oldGold", at(0, level), radius, radius, .24, segments, rotation);
  }
  b.cylinder("oldGold", at(0, 15.18), .89, .58, .54, segments, rotation);
  b.ring("oldGold", at(0, 15.92), .76, .23, rotation);
  b.add(new THREE.IcosahedronGeometry(.29, lowPower ? 0 : 1), "rockLight", at(0, 15.92), rotation);
}

function elbafRainbow(b: Builder, lowPower: boolean) {
  const colors = ["#f26e64", "#ffa162", "#ffe581", "#bce381", "#83d8ec", "#8da7ed", "#c29ce3"];
  const positions: number[] = [], tints: number[] = [];
  const segments = lowPower ? 20 : 32;
  for (const [band, color] of colors.entries()) {
    const tint = new THREE.Color(color);
    const point = (segment: number, edge: number): Point => {
      const angle = segment * Math.PI / segments;
      const offset = (band + edge) * .34;
      const rise = Math.sin(angle);
      // Bring the feet down into the island while keeping the arch behind the peaks.
      return [6.4 + 6.5 * rise, -.22 + rise * (31.22 - offset), -.8 + Math.cos(angle) * (25.8 - offset)];
    };
    for (let segment = 0; segment < segments; segment++) {
      const a = point(segment, 0), b = point(segment, 1), c = point(segment + 1, 1), d = point(segment + 1, 0);
      positions.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) tints.push(tint.r, tint.g, tint.b);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(tints, 3));
  geometry.computeVertexNormals();
  b.add(geometry, "elbafRainbow", [0, 0, 0]);
}

function elbaf(b: Builder, lowPower: boolean) {
  // Deux falaises en terrasses encadrent le passage et la grande arche de pierre.
  elbafTerrace(b, -5.2, -20.6, -.2, 7, 9.2, 11.7, lowPower);
  elbafTerrace(b, 1.2, -23.3, -.65, 14.5, 5.8, 7.9, lowPower);
  elbafTerrace(b, -5.2, 15.6, -.2, 6.6, 9.2, 11.4, lowPower);
  elbafTerrace(b, 4.1, 18.3, -.65, 12.5, 6.5, 7.9, lowPower);
  elbafTerrace(b, -10.9, -33.4, -.2, 4.9, 5.3, 5.4, lowPower);
  elbafTerrace(b, 5.2, -1, -.2, 9.75, 5.8, 9, lowPower);

  elbafFalls(b, -14.16, -23.8, 7.05, .28, 4.05);
  elbafFalls(b, -15.7, -33.4, 5, .28, 3.1);
  elbafFalls(b, -13.78, 12, 6.68, .26, 3.65);
  elbafFalls(b, -4.39, -26.5, 14.54, 6.93, 2.35);
  elbafFalls(b, -.15, -.15, 9.82, .65, 4.4);
  elbafRiver(b, lowPower);
  elbafStoneBridge(b, -9.7, -2.2, 5.85, 9.4);

  elbafTree(b, 8.1, 12, 17.6, 1, lowPower);
  elbafTree(b, 4.65, 14.51, -23.3, .65, lowPower);
  elbafCastle(b, -.1, 14.62, -24.5, lowPower);
  elbafColossalSword(b, 5.4, 9.75, -1.5, lowPower);
  elbafRainbow(b, lowPower);
  ropeBridge(b, 1.35, -19.2, 13.8, 14.65, 12.7, lowPower);
  for (const [z, y] of [[-37.5, 20], [34.4, 19.1]]) {
    b.sphere("cloudShade", [14.6, y, z], 3.8, [1.15, .49, 1.5]);
    b.sphere("cloud", [13.8, y + 1.1, z + 1.2], 3.65, [1, .67, 1.24]);
    b.sphere("cloud", [13.5, y + .1, z - 3], 2.25, [1.04, .7, 1.2]);
  }

  const houses: [x: number, y: number, z: number, width: number, roof?: MaterialKey][] = [
    [-7.9, 7.16, -15.1, 3.3, "roof"], [-5.1, 7.12, -20, 3.75, "jadeRoof"], [-9.8, 7.16, -26.7, 2.8],
    [-11.6, 5.05, -34.5, 2.78, "roof"], [-7.9, 6.76, 9.2, 3.2, "roof"], [-9.8, 6.78, 19.4, 4.35, "roof"],
    [2.15, 12.65, 18.1, 4.25, "jadeRoof"], [-2.2, 6.75, 15.2, 2.85, "roof"], [3, 9.95, 2.75, 3.45, "roof"],
  ];
  for (const [x, y, z, width, roof] of houses) elbafLodge(b, x, y, z, width, lowPower, -1, roof);
  // Un second chalet repose sur un épaulement du tronc principal.
  elbafBeam(b, "elbafBark", [8, 16.4, 18], [4, 20.1, 24.6], 1.17, .53);
  b.box("elbafBark", [4.8, 20.1, 24.3], [3.95, .53, 4]);
  elbafLodge(b, 4.8, 20.36, 24.3, 2.8, lowPower, -1, "roof");
  for (const [x, y, z, height] of [[-5.1, 7.13, -11.2, 3.9], [-9.8, 6.73, 8.5, 3.8], [-4.9, 6.73, 24.1, 4.45],
    [-.95, 14.63, -28.3, 3.65], [5, 9.88, 5.4, 4.22], [1.4, 12.63, 23.4, 3.7]]) {
    elbafPine(b, x, y, z, height);
  }
  if (!lowPower) {
    for (let i = 0; i < 7; i++) {
      const height = .31 + i * .81;
      b.box(i % 3 ? "sandLight" : "sandstone", [-7.7 + i * .87, 6.6 + height / 2, 13.8], [.9, height, 2.3]);
    }
  }
}

function worldGovEmblem(b: Builder, x: number, y: number, z: number, scale: number, rotY = 0) {
  const s = scale;
  const sin = Math.sin(rotY), cos = Math.cos(rotY);
  b.box("gold", [x, y, z], [0.12 * s, 0.16 * s, 1.9 * s], [0, rotY, 0]);
  b.box("gold", [x, y, z], [0.12 * s, 1.35 * s, 0.16 * s], [0, rotY, 0]);
  for (const [dy, dz] of [[0, 0], [0.64 * s, 0], [-0.64 * s, 0], [0, 0.92 * s], [0, -0.92 * s]]) {
    b.sphere("gold", [x + dz * sin, y + dy, z + dz * cos], 0.19 * s);
  }
}

function eniesOceanBand(b: Builder, centerX: number, rings: Array<[radius: number, y: number, material: MaterialKey]>, lowPower: boolean) {
  const count = b.distantLod ? 22 : lowPower ? 34 : 56;
  const at = (angle: number, r: number, y: number): Point => {
    const edge = r + Math.sin(angle * 4 + 0.9) * 0.19 + Math.sin(angle * 11) * 0.07;
    return [centerX + Math.cos(angle) * edge, y + Math.sin(angle * 9) * 0.045, Math.sin(angle) * edge];
  };
  for (let ring = 1; ring < rings.length; ring++) {
    const [innerR, innerY] = rings[ring - 1], [outerR, outerY, material] = rings[ring];
    const vertices: number[] = [];
    for (let i = 0; i < count; i++) {
      const start = i / count * Math.PI * 2, end = ((i + 1) % count) / count * Math.PI * 2;
      const a = at(start, innerR, innerY), d = at(start, outerR, outerY);
      const c = at(end, outerR, outerY), e = at(end, innerR, innerY);
      vertices.push(...a, ...e, ...c, ...a, ...c, ...d);
    }
    const band = new THREE.BufferGeometry();
    band.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    b.add(band, material, [0, 0, 0]);
  }
}

function eniesCypress(b: Builder, x: number, y: number, z: number, height: number) {
  b.cylinder("wood", [x, y + height * 0.19, z], 0.11, 0.19, height * 0.42, 6);
  b.sphere("foliageDeep", [x, y + height * 0.56, z], 1, [height * 0.14, height * 0.39, height * 0.14], 8);
  b.sphere("leaf", [x - height * 0.045, y + height * 0.65, z], 1, [height * 0.095, height * 0.28, height * 0.12], 7);
}

function eniesLobby(b: Builder, lowPower: boolean) {
  // ENIES LOBBY — L'Île Judiciaire en plein après-midi perpétuel, suspendue au-dessus d'un gouffre océanique sans fond.
  // Palette canonique One Piece :
  // - Abîme circulaire noir profond + rideau de cascades turquoise/écume à 360°
  // - Îlot rocheux en surplomb (falaise chaude + herbe verte ensoleillée)
  // - Ville basse en terre cuite / brique rouge + Palais & Tour de la Justice en marbre blanc, toits vert jade et or
  // - Pont de l'Hésitation derrière la Tour de la Justice menant aux gigantesques Portes de la Justice blanches et acier.

  const chasmX = -2.0;

  // La crête d'écume et la paroi inclinée dégagent une vraie différence de hauteur à l'intérieur du cercle.
  b.cylinder("abyss", [chasmX, 0.24, 0], 12.57, 12.57, 0.36, lowPower ? 28 : 42);
  eniesOceanBand(b, chasmX, [
    [12.13, 0.41, "abyss"], [12.72, 0.54, "turquoise"], [13.34, 1.59, "water"], [13.69, 1.77, "foam"],
    [14.03, 1.69, "foam"], [14.35, 1.60, "water"], [15.16, 0.94, "water"], [15.93, 0.52, "turquoise"],
    [16.43, 0.32, "water"], [16.64, 0.26, "foam"],
  ], lowPower);
  const cascadeCount = lowPower ? 12 : 22;
  for (let i = 0; i < cascadeCount; i++) {
    const a = (i / cascadeCount) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const radius = 13.69 + Math.sin(a * 4 + 0.9) * 0.19;
    coastalCascade(b, chasmX, 0, a, radius + 0.01, radius - 1.51, 1.82, 0.51, i % 3 === 0 ? 1.85 : 1.22, lowPower);
    if (!lowPower) {
      if (i % 2 === 0) {
        b.sphere("foam", [chasmX + ca * (radius - 1.4), 0.52, sa * (radius - 1.4)], 0.65, [1.32, 0.25, 1.5], 8);
      }
      const tangent: Point = [-sa, 0, ca];
      const outerRadius = 15.18 + Math.sin(a * 4 + 0.9) * 0.19;
      const x = chasmX + ca * outerRadius, z = sa * outerRadius;
      b.curve("foam", [[x - tangent[0] * 0.55, 1.0, z - tangent[2] * 0.55], [x, 1.04, z],
        [x + tangent[0] * 0.79, 0.98, z + tangent[2] * 0.79]], 0.045, 4);
    }
  }

  // 2. L'Île suspendue en surplomb au-dessus du gouffre : pilier rocheux effilé vers le bas + plateau herbeux vert.
  // Pilier central s'enfonçant dans le vide noir (forme caractéristique en champignon/éperon rocheux).
  erodedRockLayers(b, -5.8, 0, 1.01, [
    [0.37, 2.67, "elbafCliff"], [1.24, 3.18, "rock"], [2.67, 4.91, "elbafCliff"],
    [3.18, 5.57, "sandstone"], [3.91, 6.77, "elbafCliff"], [4.16, 6.66, "elbafGrass"],
  ], lowPower);
  erodedRockLayers(b, 0.8, 0, 1.28, [
    [0.25, 1.22, "rock"], [1.61, 2.34, "elbafCliff"], [2.39, 3.18, "sandstone"],
    [3.56, 3.9, "elbafCliff"], [3.95, 4.08, "leaf"],
  ], lowPower);

  // Passerelle d'accès reliant le bord ouest du gouffre (côté bus) à l'île suspendue.
  b.box("snow", [-13.6, 3.75, 0], [5.8, 0.55, 3.8]);
  b.box("castle", [-17.15, 2.0, 0], [2.35, 4.0, 4.4]);
  for (const side of [-1, 1]) {
    b.box("cream", [-13.6, 4.25, side * 1.75], [5.8, 0.48, 0.24]);
    b.box("jadeRoof", [-13.6, 4.49, side * 1.75], [5.84, 0.09, 0.29]);
    b.box("castle", [-17.14, 4.07, side * 1.8], [2.4, 0.51, 0.27]);
    b.cylinder("snow", [-15.93, 2.25, side * 1.38], 0.33, 0.41, 3.4, 8);
  }
  for (let step = 0; step < (lowPower ? 8 : 13); step++) {
    const count = lowPower ? 8 : 13;
    const depth = 4.8 / count;
    const top = 0.2 + 3.67 * (step + 1) / count;
    b.box(step % 2 ? "castle" : "cream", [-23.08 + (step + 0.5) * depth, top / 2, 0], [depth, top, 3.47]);
  }

  // 3. Quartier en terre cuite / brique rouge + Porte Principale sur l'avant de l'île suspendue (x = -11 .. -8).
  const clayHouses: Array<[number, number, number, number, MaterialKey]> = [
    [-10.2, -4.4, 2.3, 2.8, "coral"],
    [-10.2, 4.4, 2.3, 2.8, "coral"],
    [-7.8, -5.2, 2.5, 3.4, "sandstone"],
    [-7.8, 5.2, 2.5, 3.4, "sandstone"],
  ];
  for (const [hx, hz, hw, hh, mat] of clayHouses) {
    b.box(mat, [hx, 4.15 + hh / 2, hz], [hw, hh, hw * 0.9]);
    b.roof("roof", [hx, 4.15 + hh, hz], hw + 0.45, hw * 0.9 + 0.45, 0.9);
    if (!lowPower) {
      b.box("lamp", [hx - hw / 2 - 0.04, 4.15 + hh * 0.55, hz], [0.06, 0.75, 0.55]);
    }
  }
  for (const [x, z, height] of [[-8.3, -3.58, 2.4], [-8.28, 3.57, 2.4], [-6.6, -5.67, 2.0], [-6.61, 5.6, 2.08]]) {
    eniesCypress(b, x, 4.1, z, height);
  }
  // Grande Porte d'Entrée blanche et jade devant le Tribunal.
  for (const side of [-1, 1]) {
    b.box("snow", [-11.2, 5.8, side * 1.9], [1.1, 3.4, 1.1]);
    b.roof("jadeRoof", [-11.2, 7.5, side * 1.9], 1.55, 1.55, 0.85);
  }
  b.box("snow", [-11.2, 7.1, 0], [0.95, 0.9, 3.8]);
  b.box("jadeRoof", [-11.2, 7.7, 0], [1.15, 0.36, 4.2]);

  // 4. Le Grand Tribunal (Courthouse) en marbre blanc, toit vert jade et or, sur l'île suspendue (x = -6.2).
  b.box("snow", [-6.2, 6.9, 0], [5.4, 5.5, 8.6]);
  b.box("castle", [-8.87, 6.63, 0], [0.17, 4.37, 7.64]);
  b.box("snow", [-9.12, 4.33, 0], [0.64, 0.33, 7.68]);
  b.box("cream", [-9.12, 9.05, 0], [0.73, 0.35, 7.82]);
  b.box("cream", [-6.2, 9.75, 0], [5.9, 0.42, 9.1]);
  b.roof("jadeRoof", [-6.2, 9.96, 0], 6.4, 9.6, 2.2);
  // Colonnade blanche face au bus (-X) + emblème doré à 5 points.
  for (const cz of [-3.4, -1.7, 1.7, 3.4]) {
    b.cylinder("snow", [-9.16, 6.75, cz], 0.22, 0.28, 4.53, 8);
    b.box("cream", [-9.16, 4.60, cz], [0.64, 0.22, 0.64]);
    b.box("cream", [-9.16, 8.96, cz], [0.59, 0.20, 0.59]);
  }
  arch(b, -9.02, 4.38, 0, 1.9, 3.4, "snow");
  b.box("jadeRoof", [-8.99, 8.22, 0], [0.2, 1.07, 2.38]);
  worldGovEmblem(b, -9.12, 8.22, 0, 0.72);
  if (!lowPower) {
    for (const fz of [-2.55, 2.55]) {
      arch(b, -9.03, 5.3, fz, .54, 2.38, "snow");
      b.box("lamp", [-9.1, 6.36, fz], [0.06, 1.17, 0.39]);
    }
  }

  // Pont-levis au-dessus du vide entre le Tribunal et la Tour de la Justice.
  b.box("wood", [-2.6, 4.25, 0], [2.4, 0.36, 3.2]);
  for (const side of [-1, 1]) b.box("snow", [-2.6, 4.68, side * 1.5], [2.4, 0.45, 0.18]);

  // 5. La Tour de la Justice (QG du CP9) — marbre blanc éclatant, toits vert jade, coupole et tours jumelles (x = 0.8).
  const tx = 0.8;
  b.box("snow", [tx, 9.2, 0], [5.4, 10.6, 9.8]);
  b.box("castle", [tx - 2.72, 9.02, 0], [0.22, 9.0, 8.77]);
  for (const y of [5.43, 9.18, 12.03, 14.29]) b.box("cream", [tx - 2.83, y, 0], [0.44, 0.14, 9.22]);
  b.box("cream", [tx, 14.65, 0], [6.0, 0.55, 10.4]);
  b.roof("jadeRoof", [tx, 14.95, 0], 6.5, 10.9, 2.4);
  // Coupole blanche & jade couronnant la Tour de la Justice.
  b.cylinder("snow", [tx, 17.85, 0], 2.0, 2.25, 1.5, 14);
  b.dome("jadeRoof", [tx, 18.6, 0], 2.08, [1, 1.15, 1]);
  b.cylinder("gold", [tx, 21.65, 0], 0, 0.14, 1.4, 8);

  // Colonnade & grand fronton de la Tour de la Justice face au Tribunal (-X).
  for (const cz of [-4.2, -2.5, 2.5, 4.2]) {
    b.cylinder("snow", [tx - 2.85, 9.2, cz], 0.28, 0.34, 10.0, 8);
  }
  b.box("jadeRoof", [tx - 2.78, 12.6, 0], [0.22, 1.8, 3.8]);
  worldGovEmblem(b, tx - 2.94, 12.6, 0, 0.98);
  if (!lowPower) {
    for (const fy of [6.8, 10.2]) {
      for (const fz of [-3.3, 3.3]) b.box("lamp", [tx - 2.74, fy, fz], [0.06, 1.25, 0.65]);
    }
  }

  // Tours de garde jumelles blanches à toits vert jade + Drapeau du Gouvernement Mondial.
  for (const side of [-1, 1]) {
    const tz = side * 6.5;
    b.cylinder("elbafCliff", [tx, 1.9, tz], 2.1, 1.1, 3.6, 10);
    b.box("snow", [tx, 11.4, tz], [3.6, 15.2, 3.6]);
    b.box("castle", [tx - 1.82, 11.91, tz], [0.13, 12.61, 2.85]);
    for (const edge of [-1, 1]) b.box("snow", [tx - 1.93, 11.47, tz + edge * 1.2], [0.24, 14.82, 0.22]);
    for (const y of [5.58, 9.04, 13.52, 18.37]) b.box("cream", [tx, y, tz], [3.84, 0.16, 3.83]);
    b.box("cream", [tx, 19.15, tz], [4.1, 0.42, 4.1]);
    b.roof("jadeRoof", [tx, 19.36, tz], 4.5, 4.5, 2.4);
    arch(b, tx - 1.92, 13.88, tz, 0.67, 1.55, "snow");
    arch(b, tx - 1.92, 10.16, tz, 0.58, 1.28, "snow");
    if (!lowPower) {
      b.box("lamp", [tx - 1.99, 14.42, tz], [0.06, 0.81, 0.41]);
      b.box("lamp", [tx - 1.99, 10.61, tz], [0.06, 0.73, 0.36]);
      b.sphere("gold", [tx, 21.95, tz], 0.25, [1, 1, 1], 8);
    }
  }
  // Mât et célèbre drapeau blanc du Gouvernement Mondial flottant sur la tour nord.
  if (!lowPower) {
    b.cylinder("gold", [tx - 1.2, 21.8, -6.5], 0.06, 0.09, 4.8, 6);
    b.box("snow", [tx - 1.2, 23.1, -8.0], [0.12, 1.85, 2.9]);
    worldGovEmblem(b, tx - 1.28, 23.1, -8.0, 0.62);
  }

  // 6. Le Pont de l'Hésitation (DERRIÈRE la Tour de la Justice, tendu au-dessus du gouffre vers les Portes de la Justice).
  b.box("snow", [6.1, 4.35, 0], [6.4, 0.65, 3.6]);
  for (const side of [-1, 1]) {
    b.box("cream", [6.1, 4.88, side * 1.68], [6.4, 0.46, 0.24]);
  }
  for (const px of [4.6, 7.6]) {
    for (const pz of [-1.45, 1.45]) b.cylinder("snow", [px, 2.2, pz], 0.34, 0.44, 4.3, 8);
  }

  // Les deux vantaux s'écartent sur le courant et encadrent la silhouette du palais.
  b.sphere("foam", [10.6, 0.6, 0], 2.0, [1.7, 0.38, 2.4]);
  for (const side of [-1, 1]) {
    const gz = side * 10.35;
    const tilt = side * -0.28;
    const sinT = Math.sin(tilt), cosT = Math.cos(tilt);
    const at = (x: number, y: number, z: number): Point => [10.25 + x * cosT + z * sinT, y, gz - x * sinT + z * cosT];
    const rotation: Point = [0, tilt, 0];
    b.box("castle", at(0, 16.4, 0), [2.3, 32.5, 9.58], rotation);
    b.box("snow", at(-1.11, 16.5, 0), [0.26, 30.9, 8.62], rotation);
    b.box("rockLight", at(0, 17.12, side * 4.79), [3.5, 34.0, 1.62], rotation);
    b.box("cream", at(0, 16.16, -side * 4.45), [3.02, 32.0, 1.02], rotation);
    b.box("jadeRoof", at(-1.32, 27.1, 0), [0.23, 3.5, 5.53], rotation);
    const emblem = at(-1.49, 27.1, 0);
    worldGovEmblem(b, ...emblem, 1.43, tilt);
    b.box("snow", at(0, 33.19, 0), [3.25, 0.92, 10.42], rotation);
    b.box("jadeRoof", at(0, 33.83, 0), [3.0, 0.44, 9.95], rotation);
    b.roof("jadeRoof", at(0, 34.12, side * 4.65), 4.1, 3.75, 1.48);
    b.cylinder("gold", at(0, 36.11, side * 4.65), 0, 0.36, 1.3, 8);
    for (const rail of [-2.85, 0, 2.85]) b.box("rockLight", at(-1.28, 16.29, rail), [0.22, 28.7, 0.45], rotation);
    for (const h of [4.35, 10.21, 16.82, 23.12, 31.12]) {
      b.box("rockLight", at(-1.37, h, 0), [0.34, 0.48, 9.19], rotation);
      if (!lowPower) {
        for (const rivet of [-3.65, -2.25, 0, 2.25, 3.65]) b.sphere("metal", at(-1.55, h, rivet), 0.14, [0.42, 1, 1], 6);
      }
    }
    b.box("rock", at(0, 0.39, side * 4.77), [3.95, 1.04, 2.12], rotation);
  }
}

const CORVO_CANOPY = ["foliageDeep", "leaf", "corvoMoss"] as const;
const CORVO_BRIDGE = { x: -5.4, northZ: -10.6, southZ: 8.2, northY: 8.45, southY: 7.65, sag: 2.15 };

function corvoBridgeDeck(t: number) {
  return THREE.MathUtils.lerp(CORVO_BRIDGE.northY, CORVO_BRIDGE.southY, t)
    - Math.sin(t * Math.PI) * CORVO_BRIDGE.sag;
}

function corvoGround(ax: number, az: number): number {
  return sceneryTerrainHeight(8, ax + SET_PIECE_OFFSET_X, az);
}

function corvoGauss(ax: number, az: number, cx: number, cz: number, rx: number, rz: number): number {
  const dx = (ax - cx) / rx;
  const dz = (az - cz) / rz;
  return Math.exp(-(dx * dx + dz * dz));
}

/** Continuous forested mountain, low lodge clearing, rocky ravine, and headland shelves for Mont Corvo. */
function corvoSurfaceY(ax: number, az: number): number {
  const ground = corvoGround(ax, az);
  const envX = THREE.MathUtils.smoothstep(ax, -17.5, -13.2) * (1 - THREE.MathUtils.smoothstep(ax, 10.6, 14.0));
  const envZ = THREE.MathUtils.smoothstep(az, -39.0, -31.5) * (1 - THREE.MathUtils.smoothstep(az, 30.5, 37.0));
  const env = envX * envZ;
  if (env <= 0.001) return ground;

  // Continuous mountain massif behind and around the ravine & clearing.
  const northPeak = 16.4 * corvoGauss(ax, az, 6.2, -25.8, 10.8, 12.8);
  const midSpine = 12.8 * corvoGauss(ax, az, 8.2, -1.2, 7.6, 17.0);
  const southPeak = 14.2 * corvoGauss(ax, az, 5.8, 20.6, 9.8, 12.8);
  const southBerm = 7.4 * corvoGauss(ax, az, -4.6, 30.4, 9.2, 6.8);
  const northKnoll = 8.9 * corvoGauss(ax, az, -1.8, -19.2, 8.8, 10.2);
  const northSpur = 8.1 * corvoGauss(ax, az, -5.4, -11.2, 6.0, 4.6);
  const southSpur = 7.3 * corvoGauss(ax, az, -5.4, 8.6, 5.8, 4.4);
  const ripple = (Math.sin(ax * .31 + az * .19) * .52 + Math.cos(az * .37 - ax * .23) * .36) * env;

  let relief = Math.max(northPeak, midSpine, southPeak, southBerm, northKnoll, northSpur, southSpur)
    + (northPeak + midSpine + southPeak) * .09 + ripple * .58;

  // Deep rocky ravine slicing from the mountain saddle out toward the road.
  const ravineCenter = -1.2 + Math.max(0, ax + 5.5) * .12;
  const ravineHalf = 6.9;
  const ravineReach = 1 - THREE.MathUtils.smoothstep(ax, 1.4, 7.4);
  const ravineMask = (1 - THREE.MathUtils.smoothstep(Math.abs(az - ravineCenter), 4.2, ravineHalf)) * ravineReach;
  const ravineFloor = Math.max(.42, 1.68 + Math.max(0, ax + 6) * .16 - ground + Math.sin(ax * .48 + az * .65) * .15);
  relief = THREE.MathUtils.lerp(relief, ravineFloor, ravineMask);

  // Low lush clearing bowl nestled at the foot of the south hillside for Dadan's bandit lodge.
  const dLodge = Math.hypot((ax + 9.2) / 5.4, (az - 18.8) / 8.2);
  const lodgeMask = 1 - THREE.MathUtils.smoothstep(dLodge, .76, 1.16);
  const lodgeRelief = Math.max(.45, 1.95 - ground);
  relief = THREE.MathUtils.lerp(relief, lodgeRelief, lodgeMask);

  // Smooth hillside ramp carrying the scenic trail from the lodge clearing up to the south bridge headland.
  const trailT = THREE.MathUtils.clamp((15.0 - az) / 6.8, 0, 1);
  const trailCenterX = THREE.MathUtils.lerp(-11.8, -5.4, trailT);
  const trailMask = (1 - THREE.MathUtils.smoothstep(Math.abs(ax - trailCenterX), 1.9, 4.4))
    * THREE.MathUtils.smoothstep(az, 7.1, 8.8) * (1 - THREE.MathUtils.smoothstep(az, 14.0, 16.0));
  const trailTarget = THREE.MathUtils.lerp(1.95, 7.65, THREE.MathUtils.smoothstep(trailT, 0, 1)) - ground;
  relief = THREE.MathUtils.lerp(relief, Math.max(.45, trailTarget), trailMask * .92);

  // Grounded cliff shelves for both bridge pylons and the giant contorted tree knoll.
  const southPylonMask = 1 - THREE.MathUtils.smoothstep(Math.hypot((ax + 5.4) / 2.6, (az - 8.2) / 1.9), .45, 1.25);
  relief = THREE.MathUtils.lerp(relief, Math.max(.5, 7.65 - ground), southPylonMask);

  const northPylonMask = 1 - THREE.MathUtils.smoothstep(Math.hypot((ax + 5.4) / 2.8, (az + 10.6) / 2.1), .45, 1.25);
  relief = THREE.MathUtils.lerp(relief, Math.max(.5, 8.45 - ground), northPylonMask);

  // Ridge walkway connecting the north bridge pylon directly to the giant tree knoll.
  const ridgeT = THREE.MathUtils.clamp((-10.6 - az) / 8.9, 0, 1);
  const ridgeX = THREE.MathUtils.lerp(-5.4, -2.0, ridgeT);
  const ridgeMask = (1 - THREE.MathUtils.smoothstep(Math.abs(ax - ridgeX), 1.7, 3.8))
    * THREE.MathUtils.smoothstep(az, -20.5, -18.2) * (1 - THREE.MathUtils.smoothstep(az, -11.4, -9.6));
  const ridgeTarget = THREE.MathUtils.lerp(8.45, 9.25, ridgeT) - ground;
  relief = THREE.MathUtils.lerp(relief, Math.max(.5, ridgeTarget), ridgeMask * .82);

  const treeKnollMask = 1 - THREE.MathUtils.smoothstep(Math.hypot((ax + 1.6) / 4.2, (az + 19.5) / 4.2), .48, 1.28);
  relief = THREE.MathUtils.lerp(relief, Math.max(.5, 9.25 - ground), treeKnollMask);

  const surface = ground + Math.max(0, relief) * env;
  const { x, northZ, southZ } = CORVO_BRIDGE;
  const t = THREE.MathUtils.clamp((az - northZ) / (southZ - northZ), 0, 1);
  const crossSpan = 1 - THREE.MathUtils.smoothstep(Math.abs(ax - x), 2.5, 4.2);
  const inSpan = THREE.MathUtils.smoothstep(az, northZ, northZ + .9)
    * (1 - THREE.MathUtils.smoothstep(az, southZ - .9, southZ));
  return THREE.MathUtils.lerp(surface, Math.min(surface, corvoBridgeDeck(t) - .47), crossSpan * inSpan);
}

function corvoTree(b: Builder, x: number, y: number, z: number, height: number, variant: number, lowPower: boolean) {
  const leanX = Math.sin(variant * 2.4) * height * .11;
  const leanZ = Math.cos(variant * 1.9) * height * .08;
  const crownX = x + leanX;
  const crownZ = z + leanZ;
  const shade = CORVO_CANOPY[variant % CORVO_CANOPY.length];
  const altShade = CORVO_CANOPY[(variant + 1) % CORVO_CANOPY.length];
  const radius = height * .31;
  const spread = variant % 2 === 0 ? 1 : -1;

  elbafBeam(b, "corvoBark", [x, y - .38, z], [crownX, y + height * .74, crownZ], height * .058, .48);
  b.add(new THREE.IcosahedronGeometry(radius, b.distantLod ? 0 : 1), shade,
    [crownX, y + height * .82, crownZ], [variant * .3, variant * .7, 0], [1.08, .82, 1.04]);
  b.add(new THREE.IcosahedronGeometry(radius * .74, b.distantLod ? 0 : 1), altShade,
    [crownX + radius * .58 * spread, y + height * .69, crownZ + radius * .34],
    [variant * .2, variant * .4, .2], [1.04, .76, .98]);
  if (!lowPower) {
    elbafBeam(b, "corvoBark", [x + leanX * .52, y + height * .38, z + leanZ * .52],
      [crownX + radius * .54 * spread, y + height * .68, crownZ + radius * .3], height * .028, .45);
    b.add(new THREE.IcosahedronGeometry(radius * .76, 1), variant % 3 === 0 ? "leafLight" : "foliageDeep",
      [crownX - radius * .48 * spread, y + height * .77, crownZ - radius * .44],
      [.2, variant * .5, -.15], [1.02, .78, 1.05]);
  }
}

function corvoPalm(b: Builder, x: number, y: number, z: number, height: number, leanAngle: number, lowPower: boolean) {
  const dx = Math.cos(leanAngle) * height * .26;
  const dz = Math.sin(leanAngle) * height * .26;
  const mid: Point = [x + dx * .46, y + height * .52, z + dz * .46];
  const top: Point = [x + dx, y + height, z + dz];
  elbafBeam(b, "corvoBark", [x, y - .42, z], mid, .24, .76);
  elbafBeam(b, "corvoBark", mid, top, .185, .64);
  const fronds = b.distantLod ? 4 : lowPower ? 5 : 7;
  for (let i = 0; i < fronds; i++) {
    const angle = leanAngle + (i * Math.PI * 2) / fronds;
    const len = height * (.34 + (i % 2) * .06);
    const fx = Math.cos(angle);
    const fz = Math.sin(angle);
    const midF: Point = [top[0] + fx * len * .52, top[1] + .34, top[2] + fz * len * .52];
    const tipF: Point = [top[0] + fx * len, top[1] - .42, top[2] + fz * len];
    const mat: MaterialKey = i % 3 === 0 ? "foliageDeep" : i % 3 === 1 ? "leaf" : "corvoMoss";
    b.box(mat, [(top[0] + midF[0]) * .5, (top[1] + midF[1]) * .5, (top[2] + midF[2]) * .5],
      [len * .56, .14, .44], [0, -angle, .24]);
    b.box(mat, [(midF[0] + tipF[0]) * .5, (midF[1] + tipF[1]) * .5, (midF[2] + tipF[2]) * .5],
      [len * .54, .11, .34], [0, -angle, -.56]);
  }
}

function corvoBush(b: Builder, x: number, y: number, z: number, radius: number, variant: number, lowPower: boolean) {
  const mat: MaterialKey = variant % 3 === 0 ? "foliageDeep" : variant % 3 === 1 ? "leaf" : "corvoMoss";
  b.add(new THREE.IcosahedronGeometry(radius, b.distantLod ? 0 : 1), mat,
    [x, y + radius * .36, z], [variant * .4, variant * .7, 0], [1.24, .72, 1.12]);
  if (!lowPower) {
    b.add(new THREE.IcosahedronGeometry(radius * .68, 0), variant % 2 === 0 ? "leaf" : "corvoMoss",
      [x + radius * .54, y + radius * .28, z - radius * .32], [0, variant, .2], [1.15, .68, 1.05]);
  }
}

function corvoMountainMesh(b: Builder, lowPower: boolean) {
  const xMin = -17.5, xMax = 14.0;
  const zMin = -39.0, zMax = 37.0;
  const cols = b.distantLod ? 12 : lowPower ? 20 : 32;
  const rows = b.distantLod ? 16 : lowPower ? 28 : 42;
  const dx = (xMax - xMin) / cols;
  const dz = (zMax - zMin) / rows;

  const grid: Point[][] = Array.from({ length: rows + 1 }, (_, r) => {
    const az = zMin + r * dz;
    const edgeZ = r === 0 || r === rows;
    return Array.from({ length: cols + 1 }, (_, c) => {
      const ax = xMin + c * dx;
      const edgeX = c === 0 || c === cols;
      const y = corvoSurfaceY(ax, az) - (edgeX || edgeZ ? .32 : 0);
      return [ax, y, az] as Point;
    });
  });

  // Precompute smooth vertex normals for lush grassy slopes.
  const smoothNormals: THREE.Vector3[][] = Array.from({ length: rows + 1 }, (_, r) =>
    Array.from({ length: cols + 1 }, (_, c) => {
      const r0 = Math.max(0, r - 1), r1 = Math.min(rows, r + 1);
      const c0 = Math.max(0, c - 1), c1 = Math.min(cols, c + 1);
      const vx = grid[r][c1][0] - grid[r][c0][0];
      const vyx = grid[r][c1][1] - grid[r][c0][1];
      const vz = grid[r1][c][2] - grid[r0][c][2];
      const vyz = grid[r1][c][1] - grid[r0][c][1];
      return new THREE.Vector3(-vyx / (vx || 1), 1, -vyz / (vz || 1)).normalize();
    }),
  );

  const buckets = new Map<MaterialKey, { pos: number[]; norm: number[] }>();
  const pushTri = (
    material: MaterialKey,
    a: Point, bPt: Point, cPt: Point,
    na: THREE.Vector3, nb: THREE.Vector3, nc: THREE.Vector3,
    faceted: boolean,
  ) => {
    let bucket = buckets.get(material);
    if (!bucket) {
      bucket = { pos: [], norm: [] };
      buckets.set(material, bucket);
    }
    bucket.pos.push(...a, ...bPt, ...cPt);
    if (faceted) {
      const ab = new THREE.Vector3(bPt[0] - a[0], bPt[1] - a[1], bPt[2] - a[2]);
      const ac = new THREE.Vector3(cPt[0] - a[0], cPt[1] - a[1], cPt[2] - a[2]);
      const fn = ab.cross(ac).normalize();
      bucket.norm.push(fn.x, fn.y, fn.z, fn.x, fn.y, fn.z, fn.x, fn.y, fn.z);
    } else {
      bucket.norm.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z);
    }
  };

  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const triN = new THREE.Vector3();

  const classify = (a: Point, bPt: Point, cPt: Point): { material: MaterialKey; faceted: boolean } => {
    e1.set(bPt[0] - a[0], bPt[1] - a[1], bPt[2] - a[2]);
    e2.set(cPt[0] - a[0], cPt[1] - a[1], cPt[2] - a[2]);
    triN.crossVectors(e1, e2).normalize();
    const cx = (a[0] + bPt[0] + cPt[0]) / 3;
    const cy = (a[1] + bPt[1] + cPt[1]) / 3;
    const cz = (a[2] + bPt[2] + cPt[2]) / 3;
    const inRavine = cz > -11.5 && cz < 8.8 && cx < 4.5;
    const nearClearing = Math.hypot((cx + 9.2) / 7.5, (cz - 18.8) / 10.5) < 1.05;
    const hash = Math.sin(cx * .73 + cz * .51 + cy * .4);

    // Steep faces become irregular pale limestone cliffs (matching ref 4 & ref 2 embankments).
    if (triN.y < (inRavine ? .77 : .65)) {
      if (inRavine || triN.y < .52) {
        return {
          material: hash > .18 ? "corvoCliff" : hash > -.42 ? "corvoCliffShade" : "corvoStone",
          faceted: true,
        };
      }
      return { material: hash > 0 ? "corvoCliffShade" : "corvoStone", faceted: true };
    }
    if (inRavine && cy < 2.65) {
      return { material: hash > .15 ? "corvoStone" : "foliageDeep", faceted: true };
    }
    if (nearClearing && cy < 2.8) {
      return { material: hash > -.15 ? "elbafGrass" : "corvoMoss", faceted: false };
    }
    if (cy > 11.2) {
      return { material: hash > .15 ? "foliageDeep" : "leaf", faceted: false };
    }
    return {
      material: hash > .35 ? "corvoMoss" : hash > -.3 ? "leaf" : "foliageDeep",
      faceted: false,
    };
  };

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p00 = grid[r][c], p10 = grid[r][c + 1];
      const p01 = grid[r + 1][c], p11 = grid[r + 1][c + 1];
      const n00 = smoothNormals[r][c], n10 = smoothNormals[r][c + 1];
      const n01 = smoothNormals[r + 1][c], n11 = smoothNormals[r + 1][c + 1];

      const c1 = classify(p00, p01, p10);
      pushTri(c1.material, p00, p01, p10, n00, n01, n10, c1.faceted);
      const c2 = classify(p10, p01, p11);
      pushTri(c2.material, p10, p01, p11, n10, n01, n11, c2.faceted);
    }
  }

  for (const [material, { pos, norm }] of buckets) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    b.add(geometry, material, [0, 0, 0]);
  }
}

/** Asymmetric pale jagged cliff spurs reinforcing the ravine walls and headland rock faces. */
function corvoCliffSpur(b: Builder, x: number, z: number, top: number, width: number, depth: number, phase: number, lowPower: boolean) {
  const base = Math.min(corvoGround(x, z), 0.4) - .55;
  sculptedCrag(b, x, z, depth, phase, [
    [base, width * 1.18, .18, "corvoStone"],
    [base + (top - base) * .28, width * 1.05, .42, "corvoCliffShade"],
    [base + (top - base) * .64, width * .94, .48, "corvoCliff"],
    [top - .45, width * .86, .24, "corvoCliff"],
    [top, width * .74, .08, "corvoMoss"],
  ], b.distantLod ? 7 : lowPower ? 10 : 13);
}

/** Visually traceable scenic path: road meadow -> lodge -> stepped hillside -> bridge -> giant tree. */
function corvoTrails(b: Builder, lowPower: boolean) {
  const pathRibbon = (pts: Array<[number, number]>, width: number, lift = .085, segments = lowPower ? 10 : 18) => {
    const lifted = pts.map(([ax, az]): Point => [ax, corvoSurfaceY(ax, az) + lift, az]);
    sceneryRibbon(b, "corvoDirt", lifted, width, b.distantLod ? 6 : segments);
  };

  // 1. Ground-level approach path from road-side meadow into Dadan's lodge front door.
  pathRibbon([[-17.4, 20.6], [-15.8, 19.7], [-14.4, 19.0], [-13.4, 18.8]], 1.9, .09, 10);

  // 2. Winding hillside trail from lodge clearing up to the south bridge pylon.
  const climbPts: Array<[number, number]> = [
    [-13.0, 17.6], [-11.8, 15.2], [-10.4, 13.1], [-8.6, 11.4], [-6.8, 9.8], [-5.4, 8.35],
  ];
  pathRibbon(climbPts, 1.55, .10, 16);

  // Rustic timber riser steps embedded along the ascending hillside trail.
  if (!b.distantLod) {
    const climbCurve = new THREE.CatmullRomCurve3(climbPts.map(([ax, az]) => new THREE.Vector3(ax, corvoSurfaceY(ax, az), az)));
    const steps = lowPower ? 9 : 15;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const p = climbCurve.getPoint(t);
      const tan = climbCurve.getTangent(t);
      const yaw = Math.atan2(tan.x, tan.z);
      const groundY = corvoSurfaceY(p.x, p.z);
      b.box(i % 2 === 0 ? "corvoTimber" : "corvoPlank", [p.x, groundY + .08, p.z], [1.45, .18, .36], [0, yaw, 0]);
    }
  }

  // 3. Scenic mossy ridge path from north bridge pylon to the giant tree root climb.
  const ridgePts: Array<[number, number]> = [
    [-5.4, -10.75], [-5.1, -12.6], [-4.6, -14.7], [-4.3, -16.6], [-4.15, -17.55],
  ];
  pathRibbon(ridgePts, 1.48, .095, 12);
  if (!b.distantLod) {
    for (const [ax, az] of [[-5.15, -12.2], [-4.75, -14.1], [-4.45, -15.8], [-4.22, -17.0]]) {
      const sy = corvoSurfaceY(ax, az);
      b.box("corvoPlank", [ax, sy + .07, az], [1.28, .14, .48], [0, .18, 0]);
    }
  }
}

/** Wide, low rustic bandit lodge with shallow wings, centered horned gable, and X-braced lookout tower. */
function dadanHideout(b: Builder, x: number, y: number, z: number, lowPower: boolean) {
  const wingLen = 13.8;
  const wingDepth = 4.6;
  const wallH = 2.35;
  const wallFront = x - wingDepth * .5;
  const eaveY = y + wallH;
  const ridgeY = y + 4.05;

  // Embedded stone/timber foundation plinth gripping cleanly into the clearing meadow.
  b.box("corvoStone", [x - .22, y - .24, z], [wingDepth + .65, .95, wingLen + .55]);
  // Main horizontal timber wings (left & right of the centered entrance gable).
  b.box("corvoTimber", [x, y + wallH * .5, z], [wingDepth, wallH, wingLen]);

  // Long, low-slung weathered reddish shingled roof across both wings.
  const roofHalfX = wingDepth * .5 + .62;
  const roofRise = ridgeY - (eaveY - .18);
  const roofLen = Math.hypot(roofHalfX, roofRise);
  const roofSlope = Math.atan2(roofRise, roofHalfX);
  for (const side of [-1, 1]) {
    b.box("corvoRoof", [x + side * roofHalfX * .5, eaveY - .18 + roofRise * .5, z],
      [roofLen, .22, wingLen + .75], [0, 0, -side * roofSlope]);
    // Eave trim beam & subtle weathered tile step courses.
    b.box("corvoBark", [x + side * roofHalfX, eaveY - .22, z], [.16, .16, wingLen + .82]);
    if (!lowPower) {
      for (const f of [.32, .64]) {
        b.box("vermilion", [x + side * roofHalfX * f, eaveY - .1 + roofRise * (1 - f), z],
          [.42, .08, wingLen + .68], [0, 0, -side * roofSlope]);
      }
    }
  }
  // Pale weathered timber ridge cap running the full length of the lodge.
  b.box("corvoTimber", [x, ridgeY + .06, z], [.34, .22, wingLen + .88]);

  // Wing end gables (hipped/enclosed timber triangles).
  const wingGable = new THREE.Shape()
    .moveTo(-wingDepth * .5, 0)
    .lineTo(wingDepth * .5, 0)
    .lineTo(0, ridgeY - eaveY)
    .closePath();
  for (const end of [-1, 1]) {
    b.add(new THREE.ExtrudeGeometry(wingGable, { depth: .18, bevelEnabled: false }),
      "corvoTimber", [x, eaveY, z + end * (wingLen * .5 - .09)], [0, 0, 0]);
  }

  // Narrow continuous row of dark rectangular window openings along both shallow wings.
  for (const wingSide of [-1, 1]) {
    const winCenterZ = z + wingSide * 4.45;
    const winSpan = 4.55;
    b.box("dark", [wallFront - .04, y + .92, winCenterZ], [.12, .56, winSpan]);
    b.box("corvoBark", [wallFront - .07, y + 1.24, winCenterZ], [.14, .1, winSpan + .18]);
    b.box("corvoBark", [wallFront - .07, y + .60, winCenterZ], [.14, .1, winSpan + .18]);
    if (!b.distantLod) {
      const mullions = lowPower ? 4 : 7;
      for (let m = 0; m <= mullions; m++) {
        const mz = winCenterZ - winSpan * .5 + (m / mullions) * winSpan;
        b.box("corvoBark", [wallFront - .08, y + .92, mz], [.12, .58, .09]);
      }
    }
    // Sturdy vertical structural posts along the wing facade.
    for (const pz of [2.25, 4.55, 6.75]) {
      b.box("corvoBark", [wallFront - .06, y + wallH * .5, z + wingSide * pz], [.2, wallH + .08, .2]);
    }
  }
  if (!lowPower) {
    for (const h of [.42, 1.52, 1.98]) {
      b.box("corvoBark", [wallFront - .025, y + h, z], [.05, .06, wingLen - .2]);
    }
  }

  // Prominent centered entrance gable projecting forward toward the road.
  const gableW = 4.15;
  const gableProj = 2.05;
  const gableCenterX = wallFront - gableProj * .5 + .22;
  const gableFrontX = wallFront - gableProj + .22;
  const gablePeakY = y + 5.18;
  b.box("corvoStone", [gableCenterX - .1, y - .24, z], [gableProj + .55, .95, gableW + .42]);
  b.box("corvoTimber", [gableCenterX, y + wallH * .52, z], [gableProj + .35, wallH + .1, gableW]);

  const frontTri = new THREE.Shape()
    .moveTo(-gableW * .5, 0)
    .lineTo(gableW * .5, 0)
    .lineTo(0, gablePeakY - eaveY)
    .closePath();
  b.add(new THREE.ExtrudeGeometry(frontTri, { depth: gableProj + 1.85, bevelEnabled: false }),
    "corvoTimber", [gableFrontX, eaveY, z], [0, Math.PI / 2, 0]);

  const gSpan = gableW * .5 + .58;
  const gRise = gablePeakY - (eaveY - .24);
  const gSlope = Math.atan2(gRise, gSpan);
  for (const side of [-1, 1]) {
    b.box("corvoRoof", [gableCenterX + .65, eaveY - .24 + gRise * .5, z + side * gSpan * .5],
      [gableProj + 2.45, .24, Math.hypot(gSpan, gRise)], [side * gSlope, 0, 0]);
    b.box("corvoBark", [gableFrontX - .06, y + wallH * .52, z + side * (gableW * .5 - .1)], [.24, wallH + .18, .24]);
    // Flanking X-braced dark timber bays on either side of the central doorway.
    const bayZ = z + side * 1.38;
    b.box("dark", [gableFrontX - .05, y + 1.18, bayZ], [.1, .92, .96]);
    b.box("corvoBark", [gableFrontX - .09, y + 1.66, bayZ], [.14, .11, 1.06]);
    b.box("corvoBark", [gableFrontX - .09, y + .70, bayZ], [.14, .11, 1.06]);
    if (!b.distantLod) {
      b.box("corvoBark", [gableFrontX - .11, y + 1.18, bayZ], [.09, .09, 1.24], [.74, 0, 0]);
      b.box("corvoBark", [gableFrontX - .11, y + 1.18, bayZ], [.09, .09, 1.24], [-.74, 0, 0]);
    }
    // Bargeboard trim framing the projecting front gable triangle.
    b.box("corvoBark", [gableFrontX - .07, eaveY + (gablePeakY - eaveY) * .5, z + side * gableW * .26],
      [.18, .18, Math.hypot(gableW * .52, gablePeakY - eaveY)], [side * Math.atan2(gablePeakY - eaveY, gableW * .52), 0, 0]);
  }
  b.box("corvoTimber", [gableCenterX + .55, gablePeakY + .08, z], [gableProj + 2.75, .24, .34]);

  // Iconic crossed wooden gable horn finials at the front gable apex (pure timber, no logo).
  for (const side of [-1, 1]) {
    elbafBeam(b, "corvoTimber",
      [gableFrontX - .16, gablePeakY - .38, z - side * .26],
      [gableFrontX - .26, gablePeakY + 1.68, z + side * 1.38], .17, .52);
  }
  b.box("corvoBark", [gableFrontX - .18, gablePeakY + .18, z], [.34, .68, .44]);

  // Central plank doorway & pitched entrance awning.
  b.box("corvoBark", [gableFrontX - .09, y + 1.18, z], [.22, 2.34, 1.48]);
  b.box("corvoPlank", [gableFrontX - .16, y + 1.12, z], [.12, 2.1, 1.14]);
  b.box("corvoRoof", [gableFrontX - .46, y + 2.52, z], [1.18, .16, 2.1], [0, 0, .28]);
  b.box("corvoTimber", [gableFrontX - .92, y + 1.25, z - .84], [.16, 2.5, .16]);
  b.box("corvoTimber", [gableFrontX - .92, y + 1.25, z + .84], [.16, 2.5, .16]);
  b.box("corvoTimber", [gableFrontX - .72, y + .08, z], [.82, .18, 1.95]);

  // Open square X-braced roof lookout tower behind the central gable.
  const tx = x + .55;
  const turretBaseY = ridgeY - .3;
  const turretTopY = y + 5.15;
  b.cylinder("corvoRoof", [tx, (turretBaseY + turretTopY) * .5, z], 1.38, 1.92, turretTopY - turretBaseY, 4, [0, Math.PI / 4, 0]);
  b.box("corvoTimber", [tx, turretTopY + .06, z], [2.45, .18, 2.45]);

  const deckY = y + 9.45;
  const postHalf = 1.02;
  const bays = 2;
  const bayH = (deckY - turretTopY) / bays;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.box("corvoTimber", [tx + sx * postHalf, (turretTopY + deckY) * .5, z + sz * postHalf],
        [.22, deckY - turretTopY + .12, .22]);
    }
  }
  for (let bay = 0; bay <= bays; bay++) {
    const by = turretTopY + bay * bayH;
    for (const side of [-1, 1]) {
      b.box("corvoBark", [tx + side * postHalf, by, z], [.16, .16, postHalf * 2 + .18]);
      b.box("corvoBark", [tx, by, z + side * postHalf], [postHalf * 2 + .18, .16, .16]);
    }
    if (bay < bays && !b.distantLod) {
      const y0 = by + .1;
      const y1 = by + bayH - .1;
      for (const side of [-1, 1]) {
        elbafBeam(b, "corvoBark", [tx + side * postHalf, y0, z - postHalf], [tx + side * postHalf, y1, z + postHalf], .085, 1);
        elbafBeam(b, "corvoBark", [tx + side * postHalf, y0, z + postHalf], [tx + side * postHalf, y1, z - postHalf], .085, 1);
        elbafBeam(b, "corvoBark", [tx - postHalf, y0, z + side * postHalf], [tx + postHalf, y1, z + side * postHalf], .085, 1);
        elbafBeam(b, "corvoBark", [tx + postHalf, y0, z + side * postHalf], [tx - postHalf, y1, z + side * postHalf], .085, 1);
      }
    }
  }
  // Observation platform deck, slatted wooden parapet railing, and plain timber mast.
  b.box("corvoTimber", [tx, deckY + .11, z], [2.75, .22, 2.75]);
  const railH = .82;
  const railHalf = 1.24;
  for (const side of [-1, 1]) {
    b.box("corvoTimber", [tx + side * railHalf, deckY + railH, z], [.14, .14, railHalf * 2 + .16]);
    b.box("corvoTimber", [tx, deckY + railH, z + side * railHalf], [railHalf * 2 + .16, .14, .14]);
    b.box("corvoPlank", [tx + side * railHalf, deckY + railH * .48, z], [.1, .52, railHalf * 2]);
    b.box("corvoPlank", [tx, deckY + railH * .48, z + side * railHalf], [railHalf * 2, .52, .1]);
    for (const c of [-1, 1]) {
      b.box("corvoBark", [tx + side * railHalf, deckY + railH * .56, z + c * railHalf], [.18, railH + .14, .18]);
    }
  }
  b.cylinder("corvoBark", [tx, deckY + 1.35, z], .065, .09, 2.45, 6);

  // Non-lowPower rustic yard details: leaning wing ladder & stacked firewood logs.
  if (!lowPower) {
    const lz = z + 5.6;
    for (const dz of [-.26, .26]) {
      elbafBeam(b, "corvoBark", [wallFront - .95, y - .05, lz + dz], [wallFront - .12, eaveY - .15, lz + dz], .055, 1);
    }
    for (let r = 1; r <= 5; r++) {
      const t = r / 6;
      b.box("corvoTimber", [THREE.MathUtils.lerp(wallFront - .95, wallFront - .12, t),
        THREE.MathUtils.lerp(y, eaveY - .15, t), lz], [.07, .06, .58]);
    }
    for (const [ly, lzOff] of [[.21, -6.1], [.21, -5.68], [.56, -5.89]]) {
      b.cylinder("corvoBark", [wallFront - .65, y + ly, z + lzOff], .19, .2, 1.15, 7, [0, 0, Math.PI / 2]);
      b.cylinder("corvoTimber", [wallFront - 1.22, y + ly, z + lzOff], .16, .16, .04, 7, [0, 0, Math.PI / 2]);
    }
  }
}

/** Sagging rope suspension walkway with spaced boards, dense rope hangers, tall anchored pylons & guy ropes. */
function corvoRopeBridge(b: Builder, lowPower: boolean) {
  const { x, northZ: zNorth, southZ: zSouth, northY: yNorth, southY: ySouth } = CORVO_BRIDGE;
  const span = zSouth - zNorth;
  const deckY = corvoBridgeDeck;
  const zAt = (t: number) => THREE.MathUtils.lerp(zNorth, zSouth, t);
  const halfW = .96;

  // Spaced wooden plank treads with subtle rustic gaps and organic variation.
  const boards = b.distantLod ? 10 : lowPower ? 15 : 22;
  const stepZ = span / boards;
  for (let i = 0; i < boards; i++) {
    const t = (i + .5) / boards;
    const rise = deckY((i + 1) / boards) - deckY(i / boards);
    const pitch = -Math.atan2(rise, stepZ);
    const tilt = Math.sin(i * 2.1) * .04;
    b.box(i % 3 === 0 ? "corvoTimber" : "corvoPlank",
      [x + Math.sin(i * 1.7) * .04, deckY(t), zAt(t)],
      [halfW * 2 - .1, .14, stepZ * .76], [pitch, tilt, 0]);
  }

  // Tall anchored dual-post end pylons + guy ropes staked firmly into both rocky headlands.
  for (const [endZ, endY, outDir] of [[zNorth, yNorth, -1], [zSouth, ySouth, 1]] as const) {
    const postTop = endY + 2.45;
    const postBase = endY - 1.65;
    for (const side of [-1, 1]) {
      const px = x + side * (halfW + .08);
      elbafBeam(b, "corvoBark", [px, postBase, endZ], [px, postTop, endZ], .16, .84);
      // Angled back guy rope anchored to heavy wooden stake embedded in the rocky rim.
      const stakeZ = endZ + outDir * 2.15;
      const stakeY = corvoSurfaceY(px, stakeZ);
      elbafBeam(b, "corvoBark", [px, stakeY - .55, stakeZ], [px, stakeY + .68, stakeZ], .13, .85);
      elbafBeam(b, "wood", [px, postTop - .15, endZ], [px, stakeY + .52, stakeZ], .062, 1);
    }
    // Lashed horizontal top & base anchor beams tying each pylon pair together.
    b.box("corvoBark", [x, postTop - .22, endZ], [halfW * 2 + .58, .18, .22]);
    b.box("corvoCliffShade", [x, endY - .78, endZ + outDir * .3], [halfW * 2 + .34, 1.36, .86]);
    b.box("corvoTimber", [x, endY - .06, endZ + outDir * .24], [halfW * 2 + .42, .22, .62]);
  }

  // Lower deck-carrying cables, upper handrail ropes, and frequent vertical rope hangers.
  const cablePts = [0, .15, .32, .5, .68, .85, 1];
  for (const side of [-1, 1]) {
    const edge = x + side * halfW;
    b.curve("wood", cablePts.map(t => [edge, deckY(t) - .09, zAt(t)]), .078, 14);
    b.curve("corvoBark", cablePts.map(t => [edge, deckY(t) + 1.28 + Math.pow(Math.abs(t - .5) * 2, 2.2) * .88, zAt(t)]), .072, 14);
    if (!b.distantLod) {
      const hangers = lowPower ? 8 : 13;
      for (let h = 1; h < hangers; h++) {
        const t = h / hangers;
        const hz = zAt(t);
        const lowY = deckY(t) - .04;
        const hiY = lowY + 1.32 + Math.pow(Math.abs(t - .5) * 2, 2.2) * .88;
        elbafBeam(b, "wood", [edge, lowY, hz], [edge, hiY, hz], .042, 1);
      }
      // Hanging jungle vine ropes under mid-span for character.
      if (!lowPower) {
        for (const [vt, drop] of [[.36, 1.35], [.54, 1.65], [.69, 1.15]]) {
          const vz = zAt(vt);
          const vy = deckY(vt) - .08;
          elbafBeam(b, "foliageDeep", [edge, vy, vz], [edge + side * .12, vy - drop, vz + .15], .038, .65);
        }
      }
    }
  }
}

/** Rustic timber ladder helper between two 3D points with rails oriented toward normal direction. */
function corvoLadder(b: Builder, start: Point, end: Point, width: number, railAxis: Point, rungs: number, lowPower: boolean) {
  const rx = railAxis[0] * width * .5;
  const rz = railAxis[2] * width * .5;
  for (const s of [-1, 1]) {
    elbafBeam(b, "corvoBark",
      [start[0] + rx * s, start[1], start[2] + rz * s],
      [end[0] + rx * s, end[1], end[2] + rz * s], .075, .95);
  }
  if (b.distantLod) return;
  const count = lowPower ? Math.max(4, Math.round(rungs * .65)) : rungs;
  for (let i = 1; i <= count; i++) {
    const t = i / (count + 1);
    const px = THREE.MathUtils.lerp(start[0], end[0], t);
    const py = THREE.MathUtils.lerp(start[1], end[1], t);
    const pz = THREE.MathUtils.lerp(start[2], end[2], t);
    elbafBeam(b, "corvoTimber",
      [px - rx * .96, py, pz - rz * .96],
      [px + rx * .96, py, pz + rz * .96], .055, 1);
  }
}

/** Massive contorted giant tree with spreading buttresses, moss streaks, continuous climb & handmade treehouse hideout. */
function corvoGiantTree(b: Builder, x: number, y: number, z: number, lowPower: boolean) {
  // 1. Thick gnarled contorted trunk ascending from the rocky headland knoll to the main fork.
  const basePt: Point = [x, y - 1.1, z];
  const mid1: Point = [x + .38, y + 3.8, z - .32];
  const mid2: Point = [x - .22, y + 7.6, z + .24];
  const forkPt: Point = [x - .48, y + 10.6, z + .15];
  elbafBeam(b, "corvoBark", basePt, mid1, 2.45, .82);
  elbafBeam(b, "corvoBark", mid1, mid2, 2.08, .85);
  elbafBeam(b, "corvoBark", mid2, forkPt, 1.82, .9);
  b.sphere("corvoBark", mid1, 2.02, [1.08, .85, 1.04], 10);
  b.sphere("corvoBark", forkPt, 2.05, [1.14, .82, 1.12], 10);

  // Twisted secondary bark ribs & bright green moss streaks climbing up the gnarled trunk (ref 5).
  const flutes: Array<[number, number, number, MaterialKey]> = [
    [-.65, .76, 1.08, "elbafBark"],
    [-.95, -.28, .92, "corvoBark"],
    [-.28, .96, .88, "corvoMoss"],
    [-.86, .48, .72, "corvoMoss"],
    [.55, .82, .96, "elbafBark"],
    [.85, -.52, 1.02, "corvoBark"],
    [.15, -.98, .85, "corvoMoss"],
  ];
  for (let i = 0; i < flutes.length; i++) {
    const [dx, dz, scale, mat] = flutes[i];
    const twist = (i % 2 === 0 ? 1 : -1) * .35;
    const p0: Point = [x + dx * 2.15, y - .8, z + dz * 2.15];
    const p1: Point = [mid1[0] + (dx * Math.cos(twist) - dz * Math.sin(twist)) * 1.65, mid1[1] + .4,
      mid1[2] + (dx * Math.sin(twist) + dz * Math.cos(twist)) * 1.65];
    const p2: Point = [forkPt[0] + dx * 1.38, forkPt[1] - .2, forkPt[2] + dz * 1.38];
    if (mat === "corvoMoss") {
      if (!b.distantLod) {
        elbafBeam(b, "corvoMoss", [p0[0], y + .3, p0[2]], p1, .42 * scale, .74);
        elbafBeam(b, "leaf", p1, [p2[0], p2[1] - .4, p2[2]], .32 * scale, .62);
      }
    } else {
      elbafBeam(b, mat, p0, p1, .76 * scale, .75);
      elbafBeam(b, mat, p1, p2, .56 * scale, .68);
    }
  }

  // 2. Massive spreading rooted buttresses gripping the surrounding rocky slopes.
  const roots: Array<[number, number, number]> = [
    [-2.75, 2.25, 1.15], // South-east buttress receiving the ridge trail & root climb!
    [-3.45, -.35, 1.02],
    [-2.25, -2.85, .95],
    [1.15, -3.55, 1.05],
    [3.35, -1.55, 1.08],
    [2.95, 2.15, 1.04],
    [.25, 3.35, .98],
  ];
  for (let i = 0; i < roots.length; i++) {
    const [rx, rz, weight] = roots[i];
    const rootTipX = x + rx * 1.32;
    const rootTipZ = z + rz * 1.32;
    const tipY = corvoSurfaceY(rootTipX, rootTipZ) - .65;
    const knee: Point = [x + rx * .76, y + 1.55, z + rz * .76];
    const trunkAnchor: Point = [x + rx * .32, y + 4.35, z + rz * .32];
    elbafBeam(b, i % 2 === 0 ? "corvoBark" : "elbafBark", trunkAnchor, knee, 1.02 * weight, .72);
    elbafBeam(b, "corvoBark", knee, [rootTipX, tipY, rootTipZ], .72 * weight, .44);
    if (!lowPower && i % 2 === 0) {
      elbafBeam(b, "corvoMoss",
        [trunkAnchor[0], trunkAnchor[1] + .35, trunkAnchor[2]],
        [knee[0], knee[1] + .32, knee[2]], .34 * weight, .62);
    }
  }

  // 3. Towering forked primary branches cradling the treehouse and supporting a high framing canopy.
  const boughs: Array<{ elbow: Point; tip: Point; r: number; moss?: boolean }> = [
    // South-ravine cradling fork arm (left side of treehouse in camera view, well clear of lookout & north bridge pylon)
    { elbow: [x - 1.9, y + 13.6, z + 2.7], tip: [x - 2.9, y + 16.9, z + 4.8], r: 1.08, moss: true },
    // North-roadside cradling fork arm (right side of treehouse in camera view)
    { elbow: [x - 2.1, y + 13.5, z - 3.5], tip: [x - 3.2, y + 17.0, z - 6.2], r: 1.08, moss: true },
    // Deep mountain-side heavy bough (behind treehouse)
    { elbow: [x + 2.8, y + 14.3, z + 1.2], tip: [x + 5.8, y + 18.2, z + 2.8], r: 1.22 },
    // Deep north-back giant bough
    { elbow: [x + 2.2, y + 15.2, z - 3.2], tip: [x + 4.6, y + 19.8, z - 6.0], r: 1.16, moss: true },
    // Tall central crown leader soaring behind the treehouse
    { elbow: [x + .8, y + 15.4, z - .6], tip: [x + 1.3, y + 20.4, z - 1.1], r: 1.14 },
  ];
  for (const bough of boughs) {
    elbafBeam(b, "corvoBark", forkPt, bough.elbow, bough.r, .66);
    elbafBeam(b, "elbafBark", bough.elbow, bough.tip, bough.r * .68, .44);
    b.sphere("corvoBark", bough.elbow, bough.r * .68, [1, .86, 1], 7);
    if (bough.moss && !b.distantLod) {
      elbafBeam(b, "corvoMoss", [forkPt[0], forkPt[1] + .4, forkPt[2]],
        [bough.elbow[0], bough.elbow[1] + .35, bough.elbow[2]], bough.r * .32, .58);
    }
  }

  // Lush high multi-tiered jungle canopy framing ABOVE & AROUND the fork — never obscuring the treehouse front!
  const crownPuffs: Array<[MaterialKey, number, number, number, Point]> = [
    ["foliageDeep", 1.3, 19.8, -1.2, [5.8, 2.9, 6.2]],
    ["leaf", .6, 21.8, -.9, [5.1, 2.6, 5.4]],
    ["corvoMoss", 1.7, 22.8, -2.0, [3.9, 2.0, 4.1]],
    ["foliageDeep", -2.6, 17.5, 4.5, [3.5, 2.0, 3.4]],
    ["leaf", -3.0, 19.0, 4.9, [3.1, 1.8, 3.0]],
    ["foliageDeep", -3.0, 17.6, -6.1, [4.2, 2.2, 4.4]],
    ["leaf", -3.4, 19.2, -6.7, [3.5, 2.0, 3.8]],
    ["foliageDeep", 5.6, 18.6, 2.8, [4.4, 2.4, 4.6]],
    ["corvoMoss", 5.4, 20.3, 3.0, [3.7, 2.0, 3.8]],
    ["foliageDeep", 4.6, 20.0, -5.8, [4.6, 2.4, 4.8]],
    ["leaf", 4.3, 21.7, -6.1, [3.8, 2.0, 4.0]],
  ];
  for (let i = 0; i < crownPuffs.length; i++) {
    const [mat, dx, dy, dz, scale] = crownPuffs[i];
    if (lowPower && i >= 9) continue;
    b.add(new THREE.IcosahedronGeometry(1, b.distantLod ? 0 : 1), mat,
      [x + dx, y + dy, z + dz], [dy * .06, dz * .11, dx * .09], scale);
  }
  if (!lowPower) {
    for (const [mat, dx, dy, dz, scale] of [
      ["leafLight", .2, 23.4, -.5, [2.8, 1.4, 3.0]],
      ["leafLight", -3.2, 19.9, 5.1, [2.1, 1.2, 2.2]],
      ["leafLight", -3.6, 20.2, -7.2, [2.3, 1.3, 2.5]],
    ] as Array<[MaterialKey, number, number, number, Point]>) {
      b.add(new THREE.IcosahedronGeometry(1, 1), mat, [x + dx, y + dy, z + dz], [.2, dz * .1, 0], scale);
    }
  }

  // 4. Handmade curved-board treehouse hideout wedged right inside the main fork (ref 3).
  // Completely distinct curved nest-like plank silhouette (no red roof), lookout aimed toward camera & road!
  const hx = x - .85;
  const hy = y + 10.25;
  const hz = z + .45;
  const lookYaw = Math.atan2(.56, -.83); // Front normal points toward authored (-0.83, 0, +0.56) -> world (+0.83, 0, +0.56).

  // Irregular wraparound plank floor deck + diagonal timber struts wedging tightly against the trunk & fork.
  b.cylinder("corvoPlank", [hx, hy, hz], 2.75, 2.55, .28, 7, [0, lookYaw, 0]);
  b.cylinder("corvoBark", [hx, hy - .22, hz], 2.45, 2.25, .2, 7, [0, lookYaw + .25, 0]);
  for (let s = 0; s < 6; s++) {
    const ang = lookYaw + (s * Math.PI * 2) / 6;
    const rimPt: Point = [hx + Math.cos(ang) * 2.45, hy - .15, hz + Math.sin(ang) * 2.45];
    const bracePt: Point = [forkPt[0] + Math.cos(ang) * .85, hy - 2.35, forkPt[2] + Math.sin(ang) * .85];
    elbafBeam(b, s % 2 === 0 ? "corvoBark" : "corvoPlank", rimPt, bracePt, .14, .88);
  }

  // Keep the shadows behind the lookout and leave the ladder entrance open.
  b.cylinder("dark", [hx + .45, hy + 1.55, hz], 1.46, 1.53, 2.75, 7, [0, lookYaw, 0]);

  // Curved overlapping rough plank wall segments wrapping around the nest, leaving a wide rectangular lookout open in front!
  const segments = 9;
  const radiusWall = 2.42;
  for (let s = 0; s < segments; s++) {
    const relAng = -Math.PI + ((s + .5) / segments) * Math.PI * 2;
    const ang = lookYaw + relAng;
    const isEntrance = s === 5;
    const isLookout = Math.abs(relAng) < .92;
    const px = hx + Math.cos(ang) * radiusWall;
    const pz = hz + Math.sin(ang) * radiusWall;
    const yaw = -ang + Math.PI / 2;
    const chord = 2 * radiusWall * Math.sin(Math.PI / segments) * 1.14;

    // The lookout has a parapet. The neighboring bay opens onto the ladder landing.
    for (let row = 0; !isEntrance && row < 3; row++) {
      const mat: MaterialKey = (s + row) % 2 === 0 ? "corvoPlank" : "corvoTimber";
      b.box(mat, [px + Math.cos(ang) * (row * .03), hy + .38 + row * .36, pz + Math.sin(ang) * (row * .03)],
        [chord, .32, .16], [0, yaw, Math.sin(s * 1.9 + row) * .045]);
    }
    // Upper wall boards enclose sides & back, while remaining OPEN across the front lookout window!
    if (!isLookout && !isEntrance) {
      for (let row = 3; row < 7; row++) {
        const mat: MaterialKey = (s + row) % 3 === 0 ? "corvoTimber" : "corvoPlank";
        b.box(mat, [px + Math.cos(ang) * ((row % 2) * .04), hy + .38 + row * .36, pz + Math.sin(ang) * ((row % 2) * .04)],
          [chord * 1.05, .33, .16], [0, yaw, Math.cos(s * 1.3 + row) * .04]);
      }
    } else {
      // Heavy rough curved lintel boards arching over the rectangular lookout opening (ref 3!).
      b.box("corvoTimber", [px + Math.cos(ang) * .12, hy + 2.66, pz + Math.sin(ang) * .12],
        [chord * 1.18, .38, .22], [0, yaw, Math.sin(s) * .05]);
      b.box("corvoPlank", [px + Math.cos(ang) * .05, hy + 3.02, pz + Math.sin(ang) * .05],
        [chord * 1.12, .34, .2], [0, yaw, -Math.sin(s) * .04]);
    }
    // Vertical rough corner/framing posts & crossed rope lashings.
    if (!isLookout || Math.abs(relAng) > .62) {
      const postX = hx + Math.cos(ang) * (radiusWall + .1);
      const postZ = hz + Math.sin(ang) * (radiusWall + .1);
      elbafBeam(b, "corvoBark", [postX, hy - .35, postZ], [postX, hy + 3.15, postZ], .11, .9);
      if (!lowPower) {
        b.box("wood", [postX, hy + 1.15, postZ], [.28, .22, .28], [.35, yaw, .28]);
      }
    }
  }

  // Rough domed/curved overlapping driftwood plank roof cap (NO pitched red roof!).
  for (let tier = 0; tier < 3; tier++) {
    const rOuter = 2.68 - tier * .62;
    const tierY = hy + 3.15 + tier * .38;
    const planks = b.distantLod ? 6 : 8;
    for (let p = 0; p < planks; p++) {
      const ang = lookYaw + (p * Math.PI * 2) / planks + tier * .28;
      const rx = hx + Math.cos(ang) * (rOuter * .68);
      const rz = hz + Math.sin(ang) * (rOuter * .68);
      b.box((p + tier) % 2 === 0 ? "corvoPlank" : "corvoTimber",
        [rx, tierY, rz], [rOuter * .95, .17, rOuter * .78],
        [.22 * Math.sin(ang), -ang, -.22 * Math.cos(ang)]);
    }
  }
  b.sphere("corvoMoss", [hx + .65, hy + 3.72, hz - .55], .95, [1.2, .45, 1.05], 7);

  // 5. Continuous visually traceable rustic wooden climb from the ridge trail right into the treehouse!
  // Stage A: Root buttress plank steps climbing from the ridge path end onto the lower root landing.
  const rootStart: Point = [x - 2.55, corvoSurfaceY(x - 2.55, z + 1.95) + .1, z + 1.95];
  const lowerDeck: Point = [x - 2.15, y + 1.85, z + 1.45];
  for (const offset of [-.38, .38]) {
    elbafBeam(b, "corvoBark", [rootStart[0] + offset, rootStart[1] - .15, rootStart[2] + .1],
      [lowerDeck[0] + offset, lowerDeck[1] - .15, lowerDeck[2]], .11, 1);
  }
  for (let s = 0; s < 5; s++) {
    const t = s / 4;
    const sx = THREE.MathUtils.lerp(rootStart[0], lowerDeck[0], t);
    const sy = THREE.MathUtils.lerp(rootStart[1], lowerDeck[1], t);
    const sz = THREE.MathUtils.lerp(rootStart[2], lowerDeck[2], t);
    b.box(s % 2 === 0 ? "corvoTimber" : "corvoPlank", [sx, sy, sz], [1.18, .18, .42], [0, -.42, 0]);
  }
  b.box("corvoPlank", [lowerDeck[0], lowerDeck[1] - .05, lowerDeck[2]], [1.55, .2, 1.35], [0, -.35, 0]);
  elbafBeam(b, "corvoBark", [lowerDeck[0] - .55, lowerDeck[1] - .1, lowerDeck[2] + .45],
    [lowerDeck[0] - .55, corvoSurfaceY(lowerDeck[0] - .55, lowerDeck[2] + .45) - .4, lowerDeck[2] + .45], .12, 1);

  // Stage B: Lower rustic ladder leaning tightly against the camera-facing flank of the giant trunk.
  const midLandingY = y + 5.65;
  const midLandEntry: Point = [x - 2.18, midLandingY, z + 1.15];
  corvoLadder(b, [lowerDeck[0] - .15, lowerDeck[1], lowerDeck[2] - .15], midLandEntry, .86, [.42, 0, .91], 8, lowPower);

  // Stage C: Mid-trunk wraparound wooden landing platform with diagonal trunk braces & lashed handrail.
  const midAngles = [-.52, -.14, .24];
  for (const ang of midAngles) {
    const rad = 2.58;
    const lx = x - Math.cos(ang) * rad;
    const lz = z + Math.sin(ang) * rad;
    b.box("corvoPlank", [lx, midLandingY, lz], [1.35, .2, 1.38], [0, ang, 0]);
    // Diagonal timber strut bracing the landing back into the trunk.
    elbafBeam(b, "corvoBark", [lx - Math.cos(ang) * .25, midLandingY - .1, lz + Math.sin(ang) * .25],
      [x - Math.cos(ang) * 1.45, midLandingY - 1.55, z + Math.sin(ang) * 1.45], .1, 1);
    // Outer rustic handrail posts.
    const railX = x - Math.cos(ang) * (rad + .55);
    const railZ = z + Math.sin(ang) * (rad + .55);
    elbafBeam(b, "corvoBark", [railX, midLandingY, railZ], [railX, midLandingY + .92, railZ], .075, 1);
  }
  b.curve("corvoTimber", midAngles.map(ang => [
    x - Math.cos(ang) * 3.12, midLandingY + .86, z + Math.sin(ang) * 3.12,
  ]), .068, 8);

  // Stage D: Upper angled rustic ladder ascending from the mid-trunk landing straight onto the treehouse entry deck!
  const upperStart: Point = [x - 2.55, midLandingY + .05, z - .65];
  const upperEnd: Point = [hx - 2.95, hy + .13, hz - .3];
  corvoLadder(b, upperStart, upperEnd, .88, [.24, 0, .97], 9, lowPower);
  // Entry balcony lip overlapping both the upper ladder top and the treehouse wraparound floor.
  b.box("corvoTimber", [upperEnd[0] + .38, hy + .025, upperEnd[2] + .05], [1.4, .22, 1.36], [0, .12, 0]);
  elbafBeam(b, "corvoBark", [upperEnd[0] - .1, hy - .1, upperEnd[2]],
    [forkPt[0] - 1.1, hy - 1.85, forkPt[2] - .4], .11, 1);
}

function montCorvo(b: Builder, lowPower: boolean) {
  // 1. Continuous sculpted forested mountain with low clearing, pale rocky ravine & asymmetric headlands.
  corvoMountainMesh(b, lowPower);

  // 2. Jagged pale limestone rock spurs reinforcing both sides of the deep ravine & headland flanks.
  const cliffSpurs: Array<[number, number, number, number, number, number]> = [
    // South ravine cliff wall (facing north into the gorge)
    [-9.2, 6.2, 6.4, 2.9, 1.15, .4],
    [-1.5, 6.8, 7.3, 2.4, 1.05, 1.3],
    [-.6, 6.2, 8.2, 3.1, 1.1, 2.1],
    [-12.6, 7.6, 3.8, 2.3, 1.1, 3.0],
    // North ravine cliff wall (facing directly toward the hero camera & road!)
    [-10.4, -8.8, 6.5, 3.2, 1.15, .9],
    [-2, -9.2, 8.2, 2.15, 1.08, 1.8],
    [-.4, -8.4, 9.0, 3.3, 1.12, 2.7],
    [-13.2, -12.6, 5.2, 2.6, 1.18, 3.5],
    // Road-facing rocky flanks framing the north headland (staying low enough to keep the tree climb open!)
    [-12.8, -22.5, 4.4, 2.8, 1.25, 4.1],
    [-11.8, -28.5, 6.2, 3.1, 1.22, 4.9],
    // Ravine gorge floor boulders
    [-8.5, -1.6, 2.6, 1.5, 1.15, 5.4],
    [-3.2, .8, 2.9, 1.7, 1.1, 6.1],
  ];
  for (const [ax, az, top, width, depth, phase] of cliffSpurs) {
    corvoCliffSpur(b, ax, az, top, width, depth, phase, lowPower);
  }

  // 3. Visually continuous scenic trails connecting road meadow -> lodge -> hillside steps -> bridge -> giant tree.
  corvoTrails(b, lowPower);

  // 4. Dadan's broad low rustic bandit lodge & X-braced lookout tower nestled in the low clearing.
  dadanHideout(b, -9.2, 1.95, 18.8, lowPower);

  // 5. Sagging rope suspension bridge spanning the deep rocky ravine between anchored cliff pylons.
  corvoRopeBridge(b, lowPower);

  // 6. Massive contorted giant tree, continuous trunk climb, and handmade curved-board treehouse hideout.
  corvoGiantTree(b, -1.6, corvoSurfaceY(-1.6, -19.5), -19.5, lowPower);

  // 7. Tropical jungle palms framing Dadan's lodge clearing (ref 1 & ref 2), clear of the front facade!
  const palms: Array<[number, number, number, number]> = [
    [-10.6, 27.6, 7.6, 2.6],
    [-7.4, 28.4, 8.4, 2.2],
    [-3.6, 15.8, 7.8, 1.9],
    [-3.2, 22.8, 8.2, 2.4],
  ];
  for (const [px, pz, h, lean] of palms) {
    corvoPalm(b, px, corvoSurfaceY(px, pz), pz, h, lean, lowPower);
  }

  // 8. Dense multi-layered mountain forest canopy framing the ridges, ravine tops & backdrop
  //    while strictly keeping sightlines open to the lodge front, ravine bridge, tree climb & treehouse.
  const trees: Array<[number, number, number]> = [
    // Northern mountain crest behind the giant tree
    [4.6, -33.2, 6.4], [8.8, -31.0, 6.8], [1.4, -32.4, 5.8], [6.4, -26.8, 7.2],
    [10.2, -23.4, 6.6], [4.8, -22.2, 6.2], [8.6, -16.8, 6.8], [3.6, -14.2, 5.6],
    [-7.8, -29.8, 5.6], [-4.2, -28.6, 6.1], [-10.8, -33.5, 5.2],
    // Continuous forested mountain saddle behind the deep ravine
    [7.4, -10.4, 6.4], [9.6, -5.2, 6.9], [6.2, -2.4, 5.8], [9.8, 1.4, 6.7],
    [7.2, 5.8, 6.2], [9.4, 10.6, 6.8], [4.4, 11.4, 5.5],
    // Southern forested slopes framing behind & south of Dadan's lodge clearing
    [6.4, 16.4, 6.8], [9.6, 20.8, 7.2], [4.8, 22.8, 6.4], [8.2, 27.2, 6.6],
    [3.4, 28.8, 6.0], [-1.8, 29.8, 5.8], [-6.8, 31.6, 5.5], [-11.8, 30.8, 5.0],
    [6.0, 32.4, 5.8],
  ];
  trees.forEach(([ax, az, height], index) => {
    if (b.distantLod && index % 2 === 1) return;
    corvoTree(b, ax, corvoSurfaceY(ax, az), az, height, index, lowPower);
  });

  // 9. Thick cliff-draping vegetation hedges along both pale ravine rims & ravine floor undergrowth (ref 4).
  const shrubs: Array<[number, number, number]> = [
    // Ravine north & south cliff rim vegetation
    [-8.6, -9.4, 1.35], [-2.2, -9.2, 1.45], [-7.8, 7.4, 1.3], [-1.6, 7.6, 1.4],
    [2.4, -7.8, 1.65], [2.6, 6.6, 1.55], [-11.6, -10.4, 1.2], [-11.2, 8.8, 1.15],
    // Deep ravine floor jungle foliage
    [-10.2, -2.6, 1.3], [-6.4, 1.8, 1.45], [-2.4, -3.2, 1.5], [1.2, -1.0, 1.75],
    [-12.8, 1.2, 1.2], [-4.2, 3.2, 1.25],
    // Lush clearing rim & embankment shrubs framing the lodge
    [-13.8, 25.4, 1.25], [-12.2, 26.8, 1.35], [-5.4, 26.4, 1.45], [-4.8, 12.2, 1.35],
    [-14.2, 13.4, 1.1],
    // Mossy undergrowth around the north headland (staying low and off the climb path!)
    [-8.2, -14.8, 1.15], [-7.4, -22.2, 1.35], [1.8, -17.2, 1.45],
  ];
  shrubs.forEach(([ax, az, radius], index) => {
    if (b.distantLod && index % 2 === 1) return;
    corvoBush(b, ax, corvoSurfaceY(ax, az), az, radius, index, lowPower);
  });
}

const BUILDERS = [alabasta, waterSeven, skypiea, wano, drum, egghead, elbaf, eniesLobby, montCorvo];
export const SET_PIECE_OFFSET_X = 33;

/** Inverse une géométrie en miroir sur X (gauche <-> droite) en préservant le sens FrontSide des triangles et des normales. */
function mirrorGeometryX(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute("position");
  if (pos) {
    for (let i = 0; i < pos.count; i++) pos.setX(i, -pos.getX(i));
    pos.needsUpdate = true;
  }
  const norm = geometry.getAttribute("normal");
  if (norm) {
    for (let i = 0; i < norm.count; i++) norm.setX(i, -norm.getX(i));
    norm.needsUpdate = true;
  }
  const index = geometry.getIndex();
  if (index) {
    for (let i = 0; i + 2 < index.count; i += 3) {
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      index.setX(i + 1, c);
      index.setX(i + 2, b);
    }
    index.needsUpdate = true;
  } else if (pos) {
    for (const attr of Object.values(geometry.attributes)) {
      if (!(attr instanceof THREE.BufferAttribute)) continue;
      const itemSize = attr.itemSize;
      const arr = attr.array as Float32Array;
      for (let i = 0; i + 2 < attr.count; i += 3) {
        const o1 = (i + 1) * itemSize;
        const o2 = (i + 2) * itemSize;
        for (let k = 0; k < itemSize; k++) {
          const tmp = arr[o1 + k];
          arr[o1 + k] = arr[o2 + k];
          arr[o2 + k] = tmp;
        }
      }
      attr.needsUpdate = true;
    }
  }
  mirrorSceneryPartsX(geometry);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

function mirrorBatchesX(batches: SceneryBatch[]): SceneryBatch[] {
  for (const batch of batches) mirrorGeometryX(batch.geometry);
  return batches;
}

/** Geometry is local to an island; every authored vertex stays clear of the road. */
export function createOnePieceScenery(zone: number, lowPower = false, distantLod = false): SceneryBatch[] {
  const builder = new Builder(false, distantLod);
  BUILDERS[Math.max(0, Math.min(BUILDERS.length - 1, zone))](builder, lowPower);
  return mirrorBatchesX(builder.finish());
}

function dune(b: Builder, x: number, z: number, scale: Point, lowPower: boolean) {
  const [width, height, depth] = scale;
  const samples = b.distantLod ? 4 : lowPower ? 10 : 14;
  const lines = b.distantLod ? 6 : 14;
  const crest = Math.sin(z * 0.054) * 0.82;
  const baseColor = new THREE.Color("#e5bd6a");
  const crestColor = new THREE.Color("#f1cb83");
  const leeColor = new THREE.Color("#d8a75d");
  const color = new THREE.Color();
  const positions: number[] = [], colors: number[] = [], indices: number[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = 2 * i / samples - 1;
    const px = x + t * width;
    const taper = Math.pow(Math.max(0, 1 - t * t), 0.7);
    const crestZ = z + crest * t + depth * .27 * t * t;
    for (let j = 0; j <= lines; j++) {
      const u = 2 * j / lines - 1;
      const pz = crestZ + u * depth * (u < 0 ? 1.16 : .61) * (.25 + .75 * taper);
      const rise = taper * Math.pow(1 - Math.abs(u), u < 0 ? 1.4 : .72);
      const y = sceneryTerrainHeight(0, px, pz) - .18 + height * rise;
      positions.push(px, y, pz);
      color.copy(baseColor).lerp(crestColor, rise * .75).lerp(leeColor, Math.max(0, u) * rise);
      colors.push(color.r, color.g, color.b);

      if (i === samples || j === lines) continue;
      const a = i * (lines + 1) + j;
      const next = a + lines + 1;
      indices.push(a, a + 1, next + 1, a, next + 1, next);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  b.add(geometry, "sandDune", [0, 0, 0]);
}

function alabastaMarketStall(b: Builder, x: number, z: number, angle: number, trade: MaterialKey, lowPower: boolean) {
  const y = sampleMaxTerrainHeight(0, x - 1.6, x + 1.6, z - 1.8, z + 1.8) - 0.15;
  b.box("sandstone", [x, y + 0.1, z], [3.8, 0.53, 3.25], [0, angle, 0]);
  const point = (u: number, h: number, v: number): Point => [
    x + Math.cos(angle) * u + Math.sin(angle) * v, y + h, z - Math.sin(angle) * u + Math.cos(angle) * v,
  ];
  for (const u of [-1.46, 1.46]) {
    for (const v of [-1.31, 1.31]) b.cylinder("wood", point(u, 1.29, v), 0.075, 0.1, 2.26, 6);
  }
  const stripes = b.distantLod ? 3 : 7;
  const stripeWidth = 3.43 / stripes;
  for (let stripe = 0; stripe < stripes; stripe++) {
    const u = (stripe - (stripes - 1) / 2) * stripeWidth;
    for (const v of [-0.75, 0.75]) {
      b.box(stripe % 2 ? "cream" : trade, point(u, 2.62, v), [stripeWidth - 0.003, 0.1, 1.64], [v < 0 ? -0.3 : 0.3, angle, 0]);
    }
    b.box(stripe % 2 ? "cream" : trade, point(u, 2.28, 1.48), [stripeWidth - 0.01, 0.24, 0.07], [0, angle, 0]);
  }
  b.box("wood", point(0, 1.03, 0.75), [2.28, 0.21, 0.75], [0, angle, 0]);
  b.box("sandLight", point(0, 0.64, 0.75), [2.03, 0.64, 0.6], [0, angle, 0]);
  if (!lowPower) {
    for (const [u, v, material] of [[-0.65, 0.0, "coral"], [0.05, 0.4, "turquoise"], [0.62, -0.25, "peach"]] as const) {
      b.cylinder(material, point(u, 1.36, v + 0.6), 0.16, 0.25, 0.39, 8);
    }
    b.sphere("lamp", point(-1.32, 2.05, 1.4), 0.15, [0.8, 1.2, 0.8], 7);
  }
}

/** Low, authored terrain details retain the route's open sightlines. */
export function createOnePieceForeground(zone: number, side: number, lowPower = false, distantLod = false): SceneryBatch[] {
  const b = new Builder(true, distantLod);
  if (zone === 0) {
    for (let i = 0; i < (lowPower ? 3 : 6); i++) {
      if (side < 0 && i === 1) continue;
      if (side > 0 && i === 3) continue;
      dune(b, side * (28 + (i % 2) * 9), -55 + i * 22, [8 + i % 3, 1.65 + i % 2 * 0.8, 5.8], lowPower);
    }
    if (side > 0) {
      alabastaMarketStall(b, 11.6, -13.1, -0.26, "coral", lowPower);
      alabastaMarketStall(b, 13.9, -17.5, 0.14, "turquoise", lowPower);
      oasisPalm(b, 17.1, sceneryTerrainHeight(0, 17.1, -20.1) - 0.1, -20.1, 4.65, lowPower);
      oasisPalm(b, 15.1, sceneryTerrainHeight(0, 15.1, 21.3) - 0.1, 21.3, 3.85, lowPower);
    }
    if (side < 0) {
      // Oasis de Yuba / Nanohana : bassin turquoise, écume, vrais palmiers à palmes et tentes de bazar.
      const oasisSeg = distantLod ? 10 : 24;
      b.add(new THREE.CylinderGeometry(5.3, 5.5, 0.24, oasisSeg), "water", [-28, 0.14, -32], [0, 0, 0], [1.2, 1, 0.96]);
      b.add(new THREE.TorusGeometry(5.35, 0.4, distantLod ? 4 : 6, oasisSeg), "sandLight", [-28, 0.24, -32], [Math.PI / 2, 0, 0], [1.2, 0.96, 0.72]);
      if (!lowPower) {
        b.add(new THREE.TorusGeometry(4.85, 0.12, 5, oasisSeg), "foam", [-28, 0.27, -32], [Math.PI / 2, 0, 0], [1.2, 0.96, 1]);
      }
      // Ruines d'Alabasta : une travée entière et un pan effondré marquent l'entrée du sanctuaire.
      const ruinBaseY = sampleMaxTerrainHeight(0, -34, -22, 33, 37, 2) - 0.1;
      b.box("sandstone", [-28.1, ruinBaseY / 2 + 0.18, 35], [10.6, ruinBaseY + 0.36, 3.2]);
      for (let i = 0; i < 4; i++) {
        const rx = -32 + i * 2.6;
        const colH = i < 3 ? 4.8 : 2.9;
        b.cylinder("sandstone", [rx, ruinBaseY + 0.36 + colH / 2, 35], 0.42, 0.54, colH, 8);
        b.box("cream", [rx, ruinBaseY + 0.55, 35], [1.32, 0.49, 1.28]);
        b.box("sandLight", [rx, ruinBaseY + 0.36 + colH + 0.18, 35], [1.3, 0.36, 1.2]);
      }
      b.box("sandstone", [-29.4, ruinBaseY + 5.75, 35], [6.6, 0.58, 1.15]);
      b.box("sandLight", [-29.4, ruinBaseY + 6.04, 35], [6.95, 0.19, 1.28]);
      for (const [rx, rz, tilt] of [[-25, 32.8, 0.24], [-34.6, 34.2, -0.3], [-22.4, 36.2, 0.48]]) {
        b.box("peach", [rx, sceneryTerrainHeight(0, rx, rz) + 0.18, rz], [1.05, 0.48, 0.64], [0.16, tilt, 0.24]);
      }
      for (const [px, pz, ph] of [[-22.0, -28.7, 4.4], [-33.7, -35.5, 4.6], [-34.3, -28.8, 3.7]]) {
        oasisPalm(b, px, sceneryTerrainHeight(0, px, pz) - 0.07, pz, ph, lowPower);
      }
      alabastaMarketStall(b, -23.2, -21.4, 0.18, "coral", lowPower);
      alabastaMarketStall(b, -31.4, -19.0, -0.12, "turquoise", lowPower);
      if (!lowPower) {
        for (const [px, pz, ph] of [[-23.0, -35.8, 3.8], [-28.5, -38.2, 4.2]]) {
          oasisPalm(b, px, sceneryTerrainHeight(0, px, pz) - 0.05, pz, ph, false);
        }
        // Ponéglyphe royal d'Alabasta encadré de deux braseros devant les ruines.
        const poneY = sceneryTerrainHeight(0, -28.1, 32.2) - 0.02;
        b.box("dark", [-28.1, poneY + 1.05, 32.2], [1.5, 2.1, 1.5]);
        b.box("gold", [-27.32, poneY + 1.12, 32.2], [0.06, 1.35, 0.95]);
        for (const bz of [30.2, 34.2]) {
          b.cylinder("sandstone", [-26.2, poneY + 0.55, bz], 0.26, 0.34, 1.1, 6);
          b.sphere("lamp", [-26.2, poneY + 1.25, bz], 0.26);
        }
      }
    }
  }
  if (zone === 1) {
    const x = side * 22;
    // Canal vénitien turquoise avec berges en pierre claire, bordure d'écume et bornes d'amarrage.
    b.box("water", [x, 0.13, 0], [3.6, 0.12, 144]);
    for (const offset of [-2.1, 2.1]) {
      b.box("cream", [x + offset, 0.22, 0], [0.53, 0.36, 144]);
      b.box("sandLight", [x + offset, 0.43, 0], [0.67, 0.1, 144]);
      b.box("blueHouse", [x + offset * .92, 0.26, 0], [0.28, 0.09, 144]);
    }
    if (!lowPower) {
      for (let ripple = 0; ripple < 16; ripple++) {
        const az = -68 + ripple * 8.6;
        const ax = x + Math.sin(ripple * 2.4) * 1.45;
        const length = 1.45 + ripple % 3 * 0.8;
        b.curve(ripple % 4 === 0 ? "foam" : "turquoise", [[ax, 0.192, az - length],
          [ax + 0.22, 0.207, az], [ax - 0.06, 0.193, az + length]], 0.027, 4);
      }
      // Réverbères vénitiens et bornes d'amarrage le long de la promenade du canal.
      for (let z = -56; z <= 56; z += 28) {
        if (Math.abs(z + 44) < 6 || Math.abs(z - 37) < 6) continue;
        const px = x - side * 2.25;
        b.cylinder("dark", [px, 1.55, z], 0.06, 0.09, 2.6, 6);
        b.sphere("lamp", [px, 2.92, z], 0.22);
        b.cylinder("wood", [x - side * 1.9, 0.45, z + 6], 0.11, 0.13, 0.6, 6);
      }
    }
    // Ponts vénitiens arqués en pierre enjambant le canal.
    for (const z of [-44, 37]) {
      venetianBridge(b, x, z, lowPower);
    }
    // Gondoles Yagara Bull glissant sur les canaux.
    if (!lowPower) {
      yagaraGondola(b, x, 0.12, -18, 1, "coral", lowPower);
      // Sur la rive du chantier, laisser libre le quai et sa gondole amarrée à z = 11,8.
      yagaraGondola(b, x, 0.12, side > 0 ? 24 : 14, -1, "blueHouse", lowPower);
    }
    if (side > 0) {
      const quarter = [
        [32.15, -45.4, 4.1, 5.5, "cream", false],
        [30.44, -40.8, 4.55, 7.7, "coral", true],
        [29.73, -35.95, 4.22, 6.28, "blueHouse", false],
        [28.85, -31.3, 4.21, 5.3, "peach", false],
        [28.94, -26.65, 4.38, 6.7, "coral", false],
      ] as const;
      quarter.forEach(([hx, hz, width, height, color, domed], i) => {
        if (b.distantLod && i % 2 === 0) return;
        const foundation = sampleMaxTerrainHeight(1, hx - width / 2, hx + width / 2, hz - width / 2, hz + width / 2, 2);
        b.box("sandLight", [hx, foundation / 2, hz], [width + 0.24, foundation + 0.27, width * .84 + 0.25]);
        venetianHouse(b, hx, foundation + 0.08, hz, width, height, color, lowPower, domed);
      });
      b.box("cream", [x + 4.23, .32, -34.9], [2.83, .39, 27.1]);
      b.box("wood", [x + 3.27, .61, -32.9], [0.74, .19, 5.6]);
    }
    if (side < 0) {
      // Quartier vénitien dense sur la berge ouest face à la cité-fontaine.
      const westHouses: Array<[number, number, number, number, MaterialKey, boolean]> = [
        [-31.5, -56, 4.4, 6.2, "coral", false],
        [-34.5, -36, 4.8, 8.0, "peach", true],
        [-31.0, -18, 4.2, 5.8, "blueHouse", false],
        [-35.0, -2, 5.0, 9.2, "cream", true],
        [-31.8, 16, 4.5, 6.6, "coral", false],
        [-34.8, 34, 4.7, 7.8, "blueHouse", false],
        [-32.0, 52, 4.4, 6.0, "peach", false],
      ];
      westHouses
        .filter((_, i) => !lowPower || i % 2 === 0)
        .forEach(([hx, hz, hw, hh, col, domed]) => {
          const hy = sceneryTerrainHeight(1, hx, hz) - 0.12;
          venetianHouse(b, hx, hy, hz, hw, hh, col, lowPower, domed, 1);
        });
      // Voie ferrée maritime du Puffing Tom sur viaduc en bois + rails métalliques.
      for (const rx of [-43, -41.2]) b.box("metal", [rx, 1.2, 1], [0.14, 0.16, 120]);
      for (let i = 0; i < (lowPower ? 8 : 16); i++) {
        const z = -56 + i * (lowPower ? 16 : 7.5);
        b.box("wood", [-42.1, 1.02, z], [3.5, 0.22, 0.62]);
        if (i % 2 === 0) {
          b.cylinder("wood", [-43.1, 0.26, z], 0.22, 0.28, 1.72, 6);
          b.cylinder("wood", [-41.1, 0.26, z], 0.22, 0.28, 1.72, 6);
        }
      }
      if (!lowPower) {
        // Puffing Tom (Train des Mers) : proue requin emblématique, chaudière cerclée d'or, panache de vapeur et 2 wagons.
        b.box("dark", [-42.1, 2.02, -12], [2.2, 1.55, 5.6]);
        b.cylinder("dark", [-42.1, 2.48, -15.0], 0.88, 0.92, 3.0, 12, [Math.PI / 2, 0, 0]);
        // Bagues dorées sur la chaudière et chasse-vagues avant.
        for (const bz of [-14.0, -15.4]) b.ring("gold", [-42.1, 2.48, bz], 0.9, 0.08, [0, 0, 0]);
        b.box("vermilion", [-42.1, 1.62, -16.75], [2.1, 0.72, 1.2], [0.35, 0, 0]);
        // Cheminée + panache de vapeur blanche.
        b.cylinder("vermilion", [-42.1, 3.65, -15.4], 0.34, 0.24, 1.35, 8);
        b.sphere("cloud", [-42.1, 4.75, -14.8], 0.85, [1.0, 0.7, 1.2]);
        b.sphere("cloud", [-42.1, 5.45, -13.2], 1.1, [1.05, 0.72, 1.35]);
        b.sphere("cloud", [-42.1, 6.0, -11.1], 1.25, [1.1, 0.68, 1.5]);
        // Phare avant lumineux + cabine vitrée.
        b.sphere("lamp", [-42.1, 2.48, -16.6], 0.34);
        b.box("lamp", [-42.1, 2.38, -10.8], [2.24, 0.56, 1.6]);
        // 2 wagons passagers bleus et crème avec fenêtres illuminées.
        for (const wz of [-5.2, 1.2]) {
          b.box("metal", [-42.1, 1.58, wz - 3.2], [0.55, 0.24, 1.4]);
          b.box("blueHouse", [-42.1, 2.08, wz], [2.1, 1.55, 5.1]);
          b.box("cream", [-42.1, 2.92, wz], [2.22, 0.22, 5.25]);
          for (const fz of [-1.4, 0, 1.4]) {
            b.box("lamp", [-42.1, 2.18, wz + fz], [2.16, 0.55, 0.85]);
          }
        }
      }
    }
  }
  if (zone === 2) {
    // Bancs de nuages d'îles célestes le long de la Mer Blanche-Blanche.
    const shoals = [[27, -54, 6.7], [36, -37, 5], [25, -18, 5.3], [40, -7, 7.1], [27, 21, 5.1], [39, 43, 6.2], [25, 55, 4.7]];
    for (const [i, [bankX, z, width]] of shoals.entries()) {
      if (lowPower && i % 2) continue;
      const x = side * bankX;
      b.sphere("cloudShade", [x, .31, z], 1, [width, 1.12 + i % 2 * .64, width * .88], 9);
      b.sphere("cloud", [x + side * 2.61, 1.1 + i % 2 * .54, z + 1.65], 1, [width * .71, 1.05 + i % 2 * .47, width * .68], 9);
      if (!lowPower) b.sphere("cloud", [x - side * .99, .66, z - 1.45], 1, [width * .48, .82, width * .56], 8);
    }
    if (side < 0) {
      const milkyRoad: Array<[number, number]> = [[-29, -59], [-34.6, -33], [-30.3, -15], [-26.2, 1], [-31.1, 22], [-36.3, 48], [-33.8, 61]];
      const segments = lowPower ? 20 : 37;
      sceneryRibbon(b, "cloudShade", milkyRoad.map(([x, z]) => [x, .47, z]), 6.8, segments);
      sceneryRibbon(b, "cloud", milkyRoad.map(([x, z]) => [x, .53, z]), 5.75, segments);
      sceneryRibbon(b, "foam", milkyRoad.map(([x, z]) => [x, .575, z]), 4.60, segments);
      sceneryRibbon(b, "water", milkyRoad.map(([x, z]) => [x, .612, z]), 3.64, segments);
      skyPortGate(b, -34.5, -26.5, lowPower);
      if (!lowPower) {
        // Petites maisons-nuages arrondies d'Angel Island (Lovely Street) + Waver sur la Milky Road.
        for (const [hx, hz, size, roofMat] of [[-23.5, -39, 1.0, "blueHouse"], [-23.8, 16.8, 1.2, "blossomLight"], [-26.0, 22, .76, "turquoise"]] as Array<[number, number, number, MaterialKey]>) {
          b.sphere("cloud", [hx, .73, hz], 2.36 * size, [1.23, .42, 1.1], 9);
          b.cylinder("cream", [hx, 1.91 * size, hz], 1.55 * size, 1.67 * size, 2.04 * size, 10);
          b.dome(roofMat, [hx, 2.98 * size, hz], 1.69 * size, [1.1, .83, 1.13]);
          b.ring("cloud", [hx, 3.0 * size, hz], 1.73 * size, .19 * size);
          b.box("wood", [hx + 1.65 * size, 1.53 * size, hz], [.14, 1.1 * size, .79 * size]);
          b.box("lamp", [hx + 1.58 * size, 2.29 * size, hz + .6 * size], [.12, .48 * size, .39 * size]);
        }
        // Waver (bateau à Dial) glissant sur la Milky Road.
        b.sphere("cream", [-26.15, .81, .4], .73, [.74, .40, 1.8], 9);
        b.sphere("turquoise", [-26.15, 1.14, -.11], .56, [.62, .68, 1.44], 9);
        b.sphere("gold", [-26.15, 1.01, 1.66], .21, [.89, .8, 1], 8);
      }
    } else if (!lowPower) {
      // Côté Upper Yard : affleurements de Vearth (terre + jungle dense) et pierres dorées de Shandora.
      for (const [vx, vz] of [[25.5, -38], [26.5, 36]]) {
        b.sphere("elbafCliff", [vx, 0.55, vz], 4.2, [1.25, 0.42, 1.15]);
        b.sphere("foliageDeep", [vx - 1.1, 1.65, vz - 0.8], 2.1, [1.2, 0.65, 1.1]);
        b.sphere("leaf", [vx + 1.4, 1.55, vz + 0.9], 1.75, [1.15, 0.62, 1.1]);
        b.box("rock", [vx, 1.45, vz], [2.4, 0.9, 2.2]);
        b.box("gold", [vx, 1.96, vz], [2.5, 0.14, 2.3]);
      }
    }
  }
  if (zone === 3) {
    // Integrated terraced rice paddies placed only in open countryside flats (never colliding with Wano's main landmarks).
    const paddies: Array<[number, number, number, number, boolean]> = side > 0
      ? [
          [14.8, -45.5, 6.8, 8.8, true],
          [18.8, 54.0, 10.2, 9.0, true],
          [22.8, 64.0, 11.2, 8.4, false],
        ]
      : [
          [-35.8, -50.5, 11.6, 9.8, true],
          [-34.2, -25.0, 10.8, 9.6, false],
          [-34.6, 25.5, 11.2, 9.6, true],
          [-35.6, 50.0, 11.6, 9.8, true],
        ];
    for (const [i, [px, pz, w, d, keepLow]] of paddies.entries()) {
      if (lowPower && !keepLow) continue;
      const paddyY = sampleMaxTerrainHeight(3, px - w / 2, px + w / 2, pz - d / 2, pz + d / 2) + 0.08;
      b.box("sandstone", [px, paddyY / 2 - 0.12, pz], [w, paddyY + 0.24, d]);
      b.box(i % 2 === 0 ? "turquoise" : "leaf", [px, paddyY + 0.035, pz], [w - 0.82, 0.10, d - 0.72]);
      for (const offset of [-1, 1]) {
        b.box("leafLight", [px, paddyY + 0.10, pz + offset * (d / 2 - 0.24)], [w, 0.26, 0.50]);
        b.box("leafLight", [px + offset * (w / 2 - 0.24), paddyY + 0.10, pz], [0.48, 0.26, d]);
      }
      if (!distantLod) {
        const rows = lowPower ? 3 : 5;
        for (let row = 0; row < rows; row++) {
          const rowX = px + w * (row / rows * 0.80 - 0.30);
          b.box(row % 2 ? "elbafGrass" : "leafLight", [rowX, paddyY + 0.125, pz], [0.36, 0.22, d * 0.82]);
        }
      }
    }

    if (side > 0) {
      // West roadside foreground framing the north/south Capital of Flowers entrances (clear of road & front machiya eaves).
      if (!distantLod) {
        for (const [i, [sx, sz, mat]] of ([
          [11.4, -24.2, "wanoRed"],
          [11.4, 24.2, "wanoIndigo"],
        ] as Array<[number, number, MaterialKey]>).entries()) {
          if (lowPower && i === 1) continue;
          wanoStall(b, sx, sceneryTerrainHeight(3, sx, sz) - 0.04, sz, -1, mat, lowPower);
        }
        if (!lowPower) {
          for (const lz of [-28, -16.5, -2.6, 2.6, 16.5, 28]) {
            const ly = sceneryTerrainHeight(3, 9.75, lz) - 0.04;
            b.cylinder("wood", [9.75, ly + 1.55, lz], 0.08, 0.11, 3.2, 6);
            b.sphere("lamp", [9.75, ly + 3.15, lz], 0.34, [0.85, 1.15, 0.85], 6);
            b.cylinder("wanoRed", [9.75, ly + 3.52, lz], 0.20, 0.20, 0.11, 6);
          }
        }
      }
    }

    if (side < 0) {
      // East-side Flower Capital neighborhood strip (kept low south of z = +25 so the main camera at [29, 23, 48] stays clear).
      sceneryRibbon(b, "corvoDirt", [[-18.2, 0, -34], [-18.8, 0, -18], [-19.4, 0, 0], [-18.6, 0, 18], [-19.2, 0, 26]], 2.2, lowPower ? 12 : 20,
        (x, z) => sceneryTerrainHeight(3, x, z) + 0.06);

      // O-Tsuru's Teahouse & varied multicolored machiya houses facing the bus road (+X authored -> -X world).
      type EastHouse = [x: number, z: number, w: number, h: number, d: number, roof: MaterialKey, wall: MaterialKey, twoStory: boolean, keepLow: boolean];
      const eastHouses: EastHouse[] = [
        [-26.5, 4.0, 5.4, 4.3, 4.8, "jadeRoof", "cream", true, true],
        [-25.8, -5.2, 4.0, 3.6, 3.8, "wanoIndigo", "castle", false, true],
        [-26.4, 15.2, 4.4, 3.8, 4.0, "wanoPlum", "cream", true, true],
        [-24.2, -21.8, 4.2, 3.5, 3.8, "corvoRoof", "sandLight", false, false],
        [-14.6, -15.6, 3.4, 3.2, 3.5, "wanoIndigo", "cream", false, true],
        [-14.4, -3.4, 3.5, 3.7, 3.6, "wanoPlum", "castle", false, false],
        [-14.6, 8.8, 3.4, 3.3, 3.5, "corvoRoof", "cream", false, false],
      ];
      for (const [hx, hz, hw, hh, hd, roof, wall, twoStory, keepLow] of eastHouses) {
        if (lowPower && !keepLow) continue;
        const hy = sceneryTerrainHeight(3, hx, hz) - 0.05;
        machiyaHouse(b, hx, hy, hz, hw, hh, hd, 1, lowPower, roof, wall, twoStory);
      }

      // Roadside market stalls facing the bus.
      if (!distantLod) {
        const eastStalls: Array<[number, number, MaterialKey]> = [
          [-12.4, -9.8, "wanoRed"],
          [-12.4, 2.4, "wanoIndigo"],
          [-12.4, 14.4, "wanoPlum"],
        ];
        for (const [i, [sx, sz, mat]] of eastStalls.entries()) {
          if (lowPower && i === 2) continue;
          wanoStall(b, sx, sceneryTerrainHeight(3, sx, sz) - 0.04, sz, 1, mat, lowPower);
        }
      }

      // Blooming pink sakura trees nestled among the east neighborhood.
      const eastSakuras: Array<[number, number, number, boolean]> = [
        [-26.8, -14.8, 4.2, true],
        [-21.2, 12.2, 3.6, true],
        [-32.5, 22.0, 4.0, false],
      ];
      for (const [sx, sz, size, keepLow] of eastSakuras) {
        if (lowPower && !keepLow) continue;
        cherryTree(b, sx, sceneryTerrainHeight(3, sx, sz) - 0.05, sz, size, lowPower);
      }

      // Vermilion Torii gate framing the north east-side approach.
      const toriiZ = -31.8;
      const toriiY = sceneryTerrainHeight(3, -19.5, toriiZ) - 0.06;
      for (const tz of [toriiZ - 2.0, toriiZ + 2.0]) {
        b.cylinder("rock", [-19.5, toriiY + 0.30, tz], 0.38, 0.48, 0.9, 8);
        b.cylinder("wanoRed", [-19.5, toriiY + 3.0, tz], 0.24, 0.34, 5.6, 8);
      }
      b.box("wanoRed", [-19.5, toriiY + 5.1, toriiZ], [0.46, 0.34, 5.2]);
      b.box("gold", [-19.38, toriiY + 5.5, toriiZ], [0.20, 0.72, 0.56]);
      b.curve("wanoIndigo", [[-19.5, toriiY + 5.95, toriiZ - 3.2], [-19.5, toriiY + 5.55, toriiZ], [-19.5, toriiY + 5.95, toriiZ + 3.2]], 0.26, 10);

      if (!lowPower && !distantLod) {
        // Pink sakura petal carpets & stone toro lanterns along the village path.
        for (const [px, pz] of [[-26.8, -14.8], [-21.2, 12.2]]) {
          for (let petal = 0; petal < 6; petal++) {
            const x = px + Math.cos(petal * 2.39) * (1.0 + petal * 0.35);
            const z = pz + Math.sin(petal * 2.39) * (1.0 + petal * 0.30);
            b.sphere("blossomLight", [x, sceneryTerrainHeight(3, x, z) + 0.03, z], 0.48, [1.35, 0.10, 0.76], 6);
          }
        }
        for (const lz of [-24, -10, 4, 16]) {
          const lanternY = sceneryTerrainHeight(3, -21.2, lz) - 0.04;
          b.cylinder("rock", [-21.2, lanternY + 0.75, lz], 0.20, 0.28, 1.55, 6);
          b.box("lamp", [-21.2, lanternY + 1.75, lz], [0.48, 0.52, 0.48]);
          b.box("rock", [-21.2, lanternY + 2.12, lz], [0.76, 0.22, 0.76]);
        }
      }
    }
  }
  if (zone === 4) {
    for (let i = 0; i < (lowPower ? 3 : 5); i++) {
      const x = side * (27 + i % 3 * 7), z = -51 + i * (lowPower ? 44 : 24);
      const y = sceneryTerrainHeight(4, x, z) - .18;
      b.sphere("castle", [x, y, z], 1, [6.9, 1.04 + i % 2 * .64, 5.45], 9);
      b.sphere("snow", [x + side * .81, y + .24, z - .48], 1, [6.55, .91 + i % 2 * .53, 5.12], 9);
    }
    if (side < 0) {
      // A sparse blue-green forest, with heavy, layered snow caps.
      for (let i = 0; i < (lowPower ? 4 : 8); i++) {
        const x = -27 - (i % 3) * 6, z = -55 + i * (lowPower ? 31 : 15);
        const size = .77 + (i % 3) * .19, y = sceneryTerrainHeight(4, x, z) - .10;
        b.cylinder("wood", [x, y + size, z], .18, .30, size * 2, 6);
        for (let tier = 0; tier < 3; tier++) {
          const tx = x + size * tier * .06, tz = z + size * tier * .11;
          b.cylinder("pine", [tx, y + size * (2.1 + tier * 1.5), tz], .08, size * (2.4 - tier * .5), size * 3, 8);
          b.cylinder("snow", [tx - .06, y + size * (2.78 + tier * 1.5), tz], 0, size * (1.78 - tier * .42), size * 1.82, 8);
        }
      }
      const trail: Array<[number, number]> = [[-24.8, -49], [-23.8, -34], [-22.4, -17], [-23.1, 0], [-23.8, 16], [-22.8, 32], [-24.3, 48]];
      sceneryRibbon(b, "castle", trail.map(([x, z]) => [x, 0, z]), 2.45, lowPower ? 80 : 128,
        (x, z) => sceneryTerrainHeight(4, x, z) + .065);
      drumCottage(b, -29, sceneryTerrainHeight(4, -29, -22) - .1, -22, 1.16, 1, lowPower, false);
      if (!lowPower) {
        drumCottage(b, -31, sceneryTerrainHeight(4, -31, 22) - .1, 22, 1.13, 1, false, true);
        for (const z of [-42, -14, 14, 42]) {
          const x = -21.45;
          const ly = sceneryTerrainHeight(4, x, z) - .04;
          b.cylinder("wood", [x, ly + 1.1, z], .10, .145, 2.2, 6);
          b.box("wood", [x, ly + 2.13, z], [.49, .15, .49]);
          b.box("lamp", [x, ly + 2.4, z], [.37, .44, .37]);
          b.cylinder("dark", [x, ly + 2.68, z], .12, .43, .22, 5);
          b.cylinder("snow", [x, ly + 2.75, z], .07, .35, .19, 5);
        }
      }
    }
  }
  if (zone === 5) {
    const sidewalk = side * 13.2;
    for (let i = 0; i < 22; i++) {
      const z = -63 + i * 6;
      const h = sampleMaxTerrainHeight(5, sidewalk - 1.9, sidewalk + 1.9, z - 3, z + 3) + 0.12;
      b.box("eggIndigo", [sidewalk, h / 2, z], [3.83, h, 6]);
      b.box(i % 3 === 1 ? "cloudShade" : "snow", [sidewalk, h + .055, z], [3.55, .12, 5.94]);
      b.box("eggAqua", [sidewalk - side * 1.72, h + .13, z], [.15, .076, 5.37]);
      if (i % 3 === 1) eggheadWalkLight(b, sidewalk + side * 1.54, h + .1, z);
    }
    for (const z of [-49, -28, -10, 12, 36, 55]) {
      const h = sampleMaxTerrainHeight(5, side * 17.4 - 1.9, side * 17.4 + 1.9, z - 1.9, z + 1.9) + 0.34;
      b.cylinder("eggIndigo", [side * 17.4, h / 2, z], 1.84, 1.74, h, 10);
      b.cylinder("snow", [side * 17.4, h + .035, z], 1.86, 1.82, .18, 10);
      b.cylinder("leaf", [side * 17.4, h + .11, z], 1.57, 1.61, .075, 10);
      eggheadPalm(b, side * 17.4, z, Math.abs(z) > 25 ? 4.6 : 3.25, lowPower, h + .1);
      if (!lowPower) {
        b.sphere("eggRed", [side * 16.65, h + .2, z + .7], .38, [1.4, .45, .86], 7);
        b.sphere("eggYellow", [side * 17.65, h + .18, z - .9], .35, [1.2, .4, .82], 7);
      }
    }
    if (side > 0) {
      const h = sampleMaxTerrainHeight(5, 13.6, 19.3, -2.35, 2.35) + .13;
      b.box("eggIndigo", [16.4, h / 2, 0], [5.65, h, 4.7]);
      b.box("snow", [16.4, h + .07, 0], [5.65, .14, 4.46]);
      for (const z of [-2.27, 2.27]) b.box("eggAqua", [16.4, h + .17, z], [5.65, .08, .11]);
      const wingY = sceneryTerrainHeight(5, 24.7, -39.8) - .1;
      eggheadResearchWing(b, 24.7, wingY, -39.8, 8.6, 4.6, "eggOrange", -1, lowPower);
    } else {
      eggheadResearchWing(b, -26.4, sceneryTerrainHeight(5, -26.4, -23) - .09, -23, 11.6, 6.38, "eggCobalt", 1, lowPower);
      eggheadResearchWing(b, -28, sceneryTerrainHeight(5, -28, 12) - .09, 12, 10.8, 6.3, "eggRed", 1, lowPower);
      eggheadTower(b, -33, 32, 3.45, 10.8, "eggCobalt", "eggIndigo", lowPower, 1);
      eggheadTube(b, [[-25.3, 5.75, -23], [-21.5, 7.45, -14], [-21, 7.65, -1], [-25.5, 5.7, 11]], .59, lowPower);
      for (const [x, y, z] of [[-21.5, 6.88, -14], [-21, 7.08, -1]]) {
        b.cylinder("snow", [x, y / 2, z], .19, .29, y, 10);
        b.box("eggIndigo", [x, y, z], [.98, .21, .5]);
      }
    }
  }
  if (zone === 6) {
    const pathX = side * 20;
    for (let i = 0; i < 24; i++) {
      const z = -56.5 + i * 4.92;
      if (side > 0 && z > -4 && z < 9) continue;
      const trailX = pathX + Math.sin(z * .12) * .52;
      const h = sampleMaxTerrainHeight(6, trailX - 1.5, trailX + 1.5, z - 2.6, z + 2.6) + .07;
      b.box("sandLight", [trailX, h / 2, z], [2.9, h, 4.98]);
    }
    for (const [offset, z, height] of [[2.9, -53, 4.1], [6.17, -38, 5.6], [3.8, -15, 4.85],
      [5.6, 12.5, 5.0], [2.2, 29, 4.4], [6.1, 50, 5.9]]) {
      const x = side * (20 + offset);
      elbafPine(b, x, sceneryTerrainHeight(6, x, z) - .04, z, height);
      if (!lowPower && (z < -25 || z > 25)) {
        const neighboringX = x + side * 2.3;
        const neighboringZ = z + 3.6;
        elbafPine(b, neighboringX, sceneryTerrainHeight(6, neighboringX, neighboringZ) - .045, neighboringZ, height * .63);
      }
    }
    if (side < 0) {
      elbafTerrace(b, -33.4, -22, -.17, 3.1, 6.2, 8.2, lowPower);
      elbafTerrace(b, -34.9, 15, -.17, 4.1, 6.3, 8.8, lowPower);
      elbafLodge(b, -33.9, 3.27, -23, 3.25, lowPower, 1, "jadeRoof");
      elbafLodge(b, -35.1, 4.28, 16, 3.9, lowPower, 1);
      elbafLodge(b, -27.1, sceneryTerrainHeight(6, -27.1, 25.7) - 0.04, 25.7, 3.1, lowPower, 1);
      elbafPine(b, -34.9, 4.19, 20.7, 4.85);
      elbafPine(b, -32.2, 3.25, -27.6, 3.9);
      ropeBridge(b, -33.9, -15.6, 7.9, 3.23, 4.26, lowPower);
      if (!lowPower) {
        const drakkarY = sceneryTerrainHeight(6, -41.4, 34);
        b.sphere("wood", [-41.4, drakkarY + .45, 34], 1.36, [1.1, .6, 3.25]);
        b.sphere("elbafBark", [-41.4, drakkarY + .82, 34], 1.41, [1.1, .28, 3.27]);
        b.sphere("sandstone", [-41.4, drakkarY + 1.08, 34], 1.32, [.91, .095, 3.12], 10);
        b.cylinder("elbafBark", [-41.4, drakkarY + 2.6, 34], .12, .16, 4.4, 8);
        elbafBeam(b, "wood", [-41.4, drakkarY + 4.81, 31.52], [-41.4, drakkarY + 4.81, 36.49], .082, 1);
        for (let i = 0; i < 7; i++) {
          const dx = (i - 3) / 3;
          b.box(i % 2 ? "cream" : "vermilion", [-41.44 + (1 - dx * dx) * .34, drakkarY + 3.5 + dx * dx * .13, 34 + dx * 1.94],
            [.12, 2.45 - dx * dx * .21, .71], [.075, dx * .28, -.16]);
        }
        b.curve("elbafBark", [[-41.4, drakkarY + .71, 30.25], [-41.4, drakkarY + 1.65, 29.74],
          [-41.4, drakkarY + 2.31, 29.32], [-41.4, drakkarY + 2.62, 29.96]], .22, 10);
        b.sphere("oldGold", [-41.4, drakkarY + 2.65, 29.94], .32, [.73, .84, 1.45], 8);
        for (const sz of [32.4, 34.0, 35.6]) {
          for (const sideS of [-1, 1]) {
            b.cylinder("gold", [-41.4 + sideS * 1.28, drakkarY + 0.72, sz], .32, .32, .08, 8, [0, 0, Math.PI / 2]);
          }
        }
        // Pierres runiques lumineuses et braseros nordiques bordant le chemin.
        for (const rz of [-36, -6, 20]) {
          const ry = sceneryTerrainHeight(6, -17.8, rz) - 0.04;
          b.cylinder("rock", [-17.8, ry + 1.15, rz], .28, .44, 2.3, 6);
          b.box("neonCyan", [-17.42, ry + 1.35, rz], [.08, .85, .14]);
          b.sphere("lamp", [-17.8, ry + 2.45, rz], .22);
        }
      }
    } else {
      elbafFootbridge(b, pathX, lowPower);
      elbafLodge(b, 17.2, sceneryTerrainHeight(6, 17.2, -43.3) - 0.04, -43.3, 2.65, lowPower);
      elbafLodge(b, 17.7, sceneryTerrainHeight(6, 17.7, 32.9) - 0.04, 32.9, 2.92, lowPower, -1, "jadeRoof");
    }
  }
  if (zone === 7) {
    // Enies Lobby : promenade judiciaire en marbre blanc, entablement vert jade et contrastes ville basse terre cuite.
    const x = side * 22;
    const segments: Array<[number, number]> = side > 0 ? [[-65, -18], [18, 65]] : [[-65, 65]];
    for (const [zStart, zEnd] of segments) {
      const len = zEnd - zStart;
      const zMid = (zStart + zEnd) / 2;
      b.box("castle", [x, 0.22, zMid], [3.05, 0.49, len]);
      b.box("cream", [x, 0.5, zMid], [2.83, 0.11, len]);
      b.box("snow", [x, 4.67, zMid], [1.39, 0.41, len]);
      b.box("jadeRoof", [x, 4.91, zMid], [1.56, 0.17, len]);
      const bays = Math.ceil(len / (lowPower ? 18 : 11.6));
      for (let bay = 0; bay <= bays; bay++) {
        const z = THREE.MathUtils.lerp(zStart + 0.5, zEnd - 0.5, bay / bays);
        b.box("cream", [x, 0.73, z], [1.14, 0.36, 1.14]);
        b.cylinder("snow", [x, 2.7, z], 0.33, 0.43, 3.75, 8);
        b.box("oldGold", [x, 4.45, z], [0.89, 0.13, 0.89]);
        if (bay > 0 && bay < bays && bay % (lowPower ? 3 : 2) === 1) {
          const treeX = x + side * 2.22;
          eniesCypress(b, treeX, sceneryTerrainHeight(7, treeX, z) - 0.07, z, 3.32);
        }
        if (!lowPower && bay % 2 === 0) {
          b.box("jadeRoof", [x - side * 0.46, 3.33, z], [0.14, 1.62, 0.76]);
          b.box("oldGold", [x - side * 0.55, 3.41, z], [0.09, 0.3, 0.3], [Math.PI / 4, 0, 0]);
          b.sphere("lamp", [x, 5.17, z], 0.17, [.84, 1.36, .84], 7);
        }
      }
    }
    if (side < 0) {
      // Palais judiciaires blancs à toits vert jade + maisons basses en terre cuite rouge de la vieille ville.
      for (const z of [-36, 26]) {
        b.box("cream", [-34, 0.45, z], [8.4, 0.9, 12.2]);
        b.box("snow", [-34, 3.55, z], [7.6, 5.6, 11.2]);
        b.box("cream", [-34, 6.45, z], [8.2, 0.38, 11.8]);
        b.roof("jadeRoof", [-34, 6.65, z], 8.6, 12.2, 2.2);
        for (const cz of [-4.2, -1.8, 1.8, 4.2]) {
          b.cylinder("snow", [-29.9, 3.5, z + cz], 0.32, 0.38, 5.4, 8);
        }
        b.box("dark", [-30.16, 2.2, z], [0.12, 2.8, 2.0]);
        if (!lowPower) {
          for (const fz of [-3.2, 3.2]) b.box("lamp", [-30.16, 4.2, z + fz], [0.08, 1.2, 0.85]);
          worldGovEmblem(b, -30.05, 5.45, z, 0.72);
        }
      }
      // Bâtiments anciens en terre cuite rouge / brique entre les palais judiciaires (contraste canonique).
      if (!lowPower) {
        for (const [bx, bz, bw, bh] of [[-32.5, -10, 4.2, 4.2], [-33.0, 4, 4.6, 4.8], [-32.5, -56, 4.0, 3.8]]) {
          b.box("coral", [bx, bh / 2, bz], [bw, bh, bw * 0.9]);
          b.roof("roof", [bx, bh, bz], bw + 0.6, bw * 0.9 + 0.6, 1.2);
          b.box("lamp", [bx + bw / 2 + 0.04, bh * 0.55, bz], [0.06, 0.9, 0.65]);
        }
      }
      // Viaduc du Sea Train sur piliers en pierre arrivant vers l'île judiciaire.
      for (const rx of [-43, -41.2]) b.box("metal", [rx, 1.18, 0], [0.14, 0.16, 122]);
      for (let i = 0; i < (lowPower ? 8 : 16); i++) {
        const z = -56 + i * (lowPower ? 15 : 7.5);
        b.box("wood", [-42.1, 0.96, z], [3.3, 0.22, 0.58]);
        if (i % 2 === 0) {
          b.cylinder("rock", [-43.1, 0.42, z], 0.24, 0.32, 0.96, 6);
          b.cylinder("rock", [-41.1, 0.42, z], 0.24, 0.32, 0.96, 6);
        }
      }
      if (!lowPower) {
        // Le Rocketman (prototype rouge du Train des Mers) fonçant vers Enies Lobby !
        b.box("vermilion", [-42.1, 2.06, -6], [2.2, 1.58, 5.6]);
        b.cylinder("vermilion", [-42.1, 2.48, -9.0], 0.86, 0.92, 2.8, 12, [Math.PI / 2, 0, 0]);
        b.box("metal", [-42.1, 1.62, -10.6], [2.1, 0.78, 1.2], [0.35, 0, 0]);
        b.cylinder("dark", [-42.1, 3.65, -9.2], 0.36, 0.26, 1.35, 8);
        b.sphere("cloud", [-42.1, 4.8, -8.4], 0.9, [1.0, 0.72, 1.3]);
        b.sphere("cloud", [-42.1, 5.55, -6.5], 1.15, [1.05, 0.72, 1.45]);
        b.sphere("lamp", [-42.1, 2.48, -10.5], 0.34);
        b.box("lamp", [-42.1, 2.38, -4.8], [2.24, 0.56, 1.5]);
        // Wagon blindé attelé derrière le Rocketman.
        b.box("metal", [-42.1, 1.58, -2.2], [0.55, 0.24, 1.4]);
        b.box("dark", [-42.1, 2.04, 0.8], [2.1, 1.5, 4.8]);
        b.box("vermilion", [-42.1, 2.86, 0.8], [2.2, 0.2, 4.95]);
        for (const fz of [-1.2, 0.8, 2.8]) b.box("lamp", [-42.1, 2.15, fz], [2.16, 0.5, 0.75]);
      }
    }
  }
  if (zone === 8) {
    // Keep the road-facing sightlines open to reveal the lodge clearing, ravine bridge, and giant tree.
    const groves = side > 0
      ? [[12.2, -40, 6.3], [18.5, -46.6, 8.5], [21, -37, 6.2], [15.2, -33, 5.2],
        [13.4, -29.2, 4.8], [13.8, 29.8, 5.0], [17.3, 33.4, 5.9], [24, 37.5, 7.4], [11.7, 42, 4.6], [21, 48, 7]]
      : [[13.4, -43, 6.8], [19, -36, 7.6], [25.2, -42, 8.1], [29.8, -31, 7.5],
        [16.9, -18.8, 5.6], [24.5, -14.3, 7.5], [31, -8.4, 8.5], [20.1, 3.2, 6.3],
        [25.8, 10.1, 7.4], [15.6, 17.9, 6], [20.7, 25.8, 8.6], [31, 33.6, 8], [15.1, 39.8, 6.6]];
    groves.forEach(([distance, z, height], index) => {
      const x = side * distance;
      const y = sceneryTerrainHeight(zone, x, z);
      corvoTree(b, x, y, z, height, index + (side > 0 ? 1 : 0), lowPower);
      if (!lowPower) {
        const rockX = x + side * 1.48;
        const rockZ = z + 1.1;
        const rockY = sceneryTerrainHeight(zone, rockX, rockZ);
        b.sphere("corvoStone", [rockX, rockY + .15, rockZ], .65, [1.32, .78, 1], 7);
        const shrubX = x - side * 1.35;
        const shrubZ = z - .61;
        const shrubY = sceneryTerrainHeight(zone, shrubX, shrubZ);
        b.sphere("foliageDeep", [shrubX, shrubY + .19, shrubZ], .76, [1.24, .69, .93], 8);
      }
    });
  }
  return mirrorBatchesX(b.finish());
}

/**
 * Version LOD basse complexité d'une île complète (monument principal + avant-plans ouest/est),
 * fusionnée en un lot unique `vertexColors` (+ éventuels effets transparents) pour que toutes
 * les îles au loin s'affichent avec leurs vraies structures en ~1 draw call par île.
 */
export function createOnePieceDistantLod(zone: number): SceneryBatch[] {
  const solidGeos: THREE.BufferGeometry[] = [];
  const specialGrouped = new Map<THREE.MeshStandardMaterial, THREE.BufferGeometry[]>();
  const bakedTint = new THREE.Color();

  const collect = (batches: SceneryBatch[], offsetX = 0) => {
    for (const batch of batches) {
      if (offsetX !== 0) batch.geometry.translate(offsetX, 0, 0);
      const mat = batch.material;
      // Sauter les tubes transparents microscopiques au loin (Egghead) tout en gardant toutes les structures.
      if (mat === SCENERY_MATERIALS.eggTube) {
        batch.geometry.dispose();
        continue;
      }
      if (mat.transparent || mat === SCENERY_MATERIALS.elbafRainbow || mat === SCENERY_MATERIALS.elbafFalls) {
        const list = specialGrouped.get(mat);
        if (list) list.push(batch.geometry);
        else specialGrouped.set(mat, [batch.geometry]);
        continue;
      }
      if (!batch.geometry.hasAttribute("color")) {
        bakedTint.copy(mat.color);
        if (mat.emissiveIntensity > 0) {
          bakedTint.lerp(mat.emissive, Math.min(1, mat.emissiveIntensity * 0.45));
        }
        bakeVertexColor(batch.geometry, bakedTint);
      }
      solidGeos.push(batch.geometry);
    }
  };
  collect(createOnePieceScenery(zone, true, true), -SET_PIECE_OFFSET_X);
  collect(createOnePieceForeground(zone, -1, true, true));
  collect(createOnePieceForeground(zone, 1, true, true));

  const result: SceneryBatch[] = [];
  if (solidGeos.length === 1) {
    solidGeos[0].computeBoundingBox();
    solidGeos[0].computeBoundingSphere();
    result.push({ material: SCENERY_BAKED_MATTE, geometry: solidGeos[0], section: null });
  } else if (solidGeos.length > 1) {
    const merged = mergeGeometries(solidGeos, false);
    solidGeos.forEach((g) => g.dispose());
    if (merged) {
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      result.push({ material: SCENERY_BAKED_MATTE, geometry: merged, section: null });
    }
  }
  for (const [material, geos] of specialGrouped) {
    if (geos.length === 1) {
      geos[0].computeBoundingBox();
      geos[0].computeBoundingSphere();
      result.push({ material, geometry: geos[0], section: null });
    } else {
      const merged = mergeGeometries(geos, false);
      geos.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingBox();
      merged.computeBoundingSphere();
      result.push({ material, geometry: merged, section: null });
    }
  }
  return result;
}
