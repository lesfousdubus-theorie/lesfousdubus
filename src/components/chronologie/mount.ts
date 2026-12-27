import { MathUtils, PerspectiveCamera, Vector2, Vector3, WebGLRenderer } from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Locale } from "@/lib/i18n-shared";
import { getChronologie, leftEnd, rightEnd, type TimelineEvent } from "./chronology";
import { createDetail, createInlineCard } from "./detail";
import { glassLayer } from "./glass";
import type { HarleyWorldInfo } from "./harley";
import { createMarkers } from "./markers";
import { createSpace } from "./space";
import { createWorldModal } from "./world-modal";

export interface SavedCameraView {
  pos: [number, number, number];
  target: [number, number, number];
}

export function mountChronologie(
  scope: HTMLElement,
  locale: Locale = "fr",
  options?: {
    savedView?: SavedCameraView | null;
    onSaveView?: (view: SavedCameraView) => void;
  },
): () => void {
  const bundle = getChronologie(locale);
  const { eventById, partnerOf, ui } = bundle;
  const world = scope.querySelector<HTMLElement>(".chrono-world")!;
  const canvas = scope.querySelector<HTMLCanvasElement>(".chrono-canvas")!;
  const resetBtn = scope.querySelector<HTMLButtonElement>(".chrono-reset")!;
  const fullscreenBtn = scope.querySelector<HTMLButtonElement>(".chrono-fullscreen")!;
  const legendBtn = scope.querySelector<HTMLButtonElement>(".chrono-legend");
  const header = scope.querySelector<HTMLElement>(".chrono-header")!;

  const viewport = new Vector2();
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.autoClear = false;
  const camera = new PerspectiveCamera(28, 1, 0.05, 500);
  const baseDistance = 92;
  const maxFovRad = MathUtils.degToRad(56);
  let defaultDistance = baseDistance;
  const space = createSpace(viewport, bundle);
  const glass = glassLayer(bundle.imuErrorLabel);
  const markers = createMarkers(scope, viewport, glass, bundle);
  const detail = createDetail(scope, bundle);
  const worldModal = createWorldModal(scope, locale);
  let restoredSavedView = false;
  let hover: TimelineEvent | undefined;
  let hoveredWorld: HarleyWorldInfo | undefined;
  let selection: TimelineEvent[] = [];
  let highlightAdapted = false;
  let dirty = true;
  let firstFrame = true;
  let zoomTarget = 0;
  let disposed = false;
  let rafId = 0;

  const controls = new OrbitControls(camera, world);
  controls.enableDamping = true;
  controls.dampingFactor = 0.125;
  controls.zoomToCursor = true;
  controls.zoomSpeed = 1.15;
  controls.rotateSpeed = 0.47;
  controls.panSpeed = 0.9;
  controls.minPolarAngle = 0.045;
  controls.maxPolarAngle = Math.PI / 2 - 0.105;
  controls.minDistance = 1.2;
  controls.maxDistance = 200;
  controls.maxTargetRadius = 110;
  controls.listenToKeyEvents(world);

  const focusPoint = new Vector3();
  const pivotPoint = new Vector3();
  const lookDir = new Vector3();
  let resetAnim:
    | {
        start: number;
        duration: number;
        fromPos: Vector3;
        fromTarget: Vector3;
        toPos: Vector3;
        toTarget: Vector3;
      }
    | undefined;

  function setHighlightAdapted(next: boolean) {
    if (highlightAdapted === next) return;
    highlightAdapted = next;
    legendBtn?.setAttribute("aria-pressed", String(highlightAdapted));
    if (highlightAdapted) {
      selection = [];
      hover = undefined;
    }
    dirty = true;
  }

  function select(event?: TimelineEvent, pair = false) {
    if (highlightAdapted) setHighlightAdapted(false);
    const close = selection.length === (pair ? 2 : 1) && event && selection.includes(event);
    const partner = pair && event?.trip && (partnerOf(event) ?? eventById.get(event.trip.route.from));
    selection = event && !close ? (partner ? [event, partner] : [event]) : [];
    hover = undefined;
    dirty = true;
  }

  function navigate(event: TimelineEvent) {
    if (
      selection.length === 2
      && event.trip
      && !selection.includes(event)
      && selection.some((current) => current.trip?.members === event.trip!.members)
    ) {
      select(event, true);
    } else {
      select(event);
    }
  }

  function dismiss(event: TimelineEvent) {
    selection = selection.filter((item) => item !== event);
    dirty = true;
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function startLoop() {
    if (disposed || rafId || detail.dialog.open || worldModal.dialog.open) return;
    last = performance.now();
    rafId = requestAnimationFrame(render);
  }

  function openDetail(event: TimelineEvent) {
    cancelResetAnim();
    hover = undefined;
    hoveredWorld = undefined;
    zoomTarget = 0;
    controls.enabled = false;
    stopLoop();
    scope.classList.add("detail-open");
    detail.open(event);
  }

  function openWorld(info: HarleyWorldInfo) {
    cancelResetAnim();
    selection = [];
    hover = undefined;
    hoveredWorld = undefined;
    zoomTarget = 0;
    controls.enabled = false;
    stopLoop();
    worldModal.open(info);
  }

  const inline = createInlineCard(scope, markers, navigate, dismiss, openDetail, bundle);

  function defaultPose() {
    const elevation = MathUtils.degToRad(32);
    const direction = new Vector3(0, Math.sin(elevation), Math.cos(elevation));
    const middle = (leftEnd + rightEnd) / 2;
    const target = new Vector3(middle, 2.4, 5);
    const position = target.clone().addScaledVector(direction, defaultDistance);
    return { target, position };
  }

  function cancelResetAnim() {
    if (!resetAnim) return;
    resetAnim = undefined;
    controls.enableDamping = !motion.matches;
  }

  function resetCamera() {
    cancelResetAnim();
    const { target, position } = defaultPose();
    controls.maxPolarAngle = Math.PI / 2 - 0.105;
    controls.enableDamping = false;
    controls.update();
    controls.target.copy(target);
    camera.position.copy(position);
    controls.update();
    controls.enableDamping = !motion.matches;
    zoomTarget = 0;
    dirty = true;
  }

  function reset() {
    setHighlightAdapted(false);
    selection = [];
    hover = undefined;
    zoomTarget = 0;
    const { target, position } = defaultPose();
    const distMoved = camera.position.distanceTo(position) + controls.target.distanceTo(target);
    if (motion.matches || distMoved < 0.05) {
      resetCamera();
      return;
    }
    controls.maxPolarAngle = Math.PI / 2 - 0.105;
    controls.enableDamping = false;
    controls.update();
    resetAnim = {
      start: 0,
      duration: MathUtils.clamp(420 + distMoved * 4, 520, 860),
      fromPos: camera.position.clone(),
      fromTarget: controls.target.clone(),
      toPos: position,
      toTarget: target,
    };
    dirty = true;
  }

  let last = performance.now();
  function drawFrame(now: number) {
    if (disposed || detail.dialog.open || worldModal.dialog.open) return;
    const dt = Math.min(Math.max(0, (now - last) / 1000), 0.05);
    last = now;
    const smoothing = motion.matches || firstFrame ? 1 : 1 - Math.exp(-dt * 13);
    if (resetAnim) {
      if (!resetAnim.start) resetAnim.start = now;
      const raw = Math.min(1, (now - resetAnim.start) / resetAnim.duration);
      const t = 1 - Math.pow(1 - raw, 3);
      camera.position.lerpVectors(resetAnim.fromPos, resetAnim.toPos, t);
      controls.target.lerpVectors(resetAnim.fromTarget, resetAnim.toTarget, t);
      dirty = true;
      if (raw >= 1) {
        resetAnim = undefined;
        controls.enableDamping = !motion.matches;
      }
    } else if (zoomTarget) {
      const distance = controls.getDistance();
      const next = MathUtils.lerp(distance, zoomTarget, smoothing);
      const move = 1 - next / Math.max(distance, 1e-4);
      camera.position.lerp(focusPoint, move);
      controls.target.lerp(focusPoint, move);
      dirty = true;
      if (Math.abs(next - zoomTarget) < 0.002) {
        zoomTarget = 0;
        reanchorTarget();
      }
    }
    if (!resetAnim) updatePolarLimit();
    controls.update();
    if (dirty && !resetAnim) space.constrainView(camera, controls.target, markers.positions);
    camera.updateMatrixWorld();
    const layoutChanged = dirty;
    if (layoutChanged) {
      const distance = controls.getDistance();
      space.projectPaths(camera, defaultDistance / distance);
      markers.layout(camera, defaultDistance / distance, highlightAdapted);
      dirty = false;
    }
    const selected = selection[0];
    markers.update(camera, motion.matches || firstFrame ? 1 : 1 - Math.exp(-dt * 7), hover, selected, highlightAdapted);
    if (layoutChanged) {
      inline.update(selection, viewport.x, viewport.y, viewport.y - 12);
    }
    space.update(motion.matches ? -1 : now / 1000, renderer.getPixelRatio(), hover, selected, markers.positions, smoothing, highlightAdapted);
    renderer.clear();
    renderer.render(space.scene, camera);
    markers.renderLeaders(renderer, camera);
    renderer.clearDepth();
    glass.render(renderer, camera);
    firstFrame = false;
  }

  function resize() {
    if (disposed) return;
    const width = world.clientWidth;
    const height = world.clientHeight;
    if (!width || !height) return;
    const isInitial = viewport.x === 0;
    const nextRatio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5200000 / (width * height)));
    const sizeChanged = width !== viewport.x || height !== viewport.y || Math.abs(nextRatio - renderer.getPixelRatio()) > 1e-4;
    viewport.set(width, height);
    if (sizeChanged) {
      renderer.setPixelRatio(nextRatio);
      renderer.setSize(width, height, false);
    }
    camera.aspect = width / height;
    const headerBottom = header.getBoundingClientRect().bottom;
    const bottomInset = Math.max(24, height * 0.04);
    const usableHeight = Math.max(height * 0.45, height - 2 * (Math.max(headerBottom, bottomInset) + 14));
    const span = rightEnd - leftEnd;
    const spanPadding = camera.aspect < 1 ? 18 : 10;
    const viewHeight = Math.max((span + spanPadding) / camera.aspect, (44 * height) / usableHeight);
    const neededDistance = viewHeight / (2 * Math.tan(maxFovRad / 2));
    const nextDefaultDistance = Math.max(baseDistance, neededDistance);
    const reframe = isInitial || Math.abs(nextDefaultDistance - defaultDistance) > 0.5;
    defaultDistance = nextDefaultDistance;
    camera.fov = MathUtils.radToDeg(2 * Math.atan(viewHeight / (2 * defaultDistance)));
    camera.far = Math.max(500, defaultDistance * 4);
    camera.updateProjectionMatrix();
    controls.maxDistance = Math.max(200, defaultDistance * 2.2);
    if (isInitial && options?.savedView && !restoredSavedView) {
      restoredSavedView = true;
      controls.enableDamping = false;
      controls.target.set(...options.savedView.target);
      camera.position.set(...options.savedView.pos);
      updatePolarLimit();
      controls.update();
      controls.enableDamping = !motion.matches;
    } else if (reframe) {
      resetCamera();
    }
    dirty = true;
    drawFrame(performance.now());
  }

  function reanchorTarget() {
    if (!viewport.x || !viewport.y) return;
    lookDir.copy(controls.target).sub(camera.position);
    if (lookDir.lengthSq() < 1e-8) return;
    lookDir.normalize();
    const cx = viewport.x * 0.5;
    const cy = viewport.y * 0.5;
    space.zoomPoint(cx, cy, camera, pivotPoint, !markers.pickCard(cx, cy, camera));
    const depth = pivotPoint.sub(camera.position).dot(lookDir);
    if (!Number.isFinite(depth) || depth <= 0.1) return;
    const clamped = MathUtils.clamp(depth, controls.minDistance, controls.maxDistance);
    controls.target.copy(camera.position).addScaledVector(lookDir, clamped);
  }

  function updatePolarLimit() {
    const minCamY = 0.65;
    const distance = Math.max(controls.getDistance(), controls.minDistance);
    const maxCos = MathUtils.clamp((minCamY - controls.target.y) / distance, -0.35, 0.15);
    controls.maxPolarAngle = Math.acos(maxCos);
  }

  function changeZoom(factor: number, focus?: Vector3) {
    cancelResetAnim();
    if (!zoomTarget) reanchorTarget();
    if (focus) focusPoint.copy(focus);
    else if (selection.length === 1) focusPoint.copy(markers.positions[selection[0].index]);
    else focusPoint.copy(controls.target);
    const distance = controls.getDistance();
    if (zoomTarget && ((factor < 1 && zoomTarget > distance) || (factor > 1 && zoomTarget < distance))) {
      zoomTarget = 0;
    }
    const base = zoomTarget || distance;
    zoomTarget = MathUtils.clamp(base * factor, controls.minDistance, controls.maxDistance);
  }

  let lastWheel = 0;
  let lastWheelX = 0;
  let lastWheelY = 0;
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (detail.dialog.open || worldModal.dialog.open || !event.deltaY) return;
    const moved = Math.hypot(event.clientX - lastWheelX, event.clientY - lastWheelY) > 12;
    if (!zoomTarget || event.timeStamp - lastWheel > 140 || moved) {
      space.zoomPoint(event.clientX, event.clientY, camera, focusPoint, !markers.pickCard(event.clientX, event.clientY, camera));
    }
    lastWheelX = event.clientX;
    lastWheelY = event.clientY;
    lastWheel = event.timeStamp;
    const unit = event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? 0.72 * viewport.y : 1;
    const amount = event.deltaY * unit * (event.ctrlKey ? 0.005 : 0.00092);
    changeZoom(Math.exp(MathUtils.clamp(amount, -0.6, 0.6)), focusPoint);
    hover = undefined;
  };
  world.addEventListener("wheel", onWheel, { capture: true, passive: false });

  resetBtn.onclick = reset;
  if (legendBtn) {
    legendBtn.setAttribute("aria-pressed", "false");
    legendBtn.onclick = () => setHighlightAdapted(!highlightAdapted);
  }
  if (!document.fullscreenEnabled) {
    fullscreenBtn.hidden = true;
  }
  fullscreenBtn.onclick = async () => {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  };
  const onFullscreenChange = () => {
    const full = Boolean(document.fullscreenElement);
    fullscreenBtn.setAttribute("aria-pressed", String(full));
    fullscreenBtn.setAttribute("aria-label", full ? ui.fullscreenExit : ui.fullscreenEnter);
    fullscreenBtn.title = full ? ui.fullscreenExit : ui.fullscreenEnter;
    resize();
  };
  document.addEventListener("fullscreenchange", onFullscreenChange);

  const onDialogClose = () => {
    scope.classList.remove("detail-open");
    controls.enabled = true;
    dirty = true;
    drawFrame(performance.now());
    startLoop();
  };
  detail.dialog.addEventListener("close", onDialogClose);
  worldModal.dialog.addEventListener("close", onDialogClose);

  let press: { x: number; y: number; event?: TimelineEvent; world?: HarleyWorldInfo; pair: boolean } | undefined;
  const pointers = new Set<number>();

  function findTarget(target: EventTarget | null) {
    const id = (target as HTMLElement | null)?.closest<HTMLElement>("[data-event]")?.dataset.event;
    return id ? eventById.get(id) : undefined;
  }

  function pickTimeline(e: PointerEvent) {
    const radius = e.pointerType === "touch" ? 18 : 10;
    const marker = markers.pickMarker(e.clientX, e.clientY, radius + 3);
    const reach = marker ? Math.max(0, marker.distance - 5) : radius;
    const curve = reach > 0 ? space.pickPath(e.clientX, e.clientY, Math.min(radius, reach)) : undefined;
    return { event: curve ?? marker?.event, pair: Boolean(curve) };
  }

  const onPointerMove = (e: PointerEvent) => {
    if (pointers.size && !press) world.setAttribute("data-dragging", "");
    else if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) >= 6) world.setAttribute("data-dragging", "");
    markers.lookAt(e.clientX, e.clientY);
    if (e.pointerType !== "mouse" || pointers.size || detail.dialog.open || worldModal.dialog.open) return;
    const card = markers.pickCard(e.clientX, e.clientY, camera);
    const worldHit = card ? undefined : space.pickWorld(e.clientX, e.clientY, camera, false);
    hoveredWorld = worldHit;
    hover = card ?? (worldHit ? undefined : pickTimeline(e).event);
    if (hover || hoveredWorld) world.setAttribute("data-pointing", "");
    else world.removeAttribute("data-pointing");
  };
  const onPointerLeave = () => {
    markers.lookAt(viewport.x * 0.5, viewport.y * 0.5);
    hover = undefined;
    hoveredWorld = undefined;
    world.removeAttribute("data-pointing");
  };
  const onPointerDown = (e: PointerEvent) => {
    if (pointers.size === 0 && !detail.dialog.open && !worldModal.dialog.open) {
      cancelResetAnim();
      zoomTarget = 0;
      reanchorTarget();
      updatePolarLimit();
    }
    pointers.add(e.pointerId);
    press = undefined;
    if (e.button !== 0 || pointers.size !== 1) return;
    const isTouch = e.pointerType === "touch";
    const card = markers.pickCard(e.clientX, e.clientY, camera, isTouch);
    const worldHit = card ? undefined : space.pickWorld(e.clientX, e.clientY, camera, isTouch);
    const target = card
      ? { event: card, pair: false }
      : worldHit
        ? { world: worldHit, pair: false }
        : pickTimeline(e);
    press = { x: e.clientX, y: e.clientY, ...target };
  };
  const endPointer = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) world.removeAttribute("data-dragging");
    if (press && e.type === "pointerup" && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 6) {
      if (press.world) openWorld(press.world);
      else select(press.event, press.pair);
    }
    press = undefined;
  };
  const onClick = (e: MouseEvent) => {
    const event = findTarget(e.target);
    if (e.detail === 0 && event) select(event);
  };
  const onFocusIn = (e: FocusEvent) => {
    hover = findTarget(e.target);
  };
  const onFocusOut = () => {
    hover = undefined;
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (detail.dialog.open || worldModal.dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "+" || e.key === "=") changeZoom(0.67);
    if (e.key === "-") changeZoom(1 / 0.67);
    if (e.key === "Home") reset();
    if (e.key === "Escape") {
      setHighlightAdapted(false);
      select();
    }
  };

  world.addEventListener("pointermove", onPointerMove);
  world.addEventListener("pointerleave", onPointerLeave);
  world.addEventListener("pointerdown", onPointerDown, { capture: true });
  world.addEventListener("pointerup", endPointer);
  world.addEventListener("pointercancel", endPointer);
  world.addEventListener("click", onClick);
  world.addEventListener("focusin", onFocusIn);
  world.addEventListener("focusout", onFocusOut);
  document.addEventListener("keydown", onKeyDown);

  const onControlsChange = () => {
    dirty = true;
  };
  const onControlsStart = () => {
    cancelResetAnim();
    zoomTarget = 0;
    hover = undefined;
    hoveredWorld = undefined;
  };
  controls.addEventListener("change", onControlsChange);
  controls.addEventListener("start", onControlsStart);

  function render(now: number) {
    rafId = 0;
    if (disposed || detail.dialog.open || worldModal.dialog.open) return;
    drawFrame(now);
    rafId = requestAnimationFrame(render);
  }

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(world);
  document.fonts.ready.then(resize).catch(() => undefined);
  startLoop();

  return () => {
    options?.onSaveView?.({
      pos: [camera.position.x, camera.position.y, camera.position.z],
      target: [controls.target.x, controls.target.y, controls.target.z],
    });
    disposed = true;
    scope.classList.remove("detail-open");
    if (detail.dialog.open) detail.dialog.close();
    if (worldModal.dialog.open) worldModal.dialog.close();
    cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
    world.removeEventListener("wheel", onWheel, { capture: true });
    world.removeEventListener("pointermove", onPointerMove);
    world.removeEventListener("pointerleave", onPointerLeave);
    world.removeEventListener("pointerdown", onPointerDown, { capture: true });
    world.removeEventListener("pointerup", endPointer);
    world.removeEventListener("pointercancel", endPointer);
    world.removeEventListener("click", onClick);
    world.removeEventListener("focusin", onFocusIn);
    world.removeEventListener("focusout", onFocusOut);
    document.removeEventListener("keydown", onKeyDown);
    document.removeEventListener("fullscreenchange", onFullscreenChange);
    detail.dialog.removeEventListener("close", onDialogClose);
    worldModal.dialog.removeEventListener("close", onDialogClose);
    controls.removeEventListener("change", onControlsChange);
    controls.removeEventListener("start", onControlsStart);
    controls.dispose();
    inline.dispose();
    detail.dispose();
    worldModal.dispose();
    markers.dispose();
    glass.dispose();
    renderer.dispose();
  };
}
