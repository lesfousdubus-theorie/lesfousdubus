"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { WorldLandmark, type PropDef, type PropType } from "./WorldLandmark";
import WorldSetPiece, { WorldForeground } from "./WorldSetPiece";
import { createOnePieceDistantLod, type SceneryBatch } from "@/lib/one-piece-scenery";
import WorldOcean, { SEA_LEVEL, SEA_WAKE_COUNT } from "./WorldOcean";
import WorldSeaCreatures from "./WorldSeaCreatures";
import { useFrame } from "@react-three/fiber";
import { WORLD_SPEED, type Phase, type WorldState } from "./constants";
import { cacheSceneryBounds, createSceneryVisibility, type SceneryBounds } from "@/lib/world-visibility";
import {
  createIslandShore,
  createIslandTerrain,
  ISLAND_LENGTH,
  sampleIslandTerrain,
} from "@/lib/one-piece-terrain";
import {
  createRandomSeed,
  createZoneLoopOrder,
  getActiveZoneLoopState,
  getZoneSlotCenterZ,
  mulberry32,
} from "@/lib/world-route";

export const ZONE_LEN = ISLAND_LENGTH;

export const ZONES = [
  { name: "Alabasta", subtitle: "Royaume des sables", ground: "#e5bd6a", shore: "#d8a84e" },
  { name: "Water Seven", subtitle: "La cité de l'eau", ground: "#9ec5d4", shore: "#6da3ba" },
  { name: "Skypiea", subtitle: "L'île céleste", ground: "#eef6ff", shore: "#cfe5fa" },
  { name: "Pays des Wa", subtitle: "Terre des samouraïs", ground: "#5da854", shore: "#86c878" },
  { name: "Île de Drum", subtitle: "Royaume des neiges", ground: "#ebf2fa", shore: "#dbe5f2" },
  { name: "Egghead", subtitle: "L'île du futur", ground: "#83cfa3", shore: "#80cfda" },
  { name: "Elbaf", subtitle: "Royaume des géants", ground: "#76a951", shore: "#9a8664" },
  { name: "Enies Lobby", subtitle: "L'île judiciaire", ground: "#78a962", shore: "#c6f0ed" },
  { name: "Mont Corvo", subtitle: "La forêt du royaume de Goa", ground: "#668653", shore: "#a1a378" },
] as const;

const LOOP = ZONE_LEN * ZONES.length;

const ZONE_PROPS: ReadonlyArray<{ count: number; types: readonly PropType[] }> = [
  { count: 12, types: ["palm", "palm", "cactus", "cactus", "ruins", "rock"] },
  { count: 7, types: ["building", "rock"] },
  { count: 10, types: ["cloud", "cloud", "skyJungleTree"] },
  { count: 10, types: ["sakura", "sakura", "lantern", "rock"] },
  { count: 12, types: ["pine", "pine", "pine", "rock", "snowman"] },
  { count: 5, types: ["palm"] },
  { count: 8, types: ["runestone", "rock", "rock"] },
  { count: 6, types: ["justicePillar", "rock"] },
  { count: 0, types: [] },
];

function weatherForLandscape(zone: number, visit: number, seed: number): WorldState["weather"] {
  const value = mulberry32((visit + 2048) * 7919 + zone * 104729 + seed)();

  if (zone === 4) return value < 0.78 ? "snow" : value < 0.9 ? "rain" : "clear";
  if (zone === 1) return value < 0.62 ? "rain" : value < 0.68 ? "snow" : "clear";
  if (zone === 3) return value < 0.34 ? "rain" : value < 0.5 ? "snow" : "clear";
  if (zone === 2) return value < 0.25 ? "rain" : value < 0.35 ? "snow" : "clear";
  if (zone === 6) return value < 0.16 ? "rain" : "clear";
  if (zone === 7) return value < 0.05 ? "rain" : "clear";
  if (zone === 5) return value < 0.18 ? "rain" : "clear";
  return value < 0.12 ? "rain" : "clear";
}

function getPropRadius(type: PropType, s: number, seed: number): number {
  switch (type) {
    case "palm": return 2.6 * s;
    case "ruins": return 3.6 * s;
    case "cactus": return 1.2 * s;
    case "building": return (3.6 + seed * 3.5) * 0.82 * s;
    case "cloud": return 5.1 * s;
    case "skyJungleTree": return 3.9 * s;
    case "sakura": return 3.2 * s;
    case "lantern": return 1.0 * s;
    case "pine": return 2.1 * s;
    case "runestone": return 1.35 * s;
    case "justicePillar": return 1.9 * s;
    default: return 1.5 * s;
  }
}

