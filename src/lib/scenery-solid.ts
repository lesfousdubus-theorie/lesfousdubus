import type { BufferAttribute, InterleavedBufferAttribute } from "three";

const QUANTIZE_SCALE = 1e5;
const DEGENERATE_AREA2_SQ = 1e-20;
const MIN_SIGNED_VOLUME6 = 1e-9;

function weldVertex(
  vertexIds: Map<string, number>,
  x: number,
  y: number,
  z: number,
): number {
  const key = `${Math.round(x * QUANTIZE_SCALE)},${Math.round(y * QUANTIZE_SCALE)},${Math.round(z * QUANTIZE_SCALE)}`;
  let id = vertexIds.get(key);
  if (id === undefined) {
    id = vertexIds.size;
    vertexIds.set(key, id);
  }
  return id;
}

function addDirectedEdge(edgeCounts: Map<string, number>, from: number, to: number): void {
  const key = from < to ? `${from}:${to}` : `${to}:${from}`;
  const direction = from < to ? 1 : -1;
  edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + direction);
}

/**
 * Verifies whether the triangle range `[start, end)` encloses a solid volume.
 * Welds vertices at quantized coordinates (~1e-5) so UV/normal/material seams
 * match geometrically, skips degenerate facets, requires every geometric edge
 * to have balanced opposite orientations, and requires nonzero signed volume.
 */
export function hasClosedScenerySurface(
  positions: BufferAttribute | InterleavedBufferAttribute,
  indices: BufferAttribute | null,
  start: number,
  end: number,
): boolean {
  const vertexCount = positions.count;
  const maxEnd = Math.min(end, indices ? indices.count : vertexCount);
  const clampedStart = Math.max(0, start);
  if (maxEnd - clampedStart < 12) return false;

  const vertexIds = new Map<string, number>();
  const edgeCounts = new Map<string, number>();

  let hasOrigin = false;
  let ox = 0;
  let oy = 0;
  let oz = 0;
  let signedVolume6 = 0;
  let absVolume6 = 0;
  let validTriangles = 0;

  for (let i = clampedStart; i + 2 < maxEnd; i += 3) {
    const ia = indices ? indices.getX(i) : i;
    const ib = indices ? indices.getX(i + 1) : i + 1;
    const ic = indices ? indices.getX(i + 2) : i + 2;
    if (
      ia < 0 || ib < 0 || ic < 0 ||
      ia >= vertexCount || ib >= vertexCount || ic >= vertexCount
    ) {
      return false;
    }

    const ax = positions.getX(ia);
    const ay = positions.getY(ia);
    const az = positions.getZ(ia);
    const bx = positions.getX(ib);
    const by = positions.getY(ib);
    const bz = positions.getZ(ib);
    const cx = positions.getX(ic);
    const cy = positions.getY(ic);
    const cz = positions.getZ(ic);

    if (!Number.isFinite(ax + ay + az + bx + by + bz + cx + cy + cz)) {
      return false;
    }

    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const acx = cx - ax;
    const acy = cy - ay;
    const acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    if (nx * nx + ny * ny + nz * nz <= DEGENERATE_AREA2_SQ) continue;

    const va = weldVertex(vertexIds, ax, ay, az);
    const vb = weldVertex(vertexIds, bx, by, bz);
    const vc = weldVertex(vertexIds, cx, cy, cz);
    if (va === vb || vb === vc || vc === va) continue;

    if (!hasOrigin) {
      ox = ax;
      oy = ay;
      oz = az;
      hasOrigin = true;
    }

    addDirectedEdge(edgeCounts, va, vb);
    addDirectedEdge(edgeCounts, vb, vc);
    addDirectedEdge(edgeCounts, vc, va);

    const tetVolume6 = (ax - ox) * nx + (ay - oy) * ny + (az - oz) * nz;
    signedVolume6 += tetVolume6;
    absVolume6 += Math.abs(tetVolume6);
    validTriangles++;
  }

  if (validTriangles < 4) return false;

  for (const balance of edgeCounts.values()) {
    if (balance !== 0) return false;
  }

  return Math.abs(signedVolume6) > Math.max(MIN_SIGNED_VOLUME6, absVolume6 * 1e-9);
}
