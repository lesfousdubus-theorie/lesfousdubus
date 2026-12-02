import * as THREE from "three";

export const ISLAND_LENGTH = 160;
export const TERRAIN_WIDTH = 96;
export const TERRAIN_DEPTH = ISLAND_LENGTH - 16;
export const TERRAIN_COLUMNS = 28;
export const TERRAIN_ROWS = 36;

// Accent colours for dunes, canal paving, cloud banks, meadows, snow, and stone.
const SURFACES = [
  { relief: 1.1, dark: "#bc8247", light: "#f6d692", verge: "#b98958", rim: "#f2cd88", shelf: "#78b4b1", irregularity: 1 },
  { relief: .32, dark: "#77959d", light: "#dad0ba", verge: "#aaa398", rim: "#d2c2a8", shelf: "#5ba0a2", irregularity: .36 },
  { relief: .55, dark: "#afbddd", light: "#fbfcff", verge: "#c6cce3", rim: "#ebf3fc", shelf: "#a9c8e3", irregularity: 1.3 },
  { relief: .65, dark: "#418064", light: "#aace88", verge: "#aa9c72", rim: "#b5bc83", shelf: "#538f89", irregularity: 1.05 },
  { relief: 1.05, dark: "#9bafcf", light: "#ffffff", verge: "#b8c5d5", rim: "#e8f4fa", shelf: "#85bed5", irregularity: .96 },
  { relief: .45, dark: "#58a296", light: "#b4d79a", verge: "#a4aaa2", rim: "#c5dad8", shelf: "#58babc", irregularity: .52 },
  { relief: .64, dark: "#466a46", light: "#b3c781", verge: "#9b8c62", rim: "#a9977d", shelf: "#689c91", irregularity: 1.25 },
  { relief: .25, dark: "#56856d", light: "#b9cc91", verge: "#a9aa91", rim: "#dad7bc", shelf: "#83c8c0", irregularity: .74 },
  { relief: 1.4, dark: "#3d6048", light: "#9bb36f", verge: "#92856a", rim: "#b3ab83", shelf: "#64978e", irregularity: 1.16 },
] as const;

function smoothstep(start: number, end: number, value: number) {
  return THREE.MathUtils.smoothstep(value, start, end);
}

function terrainWave(zone: number, x: number, z: number) {
  return Math.sin(z * .11 - x * .21 + zone) * .5 + Math.sin(z * .23 + x * .13) * .27;
}

export function islandTerrainHeight(zone: number, x: number, z: number) {
  const absX = Math.abs(x);
  const shoulder = smoothstep(7, 17, absX);
  const shore = 1 - smoothstep(38, 48, absX);
  // The road, channels and oasis have their own fixed surfaces above the ground.
  const roadBed = 1 - smoothstep(3.65, 4.45, absX);
  const canal = zone === 1 ? 1 - smoothstep(1.4, 3.5, Math.abs(absX - 22)) : 0;
  const oasis = zone === 0 ? 1 - smoothstep(4.8, 9.2, Math.hypot((x - 28) / 1.2, z + 32)) : 0;
  const relief = Math.max(0, .35 + terrainWave(zone, x, z)) * SURFACES[zone].relief;
  return .008 - roadBed * .19 + shoulder * shore * relief * (1 - canal) * (1 - oasis) - canal * .06;
}

/** Altitude sur les triangles réellement rendus, y compris au fond des canaux. */
export function sampleIslandTerrain(zone: number, x: number, z: number, geometry?: THREE.BufferGeometry) {
  const u = (x / TERRAIN_WIDTH + .5) * TERRAIN_COLUMNS;
  const v = (z / TERRAIN_DEPTH + .5) * TERRAIN_ROWS;
  if (u < 0 || u > TERRAIN_COLUMNS || v < 0 || v > TERRAIN_ROWS) return -Infinity;

  const column = Math.min(TERRAIN_COLUMNS - 1, Math.floor(u));
  const row = Math.min(TERRAIN_ROWS - 1, Math.floor(v));
  const across = u - column;
  const along = v - row;
  const positions = geometry?.getAttribute("position");
  const height = (c: number, r: number) => positions
    ? positions.getY(r * (TERRAIN_COLUMNS + 1) + c)
    : islandTerrainHeight(zone, (c / TERRAIN_COLUMNS - .5) * TERRAIN_WIDTH, (r / TERRAIN_ROWS - .5) * TERRAIN_DEPTH);
  const right = height(column + 1, row);
  const below = height(column, row + 1);
  if (across + along <= 1) {
    return height(column, row) * (1 - across - along) + right * across + below * along;
  }
  return height(column + 1, row + 1) * (across + along - 1) + right * (1 - along) + below * (1 - across);
}