function buildProps(worldSeed = 2026): PropDef[] {
  const rnd = mulberry32(worldSeed);
  const out: PropDef[] = [];
  for (let z = 0; z < ZONES.length; z++) {
    const { types, count } = ZONE_PROPS[z];
    for (let i = 0; i < count; i++) {
      let side = rnd() > 0.5 ? 1 : -1;
      const type = types[Math.floor(rnd() * types.length)];
      const s = .78 + rnd() * .39;
      const rot = rnd() * Math.PI * 2;
      const seed = rnd();
      const radius = getPropRadius(type, s, seed);
      const minDist = 5.5 + radius;
      const maxDist = Math.max(minDist, 45.5 - radius);
      let distance: number;
      if (z === 1) {
        const innerMax = 22 - radius - 2.6;
        const outerMin = 22 + radius + 2.6;
        const intervals: Array<[number, number]> = [];
        if (innerMax >= minDist) intervals.push([minDist, innerMax]);
        if (maxDist >= outerMin) intervals.push([outerMin, maxDist]);
        if (intervals.length === 2) {
          const pick = type === "building" ? intervals[1] : intervals[rnd() < 0.5 ? 0 : 1];
          distance = pick[0] + rnd() * (pick[1] - pick[0]);
        } else if (intervals.length === 1) {
          distance = intervals[0][0] + rnd() * (intervals[0][1] - intervals[0][0]);
        } else {
          distance = THREE.MathUtils.clamp(22 + (rnd() > 0.5 ? 1 : -1) * (radius + 2.6), minDist, maxDist);
        }
      } else {
        const span = Math.max(0, maxDist - minDist);
        distance = minDist + rnd() * span;
      }
      const minZ = radius + 8;
      const maxZ = Math.max(minZ, ZONE_LEN - radius - 8);
      let localZ = minZ + (i + rnd()) / count * (maxZ - minZ);
      // Préserver la silhouette du monument central et l'oasis d'Alabasta.
      if (side > 0 && distance + radius > 16 && localZ + radius > 45 && localZ - radius < 115) side = -1;
      if (z === 0 && side < 0 && Math.hypot((side * distance + 28) / 1.2, localZ - ZONE_LEN / 2 + 32) < 7.5 + radius) {
        if (localZ + radius <= 45 || localZ - radius >= 115) side = 1;
        else localZ = Math.min(maxZ, Math.max(minZ, localZ < ZONE_LEN / 2 ? 48 + 9 + radius : localZ));
      }
      const zLocal = localZ - ZONE_LEN / 2;
      // Inverse gauche <-> droite (x -> -x) en miroir exact des décors et reliefs de l'île.
      const x = -side * distance;
      const y = sampleIslandTerrain(z, x, zLocal) - 0.03;
      out.push({
        id: out.length,
        type,
        x,
        y,
        base: z * ZONE_LEN + localZ,
        s,
        rot: -rot,
        seed,
      });
    }
  }
  return out;
}

function IslandTerrain({ zone, terrainRef }: { zone: number; terrainRef: (el: THREE.Mesh | null) => void }) {
  const geometry = useMemo(() => createIslandTerrain(zone, ZONES[zone].ground), [zone]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh ref={terrainRef} name="world-island-terrain" geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} side={THREE.FrontSide} />
    </mesh>
  );
}

function IslandShore({ zone }: { zone: number }) {
  const geometry = useMemo(() => {
    const { ground, shore } = ZONES[zone];
    return createIslandShore(zone, ground, shore, SEA_LEVEL);
  }, [zone]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} />
    </mesh>
  );
}

interface WorldProps {
  worldRef: React.RefObject<WorldState>;
  reducedMotion?: boolean;
  lowPower?: boolean;
  propFraction?: 0.5 | 0.75 | 1;
  islandCullDistance?: number;
  propCullDistance?: number;
  bridgeLengthOverride?: number;
  seaCreatureSlots?: number;
  seaCreatureCullAhead?: number;
  seaCreatureCullBehind?: number;
  phase?: Phase;
  cabinCenterZ?: number;
  cabinLength?: number;
  onReady?: (ready: boolean) => void;
  onLoadProgress?: (progress: number) => void;
}

