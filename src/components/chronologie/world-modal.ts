import { harleyWorlds, type HarleyWorldInfo } from "./harley";

function createSvgIcon(pathData: string) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", pathData);
  svg.append(path);
  return svg;
}

const warmedWorldImages = new Set<string>();
function warmWorldImage(src: string) {
  if (!src || warmedWorldImages.has(src)) return;
  warmedWorldImages.add(src);
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  img.decode?.().catch(() => undefined);
}

const MIN_SCALE = 1;
const MAX_SCALE = 4.5;
const CLICK_ZOOM_SCALE = 2.2;

export function createWorldModal(scope: HTMLElement) {
  const dialog = document.createElement("dialog");
  dialog.className = "world-dialog";
  dialog.setAttribute("aria-label", "Explication des mondes du Harley");

  const shell = document.createElement("div");
  shell.className = "world-modal-shell";

  const bar = document.createElement("div");
  bar.className = "world-modal-bar";

  const tabs = document.createElement("div");
  tabs.className = "world-tabs";
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Les trois mondes du Harley");

  const tabButtons = harleyWorlds.map((world, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "world-tab";
    btn.setAttribute("role", "tab");
    btn.dataset.world = world.id;
    btn.style.setProperty("--world-color", world.color);
    btn.textContent = world.title;
    btn.onclick = () => showIndex(idx);
    tabs.append(btn);
    return btn;
  });

  const actions = document.createElement("div");
  actions.className = "world-modal-actions";

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "world-action-btn world-close-btn";
  closeBtn.setAttribute("aria-label", "Fermer");
  closeBtn.title = "Fermer";
  closeBtn.append(createSvgIcon("M6 6l12 12M6 18 18 6"));

  actions.append(closeBtn);
  bar.append(tabs, actions);

  const body = document.createElement("div");
  body.className = "world-modal-body";

  const viewport = document.createElement("div");
  viewport.className = "world-viewport";

  const image = document.createElement("img");
  image.className = "world-image";
  image.decoding = "async";
  image.draggable = false;

  viewport.append(image);
  body.append(viewport);
  shell.append(bar, body);
  dialog.append(shell);
  scope.append(dialog);

  let currentIndex = 0;
  let scale = 1;
  let tx = 0;
  let ty = 0;

  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  function clampPan(nextScale: number, nextTx: number, nextTy: number) {
    if (nextScale <= 1.005) return { tx: 0, ty: 0 };
    const baseW = image.offsetWidth || 1;
    const baseH = image.offsetHeight || 1;
    const vpW = viewport.clientWidth || window.innerWidth;
    const vpH = viewport.clientHeight || window.innerHeight;
    const maxX = Math.max(0, (baseW * nextScale - vpW) / 2 + 24);
    const maxY = Math.max(0, (baseH * nextScale - vpH) / 2 + 24);
    return {
      tx: clamp(nextTx, -maxX, maxX),
      ty: clamp(nextTy, -maxY, maxY),
    };
  }

  function applyTransform(animate = false) {
    const zoomed = scale > 1.02;
    image.classList.toggle("smooth-zoom", animate);
    image.style.transform = zoomed ? `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})` : "";
    dialog.classList.toggle("is-zoomed", zoomed);
  }

  function resetZoom(animate = false) {
    scale = 1;
    tx = 0;
    ty = 0;
    applyTransform(animate);
  }

  function zoomAt(nextScale: number, clientX?: number, clientY?: number, animate = false) {
    const clampedScale = clamp(nextScale, MIN_SCALE, MAX_SCALE);
    if (clampedScale <= 1.005) {
      resetZoom(animate);
      return;
    }
    const vpRect = viewport.getBoundingClientRect();
    const cx = vpRect.left + vpRect.width / 2;
    const cy = vpRect.top + vpRect.height / 2;
    const dx = (clientX ?? cx) - cx;
    const dy = (clientY ?? cy) - cy;
    const ratio = clampedScale / scale;
    const nextTx = dx - (dx - tx) * ratio;
    const nextTy = dy - (dy - ty) * ratio;
    const clamped = clampPan(clampedScale, nextTx, nextTy);
    scale = clampedScale;
    tx = clamped.tx;
    ty = clamped.ty;
    applyTransform(animate);
  }

  function showIndex(idx: number) {
    currentIndex = Math.max(0, Math.min(harleyWorlds.length - 1, idx));
    const world = harleyWorlds[currentIndex];
    resetZoom(false);
    dialog.style.setProperty("--world-color", world.color);
    dialog.setAttribute("aria-label", `Explication : ${world.title}`);
    image.alt = `Explication du ${world.title} du Harley`;
    if (image.dataset.src !== world.image) {
      image.dataset.src = world.image;
      image.src = world.image;
    }
    tabButtons.forEach((btn, i) => {
      const active = i === currentIndex;
      btn.setAttribute("aria-selected", String(active));
      btn.classList.toggle("active", active);
    });
    for (const other of harleyWorlds) {
      if (other !== world) warmWorldImage(other.image);
    }
  }

  function step(delta: -1 | 1) {
    const nextIdx = currentIndex + delta;
    if (nextIdx >= 0 && nextIdx < harleyWorlds.length) showIndex(nextIdx);
  }

  function open(world: HarleyWorldInfo) {
    const idx = harleyWorlds.findIndex((item) => item.id === world.id);
    showIndex(idx >= 0 ? idx : 0);
    if (!dialog.open) dialog.showModal();
  }

  closeBtn.onclick = () => dialog.close();

  const onWheel = (e: WheelEvent) => {
    if (!dialog.open || !e.deltaY) return;
    e.preventDefault();
    e.stopPropagation();
    const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 240 : 1;
    const factor = Math.exp(clamp(-e.deltaY * unit * (e.ctrlKey ? 0.008 : 0.0018), -0.45, 0.45));
    zoomAt(scale * factor, e.clientX, e.clientY, false);
  };
  viewport.addEventListener("wheel", onWheel, { passive: false });

  const activePointers = new Map<number, { x: number; y: number }>();
  let dragStart: { x: number; y: number; tx: number; ty: number; moved: boolean; startedOnImage: boolean } | undefined;
  let pinchStart: { dist: number; scale: number; midX: number; midY: number; tx: number; ty: number } | undefined;
  let downOutside = false;
  let gestureHappened = false;

  const onDialogPointerDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    downOutside = !target?.closest(".world-image, .world-modal-bar");
  };
  dialog.addEventListener("pointerdown", onDialogPointerDown, { capture: true });

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const startedOnImage = e.target === image;
    if (!startedOnImage && scale <= 1.02) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      gestureHappened = false;
      dragStart = { x: e.clientX, y: e.clientY, tx, ty, moved: false, startedOnImage };
      if (scale > 1.02) {
        viewport.classList.add("is-dragging");
        viewport.setPointerCapture(e.pointerId);
      }
    } else if (activePointers.size === 2) {
      dragStart = undefined;
      gestureHappened = true;
      viewport.classList.remove("is-dragging");
      for (const pid of activePointers.keys()) {
        if (!viewport.hasPointerCapture(pid)) {
          try {
            viewport.setPointerCapture(pid);
          } catch {
            /* ignore */
          }
        }
      }
      const [a, b] = [...activePointers.values()];
      pinchStart = {
        dist: Math.max(10, Math.hypot(b.x - a.x, b.y - a.y)),
        scale,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
        tx,
        ty,
      };
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2 && pinchStart) {
      const [a, b] = [...activePointers.values()];
      const dist = Math.max(10, Math.hypot(b.x - a.x, b.y - a.y));
      const midX = (a.x + b.x) / 2;
      const midY = (a.y + b.y) / 2;
      const nextScale = clamp(pinchStart.scale * (dist / pinchStart.dist), MIN_SCALE, MAX_SCALE);
      const vpRect = viewport.getBoundingClientRect();
      const cx = vpRect.left + vpRect.width / 2;
      const cy = vpRect.top + vpRect.height / 2;
      const dx0 = pinchStart.midX - cx;
      const dy0 = pinchStart.midY - cy;
      const ratio = nextScale / pinchStart.scale;
      const nextTx = midX - cx - (dx0 - pinchStart.tx) * ratio;
      const nextTy = midY - cy - (dy0 - pinchStart.ty) * ratio;
      const clamped = clampPan(nextScale, nextTx, nextTy);
      scale = nextScale;
      tx = clamped.tx;
      ty = clamped.ty;
      applyTransform(false);
    } else if (activePointers.size === 1 && dragStart) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (Math.hypot(dx, dy) >= 6) {
        dragStart.moved = true;
        gestureHappened = true;
      }
      if (scale > 1.02) {
        const clamped = clampPan(scale, dragStart.tx + dx, dragStart.ty + dy);
        tx = clamped.tx;
        ty = clamped.ty;
        applyTransform(false);
      }
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (!activePointers.has(e.pointerId)) return;
    activePointers.delete(e.pointerId);
    if (viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId);
    if (activePointers.size < 2) pinchStart = undefined;
    if (activePointers.size === 0) {
      viewport.classList.remove("is-dragging");
      if (dragStart && !dragStart.moved && !gestureHappened && e.type === "pointerup" && dragStart.startedOnImage) {
        if (scale > 1.02) resetZoom(true);
        else zoomAt(CLICK_ZOOM_SCALE, e.clientX, e.clientY, true);
      } else if (dragStart && dragStart.moved && scale <= 1.02 && e.pointerType === "touch") {
        const dx = e.clientX - dragStart.x;
        const dy = e.clientY - dragStart.y;
        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          step(dx < 0 ? 1 : -1);
        }
      }
      dragStart = undefined;
    }
  };

  viewport.addEventListener("pointerdown", onPointerDown);
  viewport.addEventListener("pointermove", onPointerMove);
  viewport.addEventListener("pointerup", onPointerUp);
  viewport.addEventListener("pointercancel", onPointerUp);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "ArrowRight") step(1);
    else if (e.key === "+" || e.key === "=") zoomAt(scale * 1.35, undefined, undefined, true);
    else if (e.key === "-") zoomAt(scale / 1.35, undefined, undefined, true);
    else if (e.key === "0") resetZoom(true);
  };
  dialog.addEventListener("keydown", onKeyDown);

  const onDialogClick = (e: MouseEvent) => {
    const shouldClose = downOutside && !gestureHappened;
    downOutside = false;
    gestureHappened = false;
    if (!shouldClose) return;
    const target = e.target as HTMLElement | null;
    if (!target?.closest(".world-image, .world-modal-bar")) {
      dialog.close();
    }
  };
  dialog.addEventListener("click", onDialogClick);

  const onResize = () => {
    if (!dialog.open || scale <= 1.02) return;
    const clamped = clampPan(scale, tx, ty);
    tx = clamped.tx;
    ty = clamped.ty;
    applyTransform(false);
  };
  window.addEventListener("resize", onResize);

  const onClose = () => {
    activePointers.clear();
    dragStart = undefined;
    pinchStart = undefined;
    downOutside = false;
    gestureHappened = false;
    viewport.classList.remove("is-dragging");
    resetZoom(false);
  };
  dialog.addEventListener("close", onClose);

  function dispose() {
    window.removeEventListener("resize", onResize);
    dialog.removeEventListener("pointerdown", onDialogPointerDown, { capture: true });
    dialog.removeEventListener("keydown", onKeyDown);
    dialog.removeEventListener("click", onDialogClick);
    dialog.removeEventListener("close", onClose);
    viewport.removeEventListener("wheel", onWheel);
    viewport.removeEventListener("pointerdown", onPointerDown);
    viewport.removeEventListener("pointermove", onPointerMove);
    viewport.removeEventListener("pointerup", onPointerUp);
    viewport.removeEventListener("pointercancel", onPointerUp);
    dialog.remove();
  }

  return { dialog, open, dispose };
}