function makeGroundPalette(zone: number, ground: string) {
  const surface = SURFACES[zone];
  const base = new THREE.Color(ground);
  const dark = new THREE.Color(surface.dark);
  const light = new THREE.Color(surface.light);
  const verge = new THREE.Color(surface.verge);
  const shore = new THREE.Color(surface.rim);

  return (x: number, z: number, color: THREE.Color) => {
    const coarse = Math.sin(x * .1 + z * .063 + zone * .82) * .62 + Math.cos(z * .103 - x * .054) * .38;
    const grain = .5 * Math.sin(z * .33 + x * .41) + .5 * Math.cos(x * .68 - z * .29 + zone);
    const deposits = coarse * .67 + terrainWave(zone, x, z) * .52 + grain * .12;
    const edge = Math.max(smoothstep(42, 48, Math.abs(x)), smoothstep(66, 72, Math.abs(z)));
    const path = 1 - smoothstep(5.2, 9 + coarse * 1.8, Math.abs(x));
    return color.copy(base)
      .lerp(dark, smoothstep(-.06, .83, -deposits) * .82)
      .lerp(light, smoothstep(.03, .86, deposits) * .69)
      .lerp(verge, path * (.48 + grain * .11))
      .lerp(shore, edge * .51);
  };
}

export function createIslandTerrain(zone: number, ground: string) {
  const geometry = new THREE.PlaneGeometry(TERRAIN_WIDTH, TERRAIN_DEPTH, TERRAIN_COLUMNS, TERRAIN_ROWS);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.getAttribute("position");
  const colors = new Float32Array(positions.count * 3);
  const groundColor = makeGroundPalette(zone, ground);
  const color = new THREE.Color();

  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const z = positions.getZ(i);
    positions.setY(i, islandTerrainHeight(zone, x, z));
    groundColor(x, z, color).toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createIslandShore(zone: number, ground: string, shore: string, seaLevel: number) {
  const surface = SURFACES[zone];
  const halfWidth = TERRAIN_WIDTH / 2;
  const halfDepth = TERRAIN_DEPTH / 2;
  const perimeter: [number, number][] = [];
  for (let i = 0; i < TERRAIN_COLUMNS; i++) perimeter.push([-halfWidth + i * TERRAIN_WIDTH / TERRAIN_COLUMNS, -halfDepth]);
  for (let i = 0; i < TERRAIN_ROWS; i++) perimeter.push([halfWidth, -halfDepth + i * TERRAIN_DEPTH / TERRAIN_ROWS]);
  for (let i = 0; i < TERRAIN_COLUMNS; i++) perimeter.push([halfWidth - i * TERRAIN_WIDTH / TERRAIN_COLUMNS, halfDepth]);
  for (let i = 0; i < TERRAIN_ROWS; i++) perimeter.push([-halfWidth, halfDepth - i * TERRAIN_DEPTH / TERRAIN_ROWS]);

  const groundColor = makeGroundPalette(zone, ground);
  const rim = new THREE.Color(surface.rim);
  const shelf = new THREE.Color(surface.shelf);
  const wash = new THREE.Color(shore);
  const color = new THREE.Color();
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const count = perimeter.length;
  const rings = [[0, 0], [.27, .29], [.7, .055], [1, -.26]];

  for (let band = 0; band < rings.length; band++) {
    const [progress, elevation] = rings[band];
    for (let i = 0; i < count; i++) {
      const [x, z] = perimeter[i];
      const angle = Math.atan2(z / halfDepth, x / halfWidth);
      const profile = Math.sin(angle * 7 + zone * .87) * .54 + Math.sin(angle * 17 - zone) * .21;
      const width = 4.5 + profile * 3.6 * surface.irregularity;
      const atRoad = 1 - smoothstep(4, 10, Math.abs(x));
      const depth = Math.min(width, 7.5) * (1 - atRoad * .29);
      const y = band === 0 ? islandTerrainHeight(zone, x, z) : seaLevel + elevation + (band === 1 ? profile * .12 : 0);
      positions.push(x + x / halfWidth * width * progress, y, z + z / halfDepth * depth * progress);

      if (band === 0) groundColor(x, z, color);
      else if (band === 1) color.copy(rim).lerp(wash, .24 + profile * .24);
      else color.copy(shelf).lerp(wash, band === 2 ? .33 + profile * .1 : .05);
      colors.push(color.r, color.g, color.b);

      if (band === 0) continue;
      const a = (band - 1) * count + i;
      const b = (band - 1) * count + (i + 1) % count;
      indices.push(a, b, b + count, a, b + count, a + count);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