const World = memo(function World({
  worldRef,
  reducedMotion = false,
  lowPower = false,
  propFraction,
  islandCullDistance,
  propCullDistance,
  bridgeLengthOverride,
  seaCreatureSlots,
  seaCreatureCullAhead,
  seaCreatureCullBehind,
  phase = "outside",
  cabinCenterZ = 0,
  cabinLength = 9.2,
  onReady,
  onLoadProgress,
}: WorldProps) {
  const [{ seed: worldSeed, order: zoneOrder }] = useState(() => {
    const seed = createRandomSeed();
    return {
      seed,
      order: createZoneLoopOrder(ZONES.length, mulberry32(seed ^ 0x9e3779b9)),
    };
  });
  const slotByZone = useMemo(() => {
    const slots = new Array<number>(ZONES.length).fill(0);
    zoneOrder.forEach((zoneIndex, slot) => {
      slots[zoneIndex] = slot;
    });
    return slots;
  }, [zoneOrder]);
  const initialZoneLoadOrder = useMemo(() => {
    const initialCenter = cabinLength > LOOP * 0.45 ? 0 : cabinCenterZ;
    const loopStart = initialCenter - LOOP / 2;
    const loopEnd = initialCenter + LOOP / 2;
    return Array.from({ length: ZONES.length }, (_, i) => i).sort((a, b) => {
      const za = Math.abs(getZoneSlotCenterZ(slotByZone[a], 0, ZONE_LEN, LOOP, loopStart, loopEnd) - initialCenter);
      const zb = Math.abs(getZoneSlotCenterZ(slotByZone[b], 0, ZONE_LEN, LOOP, loopStart, loopEnd) - initialCenter);
      return za - zb;
    });
  }, [slotByZone, cabinCenterZ, cabinLength]);
  const allProps = useMemo(() => {
    const raw = buildProps(worldSeed);
    const rank = new Map<number, number>(initialZoneLoadOrder.map((z, idx) => [z, idx]));
    return [...raw].sort((a, b) => {
      const za = rank.get(Math.floor(a.base / ZONE_LEN)) ?? 99;
      const zb = rank.get(Math.floor(b.base / ZONE_LEN)) ?? 99;
      return za - zb;
    });
  }, [worldSeed, initialZoneLoadOrder]);

  const resolvedPropFraction = propFraction ?? (lowPower ? 0.5 : 1);
  const props = useMemo(() => {
    if (resolvedPropFraction === 0.5) return allProps.filter((_, index) => index % 2 === 0);
    if (resolvedPropFraction === 0.75) return allProps.filter((_, index) => index % 4 !== 3);
    return allProps;
  }, [allProps, resolvedPropFraction]);
  // Découpage fin : 4 micro-étapes par île + 1 LOD lointain par frame pour garder le gouvernail 100 % fluide au chargement.
  const [zoneSubStage, setZoneSubStage] = useState(1);
  const [seaCreaturesReady, setSeaCreaturesReady] = useState(false);
  const [propLimit, setPropLimit] = useState(2);
  const [distantZoneBatches, setDistantZoneBatches] = useState<SceneryBatch[][]>(() => ZONES.map(() => []));
  const distantBuiltCountRef = useRef(0);
  const distantZoneBatchesRef = useRef<SceneryBatch[][]>(ZONES.map(() => []));
  const loadStepNextAtRef = useRef(0);
  const distantLodReady = distantZoneBatches.every((batches) => batches.length > 0);
  const worldLoaded = zoneSubStage >= ZONES.length * 4 && seaCreaturesReady && propLimit >= props.length && distantLodReady;
  useEffect(() => {
    onReady?.(worldLoaded);
  }, [onReady, worldLoaded]);
  useEffect(() => {
    const zoneFrac = Math.min(1, zoneSubStage / (ZONES.length * 4));
    const propFrac = props.length > 0 ? Math.min(1, propLimit / props.length) : 1;
    const lodBuilt = distantZoneBatches.reduce((sum, b) => sum + (b.length > 0 ? 1 : 0), 0);
    const lodFrac = lodBuilt / ZONES.length;
    onLoadProgress?.(zoneFrac * 0.45 + lodFrac * 0.25 + (seaCreaturesReady ? 0.1 : 0) + propFrac * 0.2);
  }, [distantZoneBatches, onLoadProgress, propLimit, props.length, seaCreaturesReady, zoneSubStage]);
  const zoneStageFor = useCallback((zone: number) => {
    const rank = initialZoneLoadOrder.indexOf(zone);
    if (rank < 0) return 0;
    return Math.max(0, Math.min(4, zoneSubStage - rank * 4));
  }, [initialZoneLoadOrder, zoneSubStage]);
  const visibleProps = useMemo(
    () => props.slice(0, propLimit),
    [props, propLimit],
  );
  const propRefs = useRef<(THREE.Group | null)[]>([]);
  const zoneRefs = useRef<(THREE.Group | null)[]>([]);
  const terrainRefs = useRef<(THREE.Mesh | null)[]>([]);
  const sceneryRefs = useRef<(THREE.Group | null)[]>([]);
  const propBounds = useRef<(SceneryBounds | null)[]>([]);
  const sceneBounds = useRef<SceneryBounds[][]>([]);
  const dirtyZonesRef = useRef<Set<number>>(new Set());
  const dirtyPropsRef = useRef<Set<number>>(new Set());
  const visibility = useMemo(() => createSceneryVisibility(), []);

  void bridgeLengthOverride;

  // Chaque île (détaillée ou LOD lointaine) embarque son propre tronçon de route (ZONE_LEN = 160 m)
  // ainsi que les vraies structures One Piece en géométrie allégée (instanciée par matériau) pour
  // qu'aucun paysage au loin ou au dézoom ne soit jamais vide.
  // Capacités constantes O(1) fenêtrées autour de la caméra (±28 tuiles = ±4,48 km, >1,7× au-delà du brouillard) :
  // zéro recréation de buffer GPU quand de nouveaux passagers allongent le bus et ~30× moins de tuiles à mettre à jour.
  const distantScrollGroupRef = useRef<THREE.Group>(null);
  const distantOriginZRef = useRef(0);
  const lastLayoutNumsRef = useRef({
    winFirst: -999999,
    winLast: -999999,
    snappedEye: -999999,
    landmarkRadius: -1,
    stageMask: -1,
    detailedTiles: new Int32Array(ZONES.length).fill(-999999),
    layoutDirty: true,
  });
  const prevZoneTileHashRef = useRef<Int32Array>(new Int32Array(ZONES.length));
  const prevZoneTileCountRef = useRef<Int32Array>(new Int32Array(ZONES.length).fill(-1));
  const prevZoneOriginZRef = useRef<number>(Number.NaN);
  useLayoutEffect(() => {
    // Les matrices sont écrites après le montage des instances React.
    prevZoneTileCountRef.current.fill(-1);
    lastLayoutNumsRef.current.layoutDirty = true;
  }, [distantZoneBatches]);
  const nextFlightLayoutAtRef = useRef(0);
  const distantGroundRef = useRef<THREE.InstancedMesh>(null);
  const distantShoreRef = useRef<THREE.InstancedMesh>(null);
  const distantRoadRef = useRef<THREE.InstancedMesh>(null);
  const distantYellowRef = useRef<THREE.InstancedMesh>(null);
  const distantRailRef = useRef<THREE.InstancedMesh>(null);
  const distantDashRef = useRef<THREE.InstancedMesh>(null);
  const maxDistantTileRadius = 28;
  const distantTileCapacity = maxDistantTileRadius * 2 + 8;
  const distantZoneCapacity = Math.ceil(distantTileCapacity / ZONES.length) + 4;
  const distantDashCapacity = 24;
  useEffect(
    () => () => {
      for (const batches of distantZoneBatchesRef.current) {
        for (const { geometry } of batches) geometry.dispose();
      }
    },
    [],
  );
  const distantZoneMeshRefs = useRef<(THREE.InstancedMesh | null)[][]>(ZONES.map(() => []));
  const distantZoneZsRef = useRef<number[][]>(ZONES.map(() => []));
  const tileDashOffsets = useMemo(() => Array.from({ length: 16 }, (_, i) => -75 + i * 10), []);
  // Géométries & matériaux de route fusionnés et partagés entre les îles détaillées (4 draw calls par île au lieu de 21).
  const sharedRoadAssets = useMemo(() => {
    const gapCenter = ZONE_LEN / 2 - 3.1;
    const roadParts = [new THREE.BoxGeometry(7.92, .16, ZONE_LEN).translate(0, -.052, 0)];
    // Both sides of the island crossing carry the deck on piers below the waterline.
    for (const z of [-gapCenter, gapCenter]) {
      roadParts.push(new THREE.BoxGeometry(7.66, .16, .95).translate(0, -.194, z));
      for (const x of [-2.6, 2.6]) {
        roadParts.push(new THREE.BoxGeometry(.61, 1.56, .81).translate(x, -.99, z));
      }
    }
    const roadGeo = mergeGeometries(roadParts, false)!;
    roadParts.forEach(geometry => geometry.dispose());
    const yellowParts = [-3.5, 3.5].map((x) => {
      const g = new THREE.BoxGeometry(0.18, 0.02, ZONE_LEN);
      g.translate(x, 0.052, 0);
      return g;
    });
    const yellowGeo = mergeGeometries(yellowParts, false)!;
    yellowParts.forEach((g) => g.dispose());

    const railSides = [-3.85, 3.85];
    const rails = railSides.map(x => new THREE.BoxGeometry(.10, .16, ZONE_LEN).translate(x, .53, 0));
    const postStep = 10;
    const posts = railSides.flatMap(x => Array.from({ length: ZONE_LEN / postStep }, (_, i) => {
      const z = -ZONE_LEN / 2 + (i + .5) * postStep;
      return new THREE.BoxGeometry(.14, .52, .14).translate(x, .272, z);
    }));
    const distantRailGeo = mergeGeometries(rails, false)!;
    const railGeo = mergeGeometries([...rails, ...posts], false)!;
    [...rails, ...posts].forEach(geometry => geometry.dispose());

    const dashParts = tileDashOffsets.map((dz) => {
      const g = new THREE.BoxGeometry(0.22, 0.02, 3.2);
      g.translate(0, 0.056, dz);
      return g;
    });
    const dashGeo = mergeGeometries(dashParts, false)!;
    dashParts.forEach((g) => g.dispose());

    const roadMat = new THREE.MeshStandardMaterial({
      color: "#2d3036",
      roughness: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const yellowMat = new THREE.MeshStandardMaterial({
      color: "#ffc107",
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const railMat = new THREE.MeshStandardMaterial({ color: "#969cb0", roughness: 0.5, metalness: 0.5 });
    const dashMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    return { roadGeo, yellowGeo, railGeo, distantRailGeo, dashGeo, roadMat, yellowMat, railMat, dashMat };
  }, [tileDashOffsets]);
  useEffect(
    () => () => {
      sharedRoadAssets.roadGeo.dispose();
      sharedRoadAssets.yellowGeo.dispose();
      sharedRoadAssets.railGeo.dispose();
      sharedRoadAssets.distantRailGeo.dispose();
      sharedRoadAssets.dashGeo.dispose();
      sharedRoadAssets.roadMat.dispose();
      sharedRoadAssets.yellowMat.dispose();
      sharedRoadAssets.railMat.dispose();
      sharedRoadAssets.dashMat.dispose();
    },
    [sharedRoadAssets],
  );
  const distantMatrix = useMemo(() => new THREE.Matrix4(), []);
  const distantColor = useMemo(() => new THREE.Color(), []);
  const detailedVisibleRef = useRef<boolean[]>(new Array<boolean>(ZONES.length).fill(true));
  const detailedTileByZoneRef = useRef<Int32Array>(new Int32Array(ZONES.length));

  const refreshPropBounds = useCallback((index: number) => {
    const group = propRefs.current[index];
    propBounds.current[index] = group ? cacheSceneryBounds(group, group.position.z, { hideAsUnit: true }) : null;
  }, []);

  const refreshZoneBounds = useCallback((zone: number) => {
    const z = zoneRefs.current[zone]?.position.z ?? 0;
    const objects: THREE.Object3D[] = [];
    const landmark = sceneryRefs.current[zone * 3];
    if (landmark) {
      landmark.traverse(child => {
        if (child instanceof THREE.Mesh) objects.push(child);
      });
    }
    for (const side of [1, 2]) {
      const foreground = sceneryRefs.current[zone * 3 + side]?.children[0];
      if (foreground) objects.push(...foreground.children);
    }
    sceneBounds.current[zone] = objects.map(object => cacheSceneryBounds(object, z));
  }, []);

  const flushDirtyBounds = useCallback(() => {
    if (dirtyZonesRef.current.size > 0) {
      for (const zone of dirtyZonesRef.current) {
        refreshZoneBounds(zone);
      }
      dirtyZonesRef.current.clear();
    }
    if (dirtyPropsRef.current.size > 0) {
      for (const index of dirtyPropsRef.current) {
        refreshPropBounds(index);
      }
      dirtyPropsRef.current.clear();
    }
  }, [refreshPropBounds, refreshZoneBounds]);

  useLayoutEffect(() => {
    propRefs.current.length = props.length;
    propBounds.current = new Array(props.length).fill(null);
    dirtyPropsRef.current.clear();
    for (let i = 0; i < props.length; i++) {
      if (propRefs.current[i]) dirtyPropsRef.current.add(i);
    }
    if (worldRef.current) {
      const initial = getActiveZoneLoopState(worldRef.current.scroll, zoneOrder, ZONE_LEN);
      worldRef.current.zone = initial.zone;
    }
  }, [props, lowPower, worldRef, zoneOrder]);

  useLayoutEffect(() => {
    flushDirtyBounds();
  }, [flushDirtyBounds, zoneSubStage, visibleProps.length, props, lowPower]);

  const zoneZ = useRef<number[]>(new Array<number>(ZONES.length).fill(0));
  const smoothedScrollDtRef = useRef<number | null>(null);
  const seaWakesRef = useRef<THREE.Vector4[]>(
    Array.from({ length: SEA_WAKE_COUNT }, () => new THREE.Vector4(0, 0, 1, 0)),
  );

  // Priorité -0.4 : s'exécute juste après CameraRig (-0.5) et AVANT WorldOcean, WorldSeaCreatures,
  // Weather et DayNight (0) afin que les îles, vagues, créatures et ombres partagent le même scroll exact.
  useFrame((state, dt) => {
    // Charger chaque élément par micro-étapes espacées d'au moins 20 ms afin de ne jamais
    // bloquer le thread principal ni faire saccader le gouvernail de chargement.
    const now = performance.now();
    if (now >= loadStepNextAtRef.current) {
      if (zoneSubStage < ZONES.length * 4) {
        loadStepNextAtRef.current = now + 22;
        setZoneSubStage((prev) => Math.min(ZONES.length * 4, prev + 1));
      } else if (distantBuiltCountRef.current < ZONES.length) {
        loadStepNextAtRef.current = now + 24;
        const zIdx = distantBuiltCountRef.current;
        distantBuiltCountRef.current += 1;
        const built = createOnePieceDistantLod(zIdx);
        const nextBatches = distantZoneBatchesRef.current.slice();
        nextBatches[zIdx] = built;
        distantZoneBatchesRef.current = nextBatches;
        setDistantZoneBatches(nextBatches);
      } else if (!seaCreaturesReady) {
        loadStepNextAtRef.current = now + 20;
        setSeaCreaturesReady(true);
      } else if (propLimit < props.length) {
        loadStepNextAtRef.current = now + 18;
        setPropLimit((prev) => Math.min(props.length, prev + 4));
      }
    }

    flushDirtyBounds();

    const frameDt = Math.min(dt, phase==="entering"||phase==="exiting"?0.25:0.1);
    if (worldRef.current) {
      const targetSpeed = worldRef.current.targetSpeedMultiplier ?? worldRef.current.speedMultiplier ?? 1.0;
      const currentSpeed = worldRef.current.speedMultiplier ?? targetSpeed;
      const diff = targetSpeed - currentSpeed;
      if (Math.abs(diff) < 0.002) {
        worldRef.current.speedMultiplier = targetSpeed;
      } else {
        const rate = diff < 0 ? 2.6 : 2.1;
        worldRef.current.speedMultiplier = currentSpeed + diff * (1 - Math.exp(-frameDt * rate));
      }
    }
    const mult = (worldRef.current?.speedMultiplier ?? 1.0) * (worldRef.current.motionFactor ?? 1);
    // Lisse la micro-gigue rAF (±1–3 ms) sur l'avance du paysage afin d'éliminer les micro-saccades
    // perceptibles sur le défilement des îles alors que le bus reste parfaitement fluide.
    let scrollDt = frameDt;
    if (frameDt > 0.003 && frameDt < 0.06) {
      const prev = smoothedScrollDtRef.current;
      if (prev === null || Math.abs(frameDt - prev) > 0.018) {
        smoothedScrollDtRef.current = frameDt;
      } else {
        const nextSmooth = prev + (frameDt - prev) * 0.15;
        smoothedScrollDtRef.current = nextSmooth;
        scrollDt = nextSmooth + (frameDt - nextSmooth) * 0.2;
      }
    } else {
      smoothedScrollDtRef.current = null;
    }
    const scroll = (worldRef.current?.scroll ?? 0) + scrollDt * WORLD_SPEED * mult;
    if (worldRef.current) worldRef.current.scroll = scroll;

    visibility.begin(state.camera);

    // Sur un bus très long (ex. 20 000 passagers), on centre la boucle des îles détaillées
    // autour de la caméra (bornée au bus), tout en plafonnant l'avant à exactement 3 paysages
    // devant le nez du bus (un nouveau s'ajoute dès que le bus entre sur un nouveau paysage).
    const busStartZ = cabinCenterZ - cabinLength / 2;
    const busEndZ = cabinCenterZ + cabinLength / 2;
    const frontTileIdx = Math.round((busStartZ - scroll + 40) / ZONE_LEN);
    const minAllowedTileIdx = frontTileIdx - 3;
    const minAllowedCenterZ = -40 + minAllowedTileIdx * ZONE_LEN + scroll;
    const sceneryCenterZ = cabinLength > LOOP * 0.45
      ? THREE.MathUtils.clamp(state.camera.position.z, busStartZ - 30, busEndZ + 30)
      : cabinCenterZ;
    const loopStart = Math.max(sceneryCenterZ - LOOP / 2, minAllowedCenterZ - 1);
    const loopEnd = loopStart + LOOP;

    // Boucler les îles détaillées dans un ordre aléatoire sans répétition avant la fin du tour ;
    // au-delà de detailedSwitchDist (~180–220 m), la tuile LOD allégée (mêmes structures) prend le relais.
    const detailedSwitchDist = Math.min(islandCullDistance ?? 480, lowPower ? 180 : 220);
    for (let i = 0; i < ZONES.length; i++) {
      const g = zoneRefs.current[i];
      if (!g) continue;
      const z = getZoneSlotCenterZ(slotByZone[i], scroll, ZONE_LEN, LOOP, loopStart, loopEnd);
      zoneZ.current[i] = z;
      g.position.z = z;
      const eye = state.camera.position;
      const dzEdge = Math.max(0, Math.abs(z - eye.z) - ZONE_LEN / 2);
      const switchLimit = detailedVisibleRef.current[i] ? detailedSwitchDist + 24 : detailedSwitchDist;
      if (z < minAllowedCenterZ - 1 || dzEdge > switchLimit) {
        g.visible = false;
        detailedVisibleRef.current[i] = false;
        continue;
      }
      g.visible = true;
      detailedVisibleRef.current[i] = true;
      const terrain = terrainRefs.current[i];
      const localZ = eye.z - z;
      if (terrain) terrain.visible = eye.y > 1.37 || eye.y >= sampleIslandTerrain(i, eye.x, localZ, terrain.geometry) - 0.06;
      for (const block of sceneBounds.current[i] ?? []) visibility.update(block, z);
    }

    // Les props suivent exactement le bouclage de leur île sur toute la fenêtre.
    const effectivePropCull = Math.min(propCullDistance ?? detailedSwitchDist, detailedSwitchDist);
    for (let i = 0; i < visibleProps.length; i++) {
      const g = propRefs.current[i];
      if (!g) continue;
      const zoneIdx = Math.floor(visibleProps[i].base / ZONE_LEN);
      if (!detailedVisibleRef.current[zoneIdx]) {
        g.visible = false;
        continue;
      }
      const localOffset = visibleProps[i].base - (zoneIdx * ZONE_LEN + ZONE_LEN / 2);
      const z = zoneZ.current[zoneIdx] + localOffset;
      g.position.z = z;
      const eye = state.camera.position;
      const dx = visibleProps[i].x - eye.x;
      const dz = z - eye.z;
      if (dx * dx + dz * dz > effectivePropCull * effectivePropCull) {
        g.visible = false;
        continue;
      }
      const bounds = propBounds.current[i];
      if (bounds) visibility.update(bounds, z);
      else g.visible = true;
    }

    // Tuiles d'îles simplifiées (LOD lointain) avec leur route intégrée et leurs vrais décors allégés :
    // le groupe parent porte la translation continue scroll + originZ en float64 (0 upload GPU/frame et
    // zéro tremblement float32 même à 300 km), les matrices locales ne sont reconstruites que lorsqu'une
    // tuile change d'index autour de la caméra.
    if (distantScrollGroupRef.current) {
      distantScrollGroupRef.current.position.z = scroll + distantOriginZRef.current;
    }
    if (
      distantGroundRef.current
      && distantShoreRef.current
      && distantRoadRef.current
      && distantYellowRef.current
      && distantRailRef.current
      && distantDashRef.current
    ) {
      const eye = state.camera.position;
      const eyeZ = eye.z;
      const horizon = Math.min(3200, Math.max(640, islandCullDistance ?? 720));
      const spanMax = Math.max(busEndZ + 480, eyeZ + horizon, loopEnd);
      const firstIndex = minAllowedTileIdx;
      const tileSpan = Math.ceil((spanMax - minAllowedCenterZ) / ZONE_LEN) + 2;
      const lastIndex = firstIndex + tileSpan;
      const rawEyeTileIdx = Math.round((eyeZ - scroll + 40) / ZONE_LEN);
      const snappedEyeTileIdx = Math.round(rawEyeTileIdx / 4) * 4;
      const tileRadius = Math.min(maxDistantTileRadius, Math.ceil(horizon / ZONE_LEN) + 4);
      const winFirst = Math.max(firstIndex, snappedEyeTileIdx - tileRadius);
      const winLast = Math.min(lastIndex, snappedEyeTileIdx + tileRadius);
      // Les socles d'îles et la route couvrent toute la portée visible autour de la caméra,
      // tandis que les monuments 3D LOD couvrent ±1,1 à ±2,4 km autour de la caméra.
      const landmarkRadius = Math.max(
        1100,
        Math.min(2400, Math.round((Math.hypot(eye.x, eye.y) * 2.2 + 960) / 320) * 320),
      );
      const detailedTileByZone = detailedTileByZoneRef.current;
      detailedTileByZone.fill(-999999);
      let stageMask = 0;
      const layoutNums = lastLayoutNumsRef.current;
      const windowChanged = layoutNums.layoutDirty
        || layoutNums.winFirst !== winFirst
        || layoutNums.winLast !== winLast
        || layoutNums.snappedEye !== snappedEyeTileIdx
        || layoutNums.landmarkRadius !== landmarkRadius;
      let detailedTilesChanged = false;
      for (let zIdx = 0; zIdx < ZONES.length; zIdx++) {
        const hasDistant = zoneStageFor(zIdx) < 2;
        if (hasDistant) stageMask |= 1 << zIdx;
        if (detailedVisibleRef.current[zIdx]) {
          const dTile = Math.round((zoneZ.current[zIdx] - scroll + 40) / ZONE_LEN);
          detailedTileByZone[zIdx] = dTile;
        }
        if (layoutNums.detailedTiles[zIdx] !== detailedTileByZone[zIdx]) detailedTilesChanged = true;
      }
      const visibilityChanged = detailedTilesChanged || layoutNums.stageMask !== stageMask;
      const isBoardingFlight = phase === "entering" || phase === "exiting";
      // Une tuile qui change de niveau doit disparaître de l'autre lot dans la même image.
      if (visibilityChanged || (windowChanged && (!isBoardingFlight || now >= nextFlightLayoutAtRef.current))) {
        if (isBoardingFlight) nextFlightLayoutAtRef.current = now + 260;
        layoutNums.winFirst = winFirst;
        layoutNums.winLast = winLast;
        layoutNums.snappedEye = snappedEyeTileIdx;
        layoutNums.landmarkRadius = landmarkRadius;
        layoutNums.stageMask = stageMask;
        layoutNums.layoutDirty = false;
        for (let zIdx = 0; zIdx < ZONES.length; zIdx++) {
          layoutNums.detailedTiles[zIdx] = detailedTileByZone[zIdx];
        }
        const originZ = snappedEyeTileIdx * ZONE_LEN;
        distantOriginZRef.current = originZ;
        if (distantScrollGroupRef.current) {
          distantScrollGroupRef.current.position.z = scroll + originZ;
        }
        const distantZoneZs = distantZoneZsRef.current;
        for (let zIdx = 0; zIdx < ZONES.length; zIdx++) distantZoneZs[zIdx].length = 0;
        let tileCount = 0;
        let dashCountOut = 0;
        for (let tileIdx = winFirst; tileIdx <= winLast && tileCount < distantTileCapacity; tileIdx++) {
          const localZ = -40 + tileIdx * ZONE_LEN;
          const worldZ = localZ + scroll;
          if (worldZ - ZONE_LEN * 0.5 > spanMax) continue;
          const relZ = localZ - originZ;
          const slot = ((-tileIdx % ZONES.length) + ZONES.length) % ZONES.length;
          const zoneIdx = zoneOrder[slot] ?? 0;
          const withinLandmarkHorizon = Math.abs(worldZ - eyeZ) <= landmarkRadius;
          if (detailedTileByZone[zoneIdx] === tileIdx) {
            if (zoneStageFor(zoneIdx) < 2 && withinLandmarkHorizon && distantZoneZs[zoneIdx].length < distantZoneCapacity) {
              distantZoneZs[zoneIdx].push(relZ);
            }
            continue;
          }
          const zone = ZONES[zoneIdx];

          distantMatrix.makeTranslation(0, -0.34, relZ);
          distantGroundRef.current.setMatrixAt(tileCount, distantMatrix);
          distantColor.set(zone.ground);
          distantGroundRef.current.setColorAt(tileCount, distantColor);

          distantMatrix.makeTranslation(0, -0.44, relZ);
          distantShoreRef.current.setMatrixAt(tileCount, distantMatrix);
          distantColor.set(zone.shore);
          distantShoreRef.current.setColorAt(tileCount, distantColor);

          distantMatrix.makeTranslation(0, 0, relZ);
          distantRoadRef.current.setMatrixAt(tileCount, distantMatrix);

          distantYellowRef.current.setMatrixAt(tileCount, distantMatrix);
          distantRailRef.current.setMatrixAt(tileCount, distantMatrix);

          if (Math.abs(tileIdx - snappedEyeTileIdx) <= 9 && dashCountOut < distantDashCapacity) {
            distantDashRef.current.setMatrixAt(dashCountOut++, distantMatrix);
          }

          if (withinLandmarkHorizon && distantZoneZs[zoneIdx].length < distantZoneCapacity) {
            distantZoneZs[zoneIdx].push(relZ);
          }

          tileCount += 1;
        }
        distantGroundRef.current.count = tileCount;
        distantShoreRef.current.count = tileCount;
        distantRoadRef.current.count = tileCount;
        distantYellowRef.current.count = tileCount;
        distantRailRef.current.count = tileCount;
        distantDashRef.current.count = dashCountOut;
        const matRange = tileCount * 16;
        for (const inst of [
          distantGroundRef.current,
          distantShoreRef.current,
          distantRoadRef.current,
          distantYellowRef.current,
          distantRailRef.current,
        ]) {
          inst.instanceMatrix.clearUpdateRanges();
          if (matRange > 0) inst.instanceMatrix.addUpdateRange(0, matRange);
          inst.instanceMatrix.needsUpdate = true;
        }
        distantDashRef.current.instanceMatrix.clearUpdateRanges();
        if (dashCountOut > 0) distantDashRef.current.instanceMatrix.addUpdateRange(0, dashCountOut * 16);
        distantDashRef.current.instanceMatrix.needsUpdate = true;
        for (const inst of [distantGroundRef.current, distantShoreRef.current]) {
          if (inst.instanceColor) {
            inst.instanceColor.clearUpdateRanges();
            if (tileCount > 0) inst.instanceColor.addUpdateRange(0, tileCount * 3);
            inst.instanceColor.needsUpdate = true;
          }
        }

        const originSame = originZ === prevZoneOriginZRef.current;
        prevZoneOriginZRef.current = originZ;
        const prevCounts = prevZoneTileCountRef.current;
        const prevHashes = prevZoneTileHashRef.current;
        for (let zIdx = 0; zIdx < ZONES.length; zIdx++) {
          const zs = distantZoneZs[zIdx];
          const meshes = distantZoneMeshRefs.current[zIdx];
          if (!meshes) continue;
          const count = zs.length;
          let zHash = count;
          for (let k = 0; k < count; k++) {
            zHash = ((zHash * 31) ^ Math.round(zs[k])) | 0;
          }
          if (originSame && count === prevCounts[zIdx] && zHash === prevHashes[zIdx]) {
            continue;
          }
          prevCounts[zIdx] = count;
          prevHashes[zIdx] = zHash;
          const sphereCenterZ = count > 0 ? (zs[0] + zs[count - 1]) * 0.5 : 0;
          const sphereRadius = count > 0 ? Math.abs(zs[count - 1] - zs[0]) * 0.5 + 120 : 1;
          for (let bIdx = 0; bIdx < meshes.length; bIdx++) {
            const mesh = meshes[bIdx];
            if (!mesh) continue;
            mesh.count = count;
            mesh.visible = count > 0;
            if (count > 0) {
              for (let k = 0; k < count; k++) {
                distantMatrix.makeTranslation(0, 0, zs[k]);
                mesh.setMatrixAt(k, distantMatrix);
              }
              mesh.instanceMatrix.clearUpdateRanges();
              mesh.instanceMatrix.addUpdateRange(0, count * 16);
              mesh.instanceMatrix.needsUpdate = true;
              if (!mesh.boundingSphere) mesh.boundingSphere = new THREE.Sphere();
              mesh.boundingSphere.center.set(0, 18, sphereCenterZ);
              mesh.boundingSphere.radius = sphereRadius;
            }
          }
        }
      }
    }

    // Calcul de la zone active et fondu météorologique continu
    if (worldRef.current) {
      const { zone, visit } = getActiveZoneLoopState(scroll, zoneOrder, ZONE_LEN);
      const targetWeather = weatherForLandscape(zone, visit, worldSeed);
      const currentWeather = worldRef.current.weather;
      let targetIntensity = 0;
      if (targetWeather === currentWeather) {
        targetIntensity = targetWeather === "clear" ? 0 : targetWeather === "rain" ? 0.9 : 0.72;
      } else if (worldRef.current.weatherIntensity <= 0.01) {
        worldRef.current.weather = targetWeather;
        targetIntensity = targetWeather === "clear" ? 0 : targetWeather === "rain" ? 0.9 : 0.72;
      }
      worldRef.current.zone = zone;
      worldRef.current.weatherIntensity +=
        (targetIntensity - worldRef.current.weatherIntensity) * Math.min(1, frameDt * 0.65);
    }
  }, -0.4);

  return (
    <group>
      <WorldOcean worldRef={worldRef} wakesRef={seaWakesRef} reducedMotion={reducedMotion} />
      {seaCreaturesReady && (
        <WorldSeaCreatures
          worldRef={worldRef}
          wakesRef={seaWakesRef}
          cabinCenterZ={cabinCenterZ}
          reducedMotion={reducedMotion}
          lowPower={lowPower}
          slotLimit={seaCreatureSlots}
          cullAhead={seaCreatureCullAhead}
          cullBehind={seaCreatureCullBehind}
        />
      )}

      {/* Îles avec apparition progressive des reliefs et décors */}
      {ZONES.map((zone, i) => {
        const stage = zoneStageFor(i);
        return (
          <group
            key={zone.name}
            name={`world-island-${i}`}
            ref={(el: THREE.Group | null) => {
              zoneRefs.current[i] = el;
            }}
          >
            {/* Terre principale (abaissée sous la chaussée pour éviter tout Z-fighting au dézoom) */}
            <mesh position={[0, -0.48, 0]} receiveShadow>
              <boxGeometry args={[96, 0.6, ZONE_LEN - 16]} />
              <meshStandardMaterial color={zone.ground} roughness={0.9} />
            </mesh>
            {stage >= 1 && (
              <IslandTerrain
                zone={i}
                terrainRef={(el: THREE.Mesh | null) => {
                  terrainRefs.current[i] = el;
                }}
              />
            )}
            {stage >= 2 && (
              <group ref={(element: THREE.Group | null) => { sceneryRefs.current[i * 3] = element; }}>
                <WorldSetPiece
                  zone={i}
                  lowPower={lowPower}
                  reducedMotion={reducedMotion}
                  onMeshesReady={() => dirtyZonesRef.current.add(i)}
                />
              </group>
            )}
            {[-1, 1].map((side, part) => stage >= 3 + part ? (
              <group
                key={side}
                ref={(element: THREE.Group | null) => { sceneryRefs.current[i * 3 + part + 1] = element; }}
              >
                <WorldForeground
                  zone={i}
                  side={side}
                  lowPower={lowPower}
                  onMeshesReady={() => dirtyZonesRef.current.add(i)}
                />
              </group>
            ) : null)}
            <IslandShore zone={i} />
            {/* Tronçon de route intégré au paysage (4 meshes fusionnés par île au lieu de 21) */}
            <mesh name="world-road-deck" geometry={sharedRoadAssets.roadGeo} material={sharedRoadAssets.roadMat} receiveShadow dispose={null} />
            <mesh geometry={sharedRoadAssets.yellowGeo} material={sharedRoadAssets.yellowMat} dispose={null} />
            <mesh geometry={sharedRoadAssets.railGeo} material={sharedRoadAssets.railMat} dispose={null} />
            <mesh geometry={sharedRoadAssets.dashGeo} material={sharedRoadAssets.dashMat} dispose={null} />
          </group>
        );
      })}

      {/* Tuiles d'îles simplifiées (LOD lointain) portées par un groupe défilant (0 upload GPU/frame) */}
      <group ref={distantScrollGroupRef} name="world-distant-islands">
        <instancedMesh key={`dg-${distantTileCapacity}`} ref={distantGroundRef} args={[undefined, undefined, distantTileCapacity]} count={0} frustumCulled={false} raycast={() => null}>
          <boxGeometry args={[96, 0.6, ZONE_LEN - 16]} />
          <meshStandardMaterial roughness={0.92} />
        </instancedMesh>
        <instancedMesh key={`ds-${distantTileCapacity}`} ref={distantShoreRef} args={[undefined, undefined, distantTileCapacity]} count={0} frustumCulled={false} raycast={() => null}>
          <boxGeometry args={[104, 0.32, ZONE_LEN - 8]} />
          <meshStandardMaterial roughness={0.95} />
        </instancedMesh>
        {distantZoneBatches.map((batches, zoneIdx) =>
          batches.map((batch, batchIdx) => (
            <instancedMesh
              key={`dlod-${zoneIdx}-${batch.material.uuid}-${distantZoneCapacity}`}
              ref={(el: THREE.InstancedMesh | null) => {
                if (!distantZoneMeshRefs.current[zoneIdx]) distantZoneMeshRefs.current[zoneIdx] = [];
                distantZoneMeshRefs.current[zoneIdx][batchIdx] = el;
              }}
              args={[batch.geometry, batch.material, distantZoneCapacity]}
              count={0}
              visible={false}
              frustumCulled
              dispose={null}
              raycast={() => null}
            />
          )),
        )}
        <instancedMesh key={`dr-${distantTileCapacity}`} ref={distantRoadRef} name="world-distant-road" args={[sharedRoadAssets.roadGeo, sharedRoadAssets.roadMat, distantTileCapacity]} count={0} frustumCulled={false} dispose={null} raycast={() => null} />
        <instancedMesh key={`dy-${distantTileCapacity}`} ref={distantYellowRef} args={[sharedRoadAssets.yellowGeo, sharedRoadAssets.yellowMat, distantTileCapacity]} count={0} frustumCulled={false} dispose={null} raycast={() => null} />
        <instancedMesh key={`drail-${distantTileCapacity}`} ref={distantRailRef} args={[sharedRoadAssets.distantRailGeo, sharedRoadAssets.railMat, distantTileCapacity]} count={0} frustumCulled={false} dispose={null} raycast={() => null} />
        <instancedMesh key={`ddash-${distantDashCapacity}`} ref={distantDashRef} args={[sharedRoadAssets.dashGeo, sharedRoadAssets.dashMat, distantDashCapacity]} count={0} frustumCulled={false} dispose={null} raycast={() => null} />
      </group>

      {/* Décors 3D enrichis des mondes */}
      {visibleProps.map((p, i) => (
        <group
          key={p.id ?? i}
          name={`world-prop-${p.type}-${p.id ?? i}`}
          ref={(el: THREE.Group | null) => {
            propRefs.current[i] = el;
          }}
          position={[p.x, p.y ?? 0, 0]}
          rotation={[0, p.rot, 0]}
        >
          <WorldLandmark def={p} onReady={() => dirtyPropsRef.current.add(i)} />
        </group>
      ))}
    </group>
  );
});

export default World;
