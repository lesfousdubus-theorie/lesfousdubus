import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
  Points,
  MathUtils,
  Ray,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  type PerspectiveCamera,
} from "three";
import { arrowHead, arrowPlacement, circle, lightPath, returnPath } from "./geometry";
import { timelineLabels } from "./labels";
import { harleyCurtains } from "./harley";
import {
  leftEnd,
  rightEnd,
  yearToX,
  type ChronologieBundle,
  type TimelineEvent,
} from "./chronology";

const particlesVertex = `
  attribute float size;
  attribute float light;
  uniform float seconds;
  uniform float pixelRatio;
  uniform bool dust;
  varying float intensity;
  void main() {
    vec3 loc = position;
    intensity = light;
    if (dust && seconds >= 0.) {
      loc.y += .14 * sin(seconds * .21 + 4. * position.x);
      loc.x += .07 * cos(seconds * .28 + 2. * position.z);
      intensity *= .76 + .24 * sin(seconds * .61 + position.z * 5.);
    }
    vec4 projected = modelViewMatrix * vec4(loc, 1.);
    gl_Position = projectionMatrix * projected;
    float scale = clamp(28. / -projected.z, .35, 2.8);
    gl_PointSize = size * pixelRatio * (dust ? scale : clamp(scale, .65, 1.4));
    if (dust) intensity *= smoothstep(3., 12., -projected.z);
  }
`;

const particlesFragment = `
  uniform bool dust;
  varying float intensity;
  void main() {
    vec2 p = (gl_PointCoord - .5) * 2.;
    float d = length(p);
    if (d >= 1.) discard;
    float centre = 1. - smoothstep(.08, .17, d);
    float beam = exp(-abs(p.y) * 80. - abs(p.x) * 4.);
    float halo = exp(-d * 4.3);
    vec3 col = mix(vec3(.32, .65, 1.), vec3(1.), min(1., centre + halo));
    float alpha = min(1., centre + halo * .85 + beam * .45);
    if (dust) {
      col = mix(vec3(.24, .59, 1.), vec3(.82, .96, 1.), intensity);
      alpha = .84 * (1. - smoothstep(.06, .46, d)) + .16 * (1. - smoothstep(.25, 1., d));
    }
    gl_FragColor = vec4(col, intensity * alpha);
  }
`;

function pointCloud(data: number[][], dust: boolean) {
  const shape = new BufferGeometry();
  shape.setAttribute("position", new Float32BufferAttribute(data.flatMap((p) => p.slice(0, 3)), 3));
  shape.setAttribute("size", new Float32BufferAttribute(data.map((p) => p[3]), 1));
  shape.setAttribute("light", new Float32BufferAttribute(data.map((p) => p[4]), 1));
  const material = new ShaderMaterial({
    uniforms: { seconds: { value: 0 }, pixelRatio: { value: 1 }, dust: { value: dust } },
    vertexShader: particlesVertex,
    fragmentShader: particlesFragment,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: AdditiveBlending,
  });
  return new Points(shape, material);
}

function suspendedDust() {
  let seed = 1153;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const centerX = (leftEnd + rightEnd) / 2;
  return pointCloud(
    Array.from({ length: 4600 }, () => {
      const radius = 8 + 70 * random();
      const angle = random() * Math.PI * 2;
      const scale = random() ** 3;
      return [
        centerX + Math.sin(angle) * radius,
        random() * 32 - 12,
        Math.cos(angle) * radius,
        1.4 + 5.2 * scale,
        0.17 + random() * 0.52,
      ];
    }),
    true,
  );
}

export function project(point: Vector3, camera: PerspectiveCamera, viewport: Vector2, out: Vector3) {
  out.copy(point).project(camera);
  out.x = (out.x + 1) * viewport.x * 0.5;
  out.y = (1 - out.y) * viewport.y * 0.5;
  return out;
}

