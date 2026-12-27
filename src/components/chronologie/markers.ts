import {
  Euler,
  MathUtils,
  Quaternion,
  Raycaster,
  Vector2,
  Vector3,
  type PerspectiveCamera,
} from "three";
import type { ChronologieBundle, TimelineEvent } from "./chronology";
import { cardHeight, glassDepth, type glassLayer } from "./glass";
import { project } from "./space";
import { cardRails, overlaps, type Box } from "./layout";
import { createLeaders } from "./leaders";

type Glass = ReturnType<typeof glassLayer>;
const { clamp, smoothstep } = MathUtils;

function translate(x: number, y: number) {
  return `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) translate(-50%,-50%)`;
}

function makeButton(event: TimelineEvent, imuErrorLabel: string) {
  const button = document.createElement("button");
  button.className = "event-button";
  button.dataset.event = event.id;
  button.setAttribute("aria-label", (event.imuError ? imuErrorLabel + ", " : "") + event.title + ", " + event.date);
  button.setAttribute("aria-pressed", "false");
  button.textContent = event.title;
  button.style.width = "100px";
  button.style.height = 100 * cardHeight + "px";
  button.setAttribute("aria-controls", "inline-card");
  button.setAttribute("aria-expanded", "false");
  return button;
}

function makeMarker(items: TimelineEvent[], glass: Glass) {
  const event = items[0];
  const mesh = glass.createCase(items);
  const tilt = clamp(-event.x * 0.012 + (event.index % 2 ? -0.05 : 0.05), -0.22, 0.22);
  return {
    event,
    items,
    mesh,
    tilt,
    aspect: cardHeight * items.length,
    anchor: new Vector3(event.x, 0, 0),
    screen: new Vector3(),
    centre: new Vector3(),
    direction: new Vector2(),
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    worldWidth: 0,
    depth: 0,
    reach: 0,
    opacity: 0,
    goal: 0,
    hover: 0,
    boost: 1,
  };
}

type Marker = ReturnType<typeof makeMarker>;

