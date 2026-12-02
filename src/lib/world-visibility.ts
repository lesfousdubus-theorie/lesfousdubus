import {
  Box3, BufferAttribute, DynamicDrawUsage, Frustum, Matrix4, Mesh, Ray, Vector3,
  type BufferGeometry, type Camera, type Object3D,
} from "three";
import { hasClosedScenerySurface } from "./scenery-solid";

type SceneryPart = { bounds: Box3; start: number; end: number; closed?: boolean };
type GeometryMask = {
  sourceIndex: BufferAttribute | null;
  sourceDrawStart: number;
  sourceDrawCount: number;
  totalCount: number;
  filteredIndex: BufferAttribute | null;
  filteredHidden: number[];
  active: boolean;
};
type SceneryMesh = {
  mesh: Mesh;
  bounds: Box3;
  inverse: Matrix4;
  positions: ReturnType<BufferGeometry["getAttribute"]>;
  indices: BufferAttribute | null;
  parts: SceneryPart[];
  mask: GeometryMask | null;
};

const geometryMasks = new WeakMap<BufferGeometry, GeometryMask>();

function getGeometryMask(
  geometry: BufferGeometry,
  vertexCount: number,
  sourceIndex: BufferAttribute | null,
): GeometryMask {
  const existing = geometryMasks.get(geometry);
  if (existing) return existing;
  const mask: GeometryMask = {
    sourceIndex: sourceIndex?.clone() ?? null,
    sourceDrawStart: geometry.drawRange.start,
    sourceDrawCount: geometry.drawRange.count,
    totalCount: sourceIndex?.count ?? vertexCount,
    filteredIndex: sourceIndex,
    filteredHidden: [],
    active: false,
  };
  geometryMasks.set(geometry, mask);
  return mask;
}

/** Conserver les limites et les triangles de chaque pièce dans la géométrie fusionnée. */
export function setSceneryParts(combined: BufferGeometry, shapes: BufferGeometry[]) {
  let start = 0;
  combined.userData.sceneryParts = shapes.map(shape => {
    const end = start + (shape.getIndex()?.count ?? shape.getAttribute("position").count);
    const part = { bounds: shape.boundingBox!.clone(), start, end };
    start = end;
    return part;
  });
}

export function mirrorSceneryPartsX(geometry: BufferGeometry) {
  const parts: SceneryPart[] | undefined = geometry.userData.sceneryParts;
  for (const { bounds } of parts ?? []) {
    const minX = bounds.min.x;
    bounds.min.x = -bounds.max.x;
    bounds.max.x = -minX;
  }
}

export interface SceneryBoundsOptions {
  /**
   * Masquer tout l'objet mis en cache comme une seule unité lorsque la caméra entre dans un de ses volumes fermés.
   * Utilisé pour les props autonomes (WorldLandmark) ; par défaut, seule la pièce exacte touchée est masquée.
   */
  hideAsUnit?: boolean;
}

export function cacheSceneryBounds(
  object: Object3D,
  parentZ: number,
  options?: SceneryBoundsOptions,
) {
  const bounds = new Box3();
  const origin = new Matrix4().makeTranslation(0, 0, -parentZ);
  const meshes: SceneryMesh[] = [];
  const unitOption = Boolean(options?.hideAsUnit);
  let partCount = 0;
  let masked = false;
  object.updateWorldMatrix(true, true);
  object.traverse(child => {
    if (!(child instanceof Mesh)) return;
    const geometry: BufferGeometry = child.geometry;
    const positions = geometry.getAttribute("position");
    if (!positions) return;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const localBounds = geometry.boundingBox!;
    if (localBounds.isEmpty()) return;
    const existingMask = geometryMasks.get(geometry);
    const indices = existingMask ? existingMask.sourceIndex : geometry.getIndex();
    const matrix = new Matrix4().multiplyMatrices(origin, child.matrixWorld);
    bounds.union(localBounds.clone().applyMatrix4(matrix));
    const parts: SceneryPart[] = geometry.userData.sceneryParts ?? [
      { bounds: localBounds, start: 0, end: indices?.count ?? positions.count },
    ];
    const mask = !unitOption && parts.length > 1
      ? getGeometryMask(geometry, positions.count, indices)
      : null;
    partCount += parts.length;
    if (!unitOption && ((mask?.active ?? false) || (child !== object && !child.visible))) {
      masked = true;
    }
    meshes.push({
      mesh: child,
      bounds: localBounds.clone(),
      inverse: matrix.invert(),
      positions,
      indices: mask ? mask.sourceIndex : indices,
      parts,
      mask,
    });
  });
  const hideAsUnit = unitOption || partCount <= 1;
  return { object, bounds, meshes, hideAsUnit, masked };
}