export function createSpace(viewport: Vector2, bundle: ChronologieBundle) {
  const { eventById, events, partnerOf, periods, returns } = bundle;
  const scene = new Scene();
  const dust = suspendedDust();
  dust.renderOrder = -10;
  scene.add(dust);

  const orderedReturns = returns
    .map((link) => ({
      link,
      fromEv: eventById.get(link.from)!,
      toEv: eventById.get(link.to)!,
    }))
    .sort((a, b) => b.fromEv.x - a.fromEv.x || a.toEv.x - b.toEv.x);
  const curves = orderedReturns.map(({ fromEv, toEv }, index) =>
    returnPath(fromEv.x, toEv.x, index / Math.max(1, orderedReturns.length - 1)),
  );
  const paths = orderedReturns.map(({ link, fromEv, toEv }, index) => {
    const points = curves[index];
    const color = link.color;
    const stroke = lightPath(points, viewport, color, { thickness: 2.05, radius: 12, opacity: 0.82 });
    const middle = arrowPlacement(curves, index);
    const tangent = points[middle + 1].clone().sub(points[middle - 1]);
    const arrow = arrowHead(points[middle], tangent, color);
    arrow.scale.setScalar(1.42);
    scene.add(stroke, arrow);
    return { link, fromEv, toEv, points, stroke, arrow, strength: 0.82, screen: points.map(() => new Vector3()) };
  });

  const axisPoints = Array.from(
    { length: 129 },
    (_, index) => new Vector3(leftEnd + ((rightEnd - leftEnd) * index) / 128, 0, 0),
  );
  const axis = periods.map((period) => {
    const points = Array.from(
      { length: 65 },
      (_, i) => new Vector3(MathUtils.lerp(period.start, period.end, i / 64), 0, 0),
    );
    const segment = lightPath(points, viewport, period.color, { thickness: 3.2, radius: 28 });
    scene.add(segment);
    return segment;
  });
  const future = arrowHead(new Vector3(rightEnd, 0, 0), new Vector3(1, 0, 0), periods[2].color);
  scene.add(future);

  const tickLocations: number[] = [];
  const majorYears = [-5000, -4000, -3000, -1500, -1100, -1000, -900, -800, -700, -600, -500, -400, -300, -200, -100, 0];
  const minorYears: number[] = [];
  for (let y = -950; y < -200; y += 100) minorYears.push(y);
  for (let y = -180; y < -20; y += 20) minorYears.push(y);
  for (let y = -15; y < 0; y += 5) minorYears.push(y);
  for (const y of majorYears) {
    const x = yearToX(y);
    if (x < leftEnd || x > rightEnd) continue;
    tickLocations.push(x, 0, -0.22, x, 0, 0.22);
  }
  for (const y of minorYears) {
    const x = yearToX(y);
    if (x < leftEnd || x > rightEnd) continue;
    tickLocations.push(x, 0, -0.1, x, 0, 0.1);
  }
  const ticks = new BufferGeometry();
  ticks.setAttribute("position", new Float32BufferAttribute(tickLocations, 3));
  const graduations = new LineSegments(
    ticks,
    new LineBasicMaterial({
      color: "#b5dbff",
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  scene.add(graduations);

  const uniqueAnchors = new Map<string, TimelineEvent>();
  for (const e of events) {
    const key = e.x.toFixed(4);
    const prev = uniqueAnchors.get(key);
    if (!prev || e.portalLead || (e.major && !prev.major)) uniqueAnchors.set(key, e);
  }
  const anchors = pointCloud(
    [...uniqueAnchors.values()].map((e) => [
      e.x,
      0,
      0,
      e.portal ? 84 : e.major ? 56 : 24,
      e.major ? 1 : 0.79,
    ]),
    false,
  );
  scene.add(anchors);

  const rings = [...uniqueAnchors.values()]
    .filter((e) => e.major)
    .map((event) => {
      const color = event.portal?.color ?? event.color;
      const isPortal = Boolean(event.portal);
      const ring = lightPath(circle(isPortal ? 0.42 : 0.227), viewport, color, {
        thickness: 1.6,
        radius: 8,
        opacity: 0.89,
      });
      const outer = lightPath(circle(isPortal ? 0.68 : 0.34), viewport, color, {
        thickness: 0.85,
        radius: 5,
        opacity: 0.43,
      });
      ring.position.x = outer.position.x = event.x;
      scene.add(ring, outer);
      return { event, ring, outer };
    });

  const position = new Vector3();
  const labels = timelineLabels(viewport, paths[0].points, Math.min(...paths.map((p) => p.toEv.x)), bundle);
  const harley = harleyCurtains(bundle);
  scene.add(labels.group, harley.group);

  function projectPaths(camera: PerspectiveCamera, zoom: number) {
    const focalLength = 0.5 * viewport.y * camera.projectionMatrix.elements[5];
    const narrow = Math.min(viewport.x, viewport.y) < 550;
    const baseSize = narrow ? 32 : Math.min(75, viewport.x / 19);
    for (const { ring, outer } of rings) {
      const depth = -position.copy(ring.position).applyMatrix4(camera.matrixWorldInverse).z;
      const scale = Math.max(0.001, Math.min(1, (depth * baseSize) / focalLength));
      ring.scale.setScalar(scale);
      outer.scale.setScalar(scale);
    }
    const distance = -position.set(0, 0, 0).applyMatrix4(camera.matrixWorldInverse).z;
    graduations.scale.z = Math.max(0, Math.min(1, (distance * baseSize) / focalLength));
    for (const segment of axis) segment.material.uniforms.thickness.value = narrow ? 2.45 : 3.25;
    const behindCurtains = camera.position.z < -0.34;
    for (const path of paths) {
      path.stroke.renderOrder = behindCurtains ? -4 : 0;
      path.arrow.renderOrder = behindCurtains ? -3 : 2;
      for (let index = 0; index < path.points.length; index++) {
        project(path.points[index], camera, viewport, path.screen[index]);
      }
    }
    labels.layout(camera, zoom);
  }

  const ray = new Ray();
  const rayPoint = new Vector3();
  const nearest = new Vector3();
  const planeHit = new Vector3();

  function zoomPoint(x: number, y: number, camera: PerspectiveCamera, out: Vector3, allowArc = true) {
    ray.origin.copy(camera.position);
    ray.direction
      .set((2 * x) / viewport.x - 1, 1 - (2 * y) / viewport.y, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    if (allowArc) {
      let best = 12 * 12;
      let hitArc = false;
      for (const { screen, points } of paths) {
        for (let i = 0; i < screen.length; i++) {
          const p = screen[i];
          if (p.z > 1 || p.z < -1) continue;
          const squared = (p.x - x) ** 2 + (p.y - y) ** 2;
          if (squared < best) {
            out.copy(points[i]);
            best = squared;
            hitArc = true;
          }
        }
      }
      if (hitArc) return;
    }

    let bestT = Infinity;
    if (Math.abs(ray.direction.z) > 1e-4) {
      const tZ = -ray.origin.z / ray.direction.z;
      if (tZ > 0.2 && tZ < bestT) {
        planeHit.copy(ray.origin).addScaledVector(ray.direction, tZ);
        if (planeHit.y >= -0.6 && planeHit.y <= 24 && planeHit.x >= leftEnd - 12 && planeHit.x <= rightEnd + 12) {
          bestT = tZ;
          out.copy(planeHit);
        }
      }
    }
    if (Math.abs(ray.direction.y) > 1e-4) {
      const tY = -ray.origin.y / ray.direction.y;
      if (tY > 0.2 && tY < bestT) {
        planeHit.copy(ray.origin).addScaledVector(ray.direction, tY);
        if (
          planeHit.z >= -0.6 && planeHit.z <= 45
          && planeHit.x >= leftEnd - 12
          && planeHit.x <= rightEnd + 12
        ) {
          bestT = tY;
          out.copy(planeHit);
        }
      }
    }
    if (bestT < Infinity) return;

    ray.distanceSqToSegment(axisPoints[0], axisPoints[axisPoints.length - 1], rayPoint, out);
  }

  function constrainView(camera: PerspectiveCamera, target: Vector3, cards: Vector3[]) {
    const distance = camera.position.distanceTo(target);
    const limit = (0.7 * Math.min(1, camera.aspect) * distance) / camera.projectionMatrix.elements[5];
    nearest.set(MathUtils.clamp(target.x, leftEnd, rightEnd), 0, 0);
    let best = nearest.distanceToSquared(target);
    if (best <= limit * limit) return;
    for (const centre of cards) {
      const d = centre.distanceToSquared(target);
      if (d <= limit * limit) return;
      if (d < best) {
        nearest.copy(centre);
        best = d;
      }
    }
    for (const { points } of paths) {
      for (const point of points) {
        const d = point.distanceToSquared(target);
        if (d <= limit * limit) return;
        if (d < best) {
          nearest.copy(point);
          best = d;
        }
      }
    }
    const correction = nearest.sub(target).setLength(Math.sqrt(best) - limit);
    target.add(correction);
    camera.position.add(correction);
  }

  function pickPath(x: number, y: number, hitRadius: number) {
    let bestDistance = hitRadius ** 2;
    let selected: TimelineEvent | undefined;
    for (const path of paths) {
      for (let index = 1; index < path.screen.length; index++) {
        const a = path.screen[index - 1];
        const b = path.screen[index];
        if (a.z > 1 || a.z < -1 || b.z > 1 || b.z < -1) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
        const distance = (x - a.x - t * dx) ** 2 + (y - a.y - t * dy) ** 2;
        if (distance < bestDistance) {
          bestDistance = distance;
          selected = path.toEv;
        }
      }
    }
    return selected;
  }

  function pickWorld(x: number, y: number, camera: PerspectiveCamera, touch = false) {
    return harley.pickWorld(x, y, camera, viewport, touch);
  }

  function update(
    seconds: number,
    ratio: number,
    hover: TimelineEvent | undefined,
    selection: TimelineEvent | undefined,
    positions: Vector3[],
    smoothing: number,
    highlightAdapted = false,
  ) {
    const focus = selection ?? hover;
    labels.update(smoothing);
    harley.update(positions, smoothing);
    const narrow = Math.min(viewport.x, viewport.y) < 550;
    dust.material.uniforms.seconds.value = seconds;
    dust.material.uniforms.pixelRatio.value = ratio;
    anchors.material.uniforms.pixelRatio.value = ratio * (narrow ? 0.77 : 1);
    for (const path of paths) {
      const selected = focus?.trip?.route === path.link;
      const adaptedArc = highlightAdapted && !focus && path.fromEv.adapted;
      const emphasis = selected
        ? 1.25
        : focus?.isLinked
          ? 0.13
          : highlightAdapted && !focus
            ? adaptedArc
              ? 1.08
              : 0.14
            : 0.82;
      path.strength += (emphasis - path.strength) * smoothing;
      const uniforms = path.stroke.material.uniforms;
      uniforms.opacity.value = path.strength;
      uniforms.radius.value = selected || adaptedArc ? 19 : 12;
      uniforms.thickness.value = selected ? (narrow ? 3.2 : 4.2) : adaptedArc ? (narrow ? 2.1 : 2.9) : narrow ? 1.45 : 2.05;
      path.arrow.scale.setScalar(1.42 + Math.max(0, path.strength - 0.82) * 0.78);
      path.arrow.material.opacity = selected ? 1 : Math.min(0.96, path.strength * 1.15);
    }
    const partner = focus && partnerOf(focus);
    for (const { event, ring, outer } of rings) {
      const target = event.x === focus?.x || event.x === partner?.x;
      ring.material.uniforms.thickness.value = target ? 2.7 : 1.6;
      outer.material.uniforms.opacity.value = target ? 0.92 : 0.43;
    }
  }

  return { scene, update, projectPaths, pickPath, pickWorld, zoomPoint, constrainView };
}