export function createMarkers(scope: HTMLElement, viewport: Vector2, glass: Glass, bundle: ChronologieBundle) {
  const { eventById, events, imuErrorLabel } = bundle;
  const root = scope.querySelector<HTMLElement>(".markers-layer")!;
  const buttons = events.map((event) => makeButton(event, imuErrorLabel));
  const shells = events
    .filter((e) => !e.trip || e.id === e.trip.members[0].id)
    .map((e) => (e.trip ? e.trip.members.map((member) => eventById.get(member.id)!) : [e]));
  const markers = shells.map((items) => makeMarker(items, glass));
  const leaders = createLeaders(viewport, markers.length);
  const byEvent: Marker[] = [];
  for (const marker of markers) {
    for (const item of marker.items) byEvent[item.index] = marker;
  }
  const order = [...markers].sort((a, b) => Number(b.event.major) - Number(a.event.major) || a.event.x - b.event.x);
  const header = scope.querySelector<HTMLElement>(".chrono-header")!;
  const videoCard = scope.querySelector<HTMLElement>(".video-card");
  const topActions = scope.querySelector<HTMLElement>(".top-actions") ?? scope.querySelector<HTMLElement>(".back-link");
  const note = scope.querySelector<HTMLElement>(".chrono-note");
  const nav = scope.querySelector<HTMLElement>(".chrono-nav")!;
  root.replaceChildren(...buttons);

  const preview = document.createElement("div");
  const previewTitle = document.createElement("strong");
  const previewDate = document.createElement("span");
  preview.className = "marker-preview";
  preview.setAttribute("aria-hidden", "true");
  preview.append(previewTitle, previewDate);
  root.after(preview);

  const rails = cardRails(shells);
  const viewPoint = new Vector3();
  const rotation = new Euler(0, 0, 0, "YXZ");
  const turn = new Quaternion();
  const pointer = new Vector2();
  const gaze = new Vector2();
  const hit = new Vector2();
  const ray = new Raycaster();
  const showingCards = true;
  let layoutChanged = true;
  let moving = false;
  let previous: TimelineEvent | undefined;
  let previousSelection: TimelineEvent | undefined;
  let previousHighlightAdapted = false;
  let obstacles: Box[] = [];

  function boxFromRect(rect: DOMRect | undefined, pad = 0): Box | undefined {
    if (!rect || rect.width <= 0) return undefined;
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      width: rect.width + pad,
      height: rect.height + pad,
    };
  }

  function layout(camera: PerspectiveCamera, zoom: number, highlightAdapted = false) {
    const { x: w, y: h } = viewport;
    const focal = 0.5 * h * camera.projectionMatrix.elements[5];
    const occupied: Box[] = [];

    for (const marker of order) {
      const { event, mesh, centre, direction } = marker;
      const { x, height } = rails.placements[event.index];
      mesh.position.set(x, height, 0);
      const screen = project(marker.anchor, camera, viewport, marker.screen);
      project(mesh.position, camera, viewport, centre);
      marker.depth = -viewPoint.copy(mesh.position).applyMatrix4(camera.matrixWorldInverse).z;
      marker.x = centre.x;
      marker.y = centre.y;
      marker.worldWidth = rails.width;
      marker.width = (marker.worldWidth * focal) / Math.max(0.001, marker.depth);
      marker.height = marker.width * marker.aspect;
      marker.reach = direction.set(centre.x - screen.x, centre.y - screen.y).length();
      if (marker.reach > 0.001) direction.divideScalar(marker.reach);

      const onscreen = centre.z > -1 && centre.z < 1 && centre.x > -marker.width && centre.x < w + marker.width
        && centre.y > -marker.height && centre.y < h + marker.height;
      marker.goal = showingCards && onscreen ? smoothstep(marker.width, 1.5, 3.5) : 0;
      if (marker.goal > 0.15) occupied.push(marker);
    }

    const headerRect = header.getBoundingClientRect();
    const heading = {
      x: w / 2,
      y: headerRect.bottom * 0.5,
      width: Math.min(w * 0.85, 570),
      height: headerRect.bottom,
    };
    const videoBox = boxFromRect(videoCard?.getBoundingClientRect(), 8);
    const topActionsBox = boxFromRect(topActions?.getBoundingClientRect(), 8);
    const noteBox = boxFromRect(note?.getBoundingClientRect(), 8);
    const navRect = nav.getBoundingClientRect();
    const toolbar = {
      x: navRect.left + navRect.width / 2,
      y: navRect.top + navRect.height / 2,
      width: navRect.width,
      height: navRect.height,
    };
    const titleVisible = zoom < 1.28 && !occupied.some((box) => overlaps(box, heading, 0));
    const videoVisible = Boolean(videoBox) && zoom < 1.28 && !occupied.some((box) => overlaps(box, videoBox!, 0));
    const topActionsVisible = Boolean(topActionsBox) && zoom < 1.28 && !occupied.some((box) => overlaps(box, topActionsBox!, 0));
    const noteVisible = Boolean(noteBox) && (highlightAdapted || (zoom < 1.28 && !occupied.some((box) => overlaps(box, noteBox!, 0))));

    header.style.opacity = titleVisible ? "1" : "0";
    if (videoCard) {
      videoCard.style.opacity = videoVisible ? "1" : "0";
      videoCard.style.pointerEvents = videoVisible ? "" : "none";
    }
    if (topActions) {
      topActions.style.opacity = topActionsVisible ? "1" : "0";
      topActions.style.pointerEvents = topActionsVisible ? "" : "none";
    }
    if (note) {
      note.style.opacity = noteVisible ? "1" : "0";
      note.style.pointerEvents = noteVisible ? "auto" : "none";
    }
    obstacles = [toolbar];
    if (titleVisible) obstacles.push(heading);
    if (videoVisible && videoBox) obstacles.push(videoBox);
    if (topActionsVisible && topActionsBox) obstacles.push(topActionsBox);
    layoutChanged = true;
  }

  function related(event: TimelineEvent | undefined) {
    const ids = new Set<string>();
    if (event) {
      ids.add(event.id);
      const route = event.trip?.route;
      if (route) {
        if (route.shareDepartureWith) ids.add(route.shareDepartureWith);
        for (const link of [route, ...(route.companions ?? [])]) {
          ids.add(link.from);
          ids.add(link.to);
        }
        for (const consequence of route.consequences ?? []) ids.add(consequence.id);
      }
    }
    return ids;
  }

  function previewMarker(event?: TimelineEvent) {
    const marker = event && byEvent[event.index];
    if (!marker || !event) {
      preview.classList.remove("visible");
      return;
    }
    const keyboard = buttons[event.index].matches(":focus-visible");
    const x = keyboard ? marker.x : ((1 + pointer.x) * viewport.x) / 2;
    const y = keyboard ? marker.y : ((1 + pointer.y) * viewport.y) / 2;
    const onFace = marker.goal > 0.15 && Math.abs(x - marker.x) <= marker.width * 0.55
      && Math.abs(y - marker.y) <= marker.height * 0.55;
    if (onFace && marker.width >= 150) {
      preview.classList.remove("visible");
      return;
    }
    const title = !onFace && event.trip?.members.length
      ? event.trip.route.label ?? event.trip.members.map((member) => member.name).join(" · ")
      : event.title;
    const baseCaption = event.imuError ? imuErrorLabel + " · " + event.date : event.date;
    const caption = event.adapted ? `✦ ${baseCaption}` : baseCaption;
    if (previewTitle.textContent !== title || previewDate.textContent !== caption) {
      preview.style.setProperty("--event-color", event.color);
      previewTitle.textContent = title;
      previewDate.textContent = caption;
    }
    const half = preview.offsetWidth / 2 + 8;
    const gap = onFace ? marker.height / 2 + 8 : 15;
    const anchorY = onFace ? marker.y : y;
    const top = anchorY - gap - preview.offsetHeight;
    preview.style.translate = `${clamp(onFace ? marker.x : x, half, viewport.x - half) - half + 8}px ${top >= 8 ? top : anchorY + gap}px`;
    preview.classList.add("visible");
  }

  function maxBoost(marker: Marker, selectedIds: Set<string>) {
    if (!selectedIds.has(marker.event.id) || marker.goal < 0.15) return 1;
    let scale = 1.16;
    const room = (other: Box, otherScale = 1) => {
      const dx = Math.abs(marker.x - other.x);
      const dy = Math.abs(marker.y - other.y);
      return Math.max(
        (2 * dx - other.width * otherScale - 4) / marker.width,
        (2 * dy - other.height * otherScale - 4) / marker.height,
      );
    };
    for (const other of markers) {
      if (other === marker || other.goal < 0.15) continue;
      scale = Math.min(scale, room(other, selectedIds.has(other.event.id) ? 1.16 : 1));
    }
    for (const obstacle of obstacles) scale = Math.min(scale, room(obstacle));
    const { x: w, y: h } = viewport;
    scale = Math.min(
      scale,
      (2 * Math.min(marker.x, w - marker.x)) / marker.width,
      (2 * Math.min(marker.y, h - marker.y)) / marker.height,
    );
    return clamp(scale, 1, 1.16);
  }

  function update(
    camera: PerspectiveCamera,
    smoothing: number,
    hover: TimelineEvent | undefined,
    selected: TimelineEvent | undefined,
    highlightAdapted = false,
  ) {
    if (
      !layoutChanged
      && !moving
      && hover === previous
      && selected === previousSelection
      && highlightAdapted === previousHighlightAdapted
    ) return;
    moving = layoutChanged = false;
    previous = hover;
    previousSelection = selected;
    previousHighlightAdapted = highlightAdapted;
    gaze.lerp(pointer, smoothing);
    if (gaze.distanceToSquared(pointer) > 1e-6) moving = true;
    else gaze.copy(pointer);

    const focus = selected ?? hover;
    previewMarker(selected ? undefined : hover);
    const focusedIds = related(focus);
    const selectedIds = related(selected);
    for (const [index, marker] of markers.entries()) {
      const { items, mesh, event, screen, width, reach, direction } = marker;
      const hasAdapted = items.some((item) => item.adapted);
      const filterDim = highlightAdapted && !selected;
      const highlight = Number(focusedIds.has(event.id) || (filterDim && hasAdapted && !hover));
      const chosen = selectedIds.has(event.id);
      const opacityGoal = marker.goal * (
        selected?.isLinked && !chosen
          ? 0.30
          : filterDim && !hasAdapted
            ? 0.22
            : 1
      );
      marker.opacity += (opacityGoal - marker.opacity) * smoothing;
      marker.hover += (highlight - marker.hover) * smoothing;
      if (Math.abs(opacityGoal - marker.opacity) < 0.003) marker.opacity = opacityGoal;
      if (Math.abs(highlight - marker.hover) < 0.003) marker.hover = highlight;

      const allowedScale = maxBoost(marker, selectedIds);
      marker.boost = MathUtils.lerp(marker.boost, allowedScale, smoothing);
      if (chosen) marker.boost = Math.min(allowedScale, marker.boost);
      if (Math.abs(allowedScale - marker.boost) < 0.001) marker.boost = allowedScale;
      if (marker.opacity !== opacityGoal || marker.hover !== highlight || marker.boost !== allowedScale) moving = true;

      const alpha = marker.opacity;
      const shown = alpha > 0.018 && marker.depth > camera.near;
      mesh.visible = shown;
      for (const item of items) buttons[item.index].hidden = !shown;
      if (!shown) {
        leaders.hide(index);
        continue;
      }

      const rest = 1 - marker.hover;
      rotation.set(((0.085 + gaze.y * 0.07) * rest) / items.length, (marker.tilt + gaze.x * 0.1) * rest, 0);
      mesh.quaternion.copy(camera.quaternion).multiply(turn.setFromEuler(rotation));
      mesh.scale.setScalar(marker.worldWidth * marker.boost);
      mesh.material.uniforms.opacity.value = alpha;
      mesh.material.uniforms.focus.value = marker.hover;

      const drawWidth = width * marker.boost;
      const edge = (0.5 * drawWidth) / Math.max(Math.abs(direction.x), Math.abs(direction.y) / marker.aspect, 0.001);
      const cut = 4;
      const lineLength = reach - edge - cut + 2;
      const lineWidth = chosen ? 2 : 1;
      const lineX = screen.x + direction.x * cut;
      const lineY = screen.y + direction.y * cut;
      if (screen.z < -1 || screen.z > 1 || lineLength < 2) {
        leaders.hide(index);
      } else {
        leaders.set(
          index,
          lineX,
          lineY,
          direction.x,
          direction.y,
          lineLength,
          lineWidth,
          alpha * (0.44 + 0.56 * marker.hover),
          highlight && focus ? focus.color : event.color,
        );
      }

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const button = buttons[item.index];
        const active = item === focus || item.id === focus?.trip?.partner;
        if (active) mesh.material.uniforms.activeRow.value = i;
        button.setAttribute("aria-pressed", String(chosen && active));
        button.style.pointerEvents = marker.goal > 0.15 ? "auto" : "none";
        button.style.zIndex = String(Math.round(100000 / marker.depth));
        viewPoint
          .set(0, ((items.length - 1) / 2 - i) * cardHeight, glassDepth / 2)
          .multiplyScalar(mesh.scale.x)
          .applyQuaternion(mesh.quaternion)
          .add(mesh.position);
        project(viewPoint, camera, viewport, viewPoint);
        button.style.transform = `${translate(viewPoint.x, viewPoint.y)} scale(${drawWidth / 100})`;
      }
    }
  }

  function anchorPoint(event: TimelineEvent) {
    const marker = byEvent[event.index];
    const cardVisible = marker.goal > 0.15 && marker.centre.z > -1 && marker.centre.z < 1;
    if (cardVisible) {
      return {
        x: clamp(marker.x, 0, viewport.x),
        y: clamp(marker.y, 0, viewport.y),
        axisY: marker.screen.y,
        button: buttons[event.index],
        visible: true,
      };
    }
    const rawX = marker.screen.z > 1 ? (marker.screen.x >= viewport.x / 2 ? 0 : viewport.x) : marker.screen.x;
    const rawY = marker.screen.z > 1 ? viewport.y * 0.5 : marker.screen.y;
    return {
      x: clamp(rawX, 0, viewport.x),
      y: clamp(rawY, 0, viewport.y),
      axisY: rawY,
      button: buttons[event.index],
      visible: false,
    };
  }

  function lookAt(x: number, y: number) {
    pointer.set((2 * x) / viewport.x - 1, (2 * y) / viewport.y - 1);
    moving = true;
  }

  function pickCard(x: number, y: number, camera: PerspectiveCamera, touch = false) {
    hit.set((2 * x) / viewport.x - 1, 1 - (2 * y) / viewport.y);
    ray.setFromCamera(hit, camera);
    const meshes = markers.filter((m) => m.mesh.visible && m.goal > 0.15).map((m) => m.mesh);
    const first = ray.intersectObjects(meshes, false)[0];
    if (first) {
      const marker = markers.find((m) => m.mesh === first.object)!;
      const local = marker.mesh.worldToLocal(first.point);
      const row = Math.floor(marker.items.length / 2 - local.y / cardHeight);
      return marker.items[clamp(row, 0, marker.items.length - 1)];
    }
    if (!touch) return;
    let best = Infinity;
    let nearest: TimelineEvent | undefined;
    for (const marker of markers) {
      if (marker.goal < 0.15 || marker.width > 40) continue;
      const dx = Math.abs(marker.x - x);
      const dy = Math.abs(marker.y - y);
      const d = dx * dx + dy * dy;
      if (dx <= marker.width / 2 + 4 && dy <= marker.height / 2 + 4 && d < best) {
        const row = Math.floor((y - marker.y) / marker.width / cardHeight + marker.items.length / 2);
        nearest = marker.items[clamp(row, 0, marker.items.length - 1)];
        best = d;
      }
    }
    return nearest;
  }

  function pickMarker(x: number, y: number, radius: number) {
    let pick: Marker | undefined;
    let best = radius;
    for (const marker of order) {
      const p = marker.screen;
      if (p.z > 1 || p.z < -1) continue;
      const distance = Math.hypot(p.x - x, p.y - y);
      if (distance < best || (distance === best && marker.event.portalLead)) {
        best = distance;
        pick = marker;
      }
    }
    return pick && { event: pick.event, distance: best };
  }

  function dispose() {
    preview.remove();
    leaders.dispose();
  }

  return {
    layout,
    update,
    lookAt,
    pickCard,
    pickMarker,
    anchorPoint,
    dispose,
    renderLeaders: leaders.render,
    positions: byEvent.map((m) => m.mesh.position),
  };
}