export type SceneryBounds = ReturnType<typeof cacheSceneryBounds>;

function hasOddCrossings(distances: number[]) {
  distances.sort((a, b) => a - b);
  let crossings = 0;
  let last = -1;
  for (const distance of distances) {
    if (distance <= 1e-7 || distance - last <= 1e-6) continue;
    crossings++;
    last = distance;
  }
  return crossings % 2 === 1;
}

function sameHiddenParts(a: number[], b: number[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function writeIndices(target: Uint16Array | Uint32Array, write: number, source: BufferAttribute | null, start: number, end: number) {
  for (let i = start; i < end; i++) target[write++] = source?.getX(i) ?? i;
  return write;
}

function uploadIndices(index: BufferAttribute, count: number) {
  index.clearUpdateRanges();
  if (count > 0) index.addUpdateRange(0, count);
  index.needsUpdate = true;
}

function restoreGeometry(item: SceneryMesh) {
  const mask = item.mask;
  if (!mask?.active || !mask.filteredIndex) return;
  const geometry = item.mesh.geometry as BufferGeometry;
  const out = mask.filteredIndex.array as Uint16Array | Uint32Array;
  writeIndices(out, 0, mask.sourceIndex, 0, mask.totalCount);
  uploadIndices(mask.filteredIndex, mask.totalCount);
  geometry.setDrawRange(mask.sourceDrawStart, mask.sourceDrawCount);
  mask.filteredHidden.length = 0;
  mask.active = false;
}

function restoreScenery(scenery: SceneryBounds, restoreObjectMesh: boolean) {
  if (!scenery.masked) return;
  for (const item of scenery.meshes) {
    restoreGeometry(item);
    if ((restoreObjectMesh || item.mesh !== scenery.object) && !item.mesh.visible) {
      item.mesh.visible = true;
    }
  }
  scenery.masked = false;
}

function applyGeometryMask(item: SceneryMesh, hidden: number[]) {
  const mask = item.mask!;
  const geometry = item.mesh.geometry as BufferGeometry;
  if (mask.active && sameHiddenParts(hidden, mask.filteredHidden)) return;
  if (!mask.filteredIndex) {
    const useUint32 = item.positions.count >= 65535 || mask.sourceIndex?.array instanceof Uint32Array;
    const array = useUint32 ? new Uint32Array(mask.totalCount) : new Uint16Array(mask.totalCount);
    mask.filteredIndex = new BufferAttribute(array, 1).setUsage(DynamicDrawUsage);
    geometry.setIndex(mask.filteredIndex);
  }
  const out = mask.filteredIndex.array as Uint16Array | Uint32Array;
  const sourceIndex = mask.sourceIndex;
  let write = 0;
  let hiddenCursor = 0;
  for (let p = 0; p < item.parts.length; p++) {
    if (hiddenCursor < hidden.length && hidden[hiddenCursor] === p) {
      hiddenCursor++;
      continue;
    }
    const start = Math.max(item.parts[p].start, mask.sourceDrawStart);
    const end = Math.min(item.parts[p].end, mask.sourceDrawStart + mask.sourceDrawCount);
    write = writeIndices(out, write, sourceIndex, start, end);
  }
  mask.filteredHidden.length = hidden.length;
  for (let i = 0; i < hidden.length; i++) mask.filteredHidden[i] = hidden[i];
  uploadIndices(mask.filteredIndex, write);
  geometry.setDrawRange(0, write);
  mask.active = true;
}

export function createSceneryVisibility() {
  const frustum = new Frustum();
  const projection = new Matrix4();
  const worldBounds = new Box3();
  const offset = new Vector3();
  const eye = new Vector3();
  const eyeInZone = new Vector3();
  const localEye = new Vector3();
  const direction = new Vector3(.82, .43, .37).normalize();
  const forward = new Ray(new Vector3(), direction);
  const backward = new Ray(new Vector3(), direction.clone().negate());
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
  const outgoing: number[] = [], incoming: number[] = [];
  const hiddenParts: number[] = [];

  const isInsidePart = (
    positions: SceneryMesh["positions"],
    indices: BufferAttribute | null,
    part: SceneryPart,
  ) => {
    if (part.closed === false || !part.bounds.containsPoint(localEye)) return false;
    outgoing.length = 0;
    incoming.length = 0;
    for (let i = part.start; i + 2 < part.end; i += 3) {
      a.fromBufferAttribute(positions, indices?.getX(i) ?? i);
      b.fromBufferAttribute(positions, indices?.getX(i + 1) ?? i + 1);
      c.fromBufferAttribute(positions, indices?.getX(i + 2) ?? i + 2);
      if (forward.intersectTriangle(a, b, c, false, hit)) outgoing.push(localEye.distanceTo(hit));
      if (backward.intersectTriangle(a, b, c, false, hit)) incoming.push(localEye.distanceTo(hit));
    }
    if (!hasOddCrossings(outgoing) || !hasOddCrossings(incoming)) return false;
    // Deux parois ouvertes peuvent donner une intersection impaire dans les deux sens.
    part.closed ??= hasClosedScenerySurface(positions, indices, part.start, part.end);
    return part.closed;
  };

  const isInsideAny = (scenery: SceneryBounds) => {
    if (!scenery.bounds.containsPoint(eyeInZone)) return false;
    for (const item of scenery.meshes) {
      localEye.copy(eyeInZone).applyMatrix4(item.inverse);
      if (!item.bounds.containsPoint(localEye)) continue;
      forward.origin.copy(localEye);
      backward.origin.copy(localEye);
      for (const part of item.parts) {
        if (isInsidePart(item.positions, item.indices, part)) return true;
      }
    }
    return false;
  };

  return {
    begin(camera: Camera) {
      camera.updateMatrixWorld();
      eye.setFromMatrixPosition(camera.matrixWorld);
      frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    },
    update(scenery: SceneryBounds, z: number) {
      offset.set(0, 0, z);
      const inFrame = frustum.intersectsBox(worldBounds.copy(scenery.bounds).translate(offset));
      if (!inFrame) {
        scenery.object.visible = false;
        restoreScenery(scenery, false);
        return;
      }
      eyeInZone.copy(eye).sub(offset);
      if (scenery.hideAsUnit) {
        scenery.object.visible = !isInsideAny(scenery);
        return;
      }
      scenery.object.visible = true;
      if (!scenery.bounds.containsPoint(eyeInZone)) {
        restoreScenery(scenery, true);
        return;
      }
      let anyMasked = false;
      for (const item of scenery.meshes) {
        localEye.copy(eyeInZone).applyMatrix4(item.inverse);
        if (!item.bounds.containsPoint(localEye)) {
          restoreGeometry(item);
          if (!item.mesh.visible) item.mesh.visible = true;
          continue;
        }
        forward.origin.copy(localEye);
        backward.origin.copy(localEye);
        hiddenParts.length = 0;
        for (let p = 0; p < item.parts.length; p++) {
          if (isInsidePart(item.positions, item.indices, item.parts[p])) {
            hiddenParts.push(p);
          }
        }
        if (hiddenParts.length === 0) {
          restoreGeometry(item);
          if (!item.mesh.visible) item.mesh.visible = true;
        } else if (hiddenParts.length === item.parts.length) {
          restoreGeometry(item);
          item.mesh.visible = false;
          anyMasked = true;
        } else {
          if (!item.mesh.visible) item.mesh.visible = true;
          applyGeometryMask(item, hiddenParts);
          anyMasked = true;
        }
      }
      scenery.masked = anyMasked;
    },
  };
}
