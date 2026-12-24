import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";
import type { Locale } from "@/lib/i18n-shared";
import { getChronologieUi } from "./chronologie-en";
import { getHarleyWorlds, type HarleyWorldInfo } from "./harley";

type PdfJsModule = typeof import("pdfjs-dist/legacy/build/pdf.mjs");

let pdfJsPromise: Promise<PdfJsModule> | null = null;
function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfJsPromise) {
    pdfJsPromise = import("pdfjs-dist/legacy/build/pdf.mjs").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = "/chronologie/pdf.worker.min.mjs";
      return mod;
    });
  }
  return pdfJsPromise;
}

const pdfDocCache = new Map<string, Promise<PDFDocumentProxy>>();
const baseBitmapCache = new Map<
  string,
  { canvas: HTMLCanvasElement; pixelScale: number; fitPdfScale: number; baseW: number; baseH: number }
>();

function loadWorldDocument(src: string): Promise<PDFDocumentProxy> {
  const cached = pdfDocCache.get(src);
  if (cached) return cached;
  const promise = loadPdfJs()
    .then((pdfjs) => pdfjs.getDocument({ url: src }).promise)
    .catch((err) => {
      pdfDocCache.delete(src);
      throw err;
    });
  pdfDocCache.set(src, promise);
  return promise;
}

function createSvgIcon(pathData: string) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", pathData);
  svg.append(path);
  return svg;
}

function createYouTubeBadge() {
  const ns = "http://www.w3.org/2000/svg";
  const badge = document.createElement("span");
  badge.className = "yt-badge";
  badge.setAttribute("aria-hidden", "true");
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 28 20");
  const bg = document.createElementNS(ns, "path");
  bg.setAttribute("class", "yt-bg");
  bg.setAttribute(
    "d",
    "M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z",
  );
  const play = document.createElementNS(ns, "path");
  play.setAttribute("class", "yt-play");
  play.setAttribute("d", "M11.2 14.3 18.5 10l-7.3-4.3v8.6Z");
  svg.append(bg, play);
  badge.append(svg);
  return badge;
}

const MIN_SCALE = 1;
const MAX_SCALE = 7;
const CLICK_ZOOM_SCALE = 2.4;
const TILE_DEBOUNCE_MS = 85;

export function createWorldModal(scope: HTMLElement, locale: Locale = "fr") {
  const ui = getChronologieUi(locale);
  const harleyWorlds = getHarleyWorlds(locale);
  const dialog = document.createElement("dialog");
  dialog.className = "world-dialog";
  dialog.setAttribute("aria-label", ui.worldDialogAria);

  const shell = document.createElement("div");
  shell.className = "world-modal-shell";

  const bar = document.createElement("div");
  bar.className = "world-modal-bar";

  const tabs = document.createElement("div");
  tabs.className = "world-tabs";
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", ui.worldTabsAria);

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
  closeBtn.setAttribute("aria-label", ui.close);
  closeBtn.title = ui.close;
  closeBtn.append(createSvgIcon("M6 6l12 12M6 18 18 6"));

  actions.append(closeBtn);
  bar.append(tabs, actions);

  const videoCard = document.createElement("a");
  videoCard.className = "world-video-card";
  videoCard.target = "_blank";
  videoCard.rel = "noopener noreferrer";
  videoCard.title = ui.videoTitleAttr;
  videoCard.hidden = true;

  const videoThumb = document.createElement("span");
  videoThumb.className = "video-thumb";
  const videoImg = document.createElement("img");
  videoImg.alt = "";
  videoImg.decoding = "async";
  videoThumb.append(videoImg, createYouTubeBadge());

  const videoCompactIcon = createYouTubeBadge();
  videoCompactIcon.className = "world-video-compact-icon";

  const videoTitle = document.createElement("span");
  videoTitle.className = "video-title";
  videoTitle.textContent = ui.worldVideoCaption;

  videoCard.append(videoThumb, videoCompactIcon, videoTitle);

  const body = document.createElement("div");
  body.className = "world-modal-body";

  const viewport = document.createElement("div");
  viewport.className = "world-viewport";

  const stage = document.createElement("div");
  stage.className = "world-stage";
  stage.setAttribute("role", "img");

  const baseCanvas = document.createElement("canvas");
  baseCanvas.className = "world-base-canvas";

  const loader = document.createElement("div");
  loader.className = "world-loader";
  loader.setAttribute("aria-hidden", "true");

  stage.append(baseCanvas, loader);
  viewport.append(stage);
  body.append(viewport);
  shell.append(bar, videoCard, body);
  dialog.append(shell);
  scope.append(dialog);

  let currentIndex = 0;
  let currentPage: PDFPageProxy | null = null;
  let baseW = 0;
  let baseH = 0;
  let fitPdfScale = 1;
  let basePixelScale = 1;

  let scale = 1;
  let tx = 0;
  let ty = 0;

  let activeTileCanvas: HTMLCanvasElement | null = null;
  let tileRenderTask: RenderTask | null = null;
  let baseRenderTask: RenderTask | null = null;
  let tileTimer: number | null = null;
  let resizeTimer: number | null = null;
  let renderGeneration = 0;

  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

  function cancelTileRender() {
    if (tileTimer !== null) {
      window.clearTimeout(tileTimer);
      tileTimer = null;
    }
    if (tileRenderTask) {
      try {
        tileRenderTask.cancel();
      } catch {
        /* ignore */
      }
      tileRenderTask = null;
    }
  }

  function clearTile() {
    cancelTileRender();
    if (activeTileCanvas) {
      activeTileCanvas.remove();
      activeTileCanvas = null;
    }
  }

  function computeStageSize(unscaledW: number, unscaledH: number) {
    const vpW = Math.max(200, (viewport.clientWidth || window.innerWidth) - (window.innerWidth <= 720 ? 16 : 28));
    const vpH = Math.max(200, (viewport.clientHeight || window.innerHeight) - 8);
    const nextFitScale = Math.min(vpW / unscaledW, vpH / unscaledH);
    return {
      fit: nextFitScale,
      width: unscaledW * nextFitScale,
      height: unscaledH * nextFitScale,
    };
  }

  function setPlaceholderSize() {
    const { width, height } = computeStageSize(1, 1);
    baseW = width;
    baseH = height;
    stage.style.width = `${width}px`;
    stage.style.height = `${height}px`;
  }

  function clampPan(nextScale: number, nextTx: number, nextTy: number) {
    if (nextScale <= 1.005) return { tx: 0, ty: 0 };
    const w = baseW || stage.offsetWidth || 1;
    const h = baseH || stage.offsetHeight || 1;
    const vpW = viewport.clientWidth || window.innerWidth;
    const vpH = viewport.clientHeight || window.innerHeight;
    const maxX = Math.max(0, (w * nextScale - vpW) / 2 + 24);
    const maxY = Math.max(0, (h * nextScale - vpH) / 2 + 24);
    return {
      tx: clamp(nextTx, -maxX, maxX),
      ty: clamp(nextTy, -maxY, maxY),
    };
  }

  function scheduleHiResTile(delay = TILE_DEBOUNCE_MS) {
    if (!dialog.open || !currentPage || !baseW || !baseH) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (scale * dpr <= basePixelScale * 1.12) {
      clearTile();
      return;
    }
    if (tileTimer !== null) window.clearTimeout(tileTimer);
    tileTimer = window.setTimeout(() => {
      tileTimer = null;
      void renderHiResTile();
    }, delay);
  }

  async function renderHiResTile() {
    if (!dialog.open || !currentPage || scale <= 1.02 || !baseW || !baseH) return;
    const gen = renderGeneration;

    if (tileRenderTask) {
      try {
        tileRenderTask.cancel();
      } catch {
        /* ignore */
      }
      tileRenderTask = null;
    }

    const vpW = viewport.clientWidth || window.innerWidth;
    const vpH = viewport.clientHeight || window.innerHeight;
    const pad = 64;

    const sx0 = clamp((-pad - vpW / 2 - tx) / scale + baseW / 2, 0, baseW);
    const sx1 = clamp((vpW + pad - vpW / 2 - tx) / scale + baseW / 2, 0, baseW);
    const sy0 = clamp((-pad - vpH / 2 - ty) / scale + baseH / 2, 0, baseH);
    const sy1 = clamp((vpH + pad - vpH / 2 - ty) / scale + baseH / 2, 0, baseH);

    const cssW = sx1 - sx0;
    const cssH = sy1 - sy0;
    if (cssW <= 2 || cssH <= 2) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const maxTilePixels = window.innerWidth < 820 ? 4_500_000 : 10_000_000;
    let pixelScale = scale * dpr;
    const rawPixels = cssW * pixelScale * (cssH * pixelScale);
    if (rawPixels > maxTilePixels) {
      pixelScale *= Math.sqrt(maxTilePixels / rawPixels);
    }

    const cropLeftPx = Math.floor(sx0 * pixelScale);
    const cropTopPx = Math.floor(sy0 * pixelScale);
    const cropRightPx = Math.min(Math.ceil(baseW * pixelScale), Math.ceil(sx1 * pixelScale));
    const cropBottomPx = Math.min(Math.ceil(baseH * pixelScale), Math.ceil(sy1 * pixelScale));
    const cropW = Math.max(1, cropRightPx - cropLeftPx);
    const cropH = Math.max(1, cropBottomPx - cropTopPx);

    const offscreen = document.createElement("canvas");
    offscreen.className = "world-hires-tile";
    offscreen.width = cropW;
    offscreen.height = cropH;
    offscreen.style.left = `${cropLeftPx / pixelScale}px`;
    offscreen.style.top = `${cropTopPx / pixelScale}px`;
    offscreen.style.width = `${cropW / pixelScale}px`;
    offscreen.style.height = `${cropH / pixelScale}px`;

    const pdfViewport = currentPage.getViewport({
      scale: fitPdfScale * pixelScale,
      offsetX: -cropLeftPx,
      offsetY: -cropTopPx,
    });

    const task = currentPage.render({
      canvas: offscreen,
      viewport: pdfViewport,
    });
    tileRenderTask = task;

    try {
      await task.promise;
      if (gen !== renderGeneration || tileRenderTask !== task || !dialog.open) return;
      tileRenderTask = null;
      const prev = activeTileCanvas;
      stage.append(offscreen);
      activeTileCanvas = offscreen;
      if (prev) prev.remove();
    } catch (err) {
      if ((err as { name?: string })?.name !== "RenderingCancelledException") {
        console.error(err);
      }
    }
  }

  function applyTransform(animate = false) {
    const zoomed = scale > 1.02;
    stage.classList.toggle("smooth-zoom", animate);
    stage.style.transform = zoomed
      ? `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`
      : "";
    dialog.classList.toggle("is-zoomed", zoomed);

    if (!zoomed) {
      clearTile();
      return;
    }
    scheduleHiResTile(animate ? 240 : TILE_DEBOUNCE_MS);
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

  async function renderWorld(world: HarleyWorldInfo) {
    renderGeneration++;
    const gen = renderGeneration;
    clearTile();
    if (baseRenderTask) {
      try {
        baseRenderTask.cancel();
      } catch {
        /* ignore */
      }
      baseRenderTask = null;
    }

    const cachedBase = baseBitmapCache.get(world.pdf);
    if (cachedBase) {
      const sized = computeStageSize(
        cachedBase.baseW / cachedBase.fitPdfScale,
        cachedBase.baseH / cachedBase.fitPdfScale,
      );
      fitPdfScale = sized.fit;
      baseW = sized.width;
      baseH = sized.height;
      basePixelScale = (cachedBase.canvas.width || 1) / Math.max(1, baseW);
      stage.style.width = `${baseW}px`;
      stage.style.height = `${baseH}px`;
      baseCanvas.width = cachedBase.canvas.width;
      baseCanvas.height = cachedBase.canvas.height;
      baseCanvas.getContext("2d")?.drawImage(cachedBase.canvas, 0, 0);
      stage.classList.remove("is-loading");
      stage.classList.add("is-ready");
      try {
        const doc = await loadWorldDocument(world.pdf);
        if (gen !== renderGeneration) return;
        currentPage = await doc.getPage(1);
      } catch (err) {
        console.error(err);
      }
      return;
    }

    currentPage = null;
    setPlaceholderSize();
    stage.classList.remove("is-ready");
    stage.classList.add("is-loading");

    try {
      const doc = await loadWorldDocument(world.pdf);
      if (gen !== renderGeneration) return;
      const page = await doc.getPage(1);
      if (gen !== renderGeneration) return;
      currentPage = page;

      const unscaled = page.getViewport({ scale: 1 });
      const sized = computeStageSize(unscaled.width, unscaled.height);
      fitPdfScale = sized.fit;
      baseW = sized.width;
      baseH = sized.height;
      stage.style.width = `${baseW}px`;
      stage.style.height = `${baseH}px`;

      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const maxBaseDim = window.innerWidth < 820 ? 1600 : 2200;
      basePixelScale = Math.max(
        Math.min(dpr, maxBaseDim / Math.max(baseW, baseH)),
        Math.min(dpr * 1.35, maxBaseDim / Math.max(baseW, baseH)),
      );

      const renderW = Math.max(1, Math.round(baseW * basePixelScale));
      const renderH = Math.max(1, Math.round(baseH * basePixelScale));

      const cachedCanvas = document.createElement("canvas");
      cachedCanvas.width = renderW;
      cachedCanvas.height = renderH;

      const pdfViewport = page.getViewport({ scale: fitPdfScale * basePixelScale });
      const task = page.render({
        canvas: cachedCanvas,
        viewport: pdfViewport,
      });
      baseRenderTask = task;

      await task.promise;
      if (gen !== renderGeneration) return;
      baseRenderTask = null;

      baseBitmapCache.set(world.pdf, {
        canvas: cachedCanvas,
        pixelScale: basePixelScale,
        fitPdfScale,
        baseW,
        baseH,
      });

      baseCanvas.width = renderW;
      baseCanvas.height = renderH;
      baseCanvas.getContext("2d")?.drawImage(cachedCanvas, 0, 0);
      stage.classList.remove("is-loading");
      stage.classList.add("is-ready");
    } catch (err) {
      if ((err as { name?: string })?.name !== "RenderingCancelledException") {
        console.error(err);
        stage.classList.remove("is-loading");
      }
    }
  }

  function showIndex(idx: number) {
    currentIndex = Math.max(0, Math.min(harleyWorlds.length - 1, idx));
    const world = harleyWorlds[currentIndex];
    resetZoom(false);
    dialog.style.setProperty("--world-color", world.color);
    dialog.setAttribute("aria-label", `${ui.worldExplanationPrefix} : ${world.title}`);
    stage.setAttribute("aria-label", `${ui.worldStagePrefix} ${world.title} ${ui.worldStageSuffix}`);
    tabButtons.forEach((btn, i) => {
      const active = i === currentIndex;
      btn.setAttribute("aria-selected", String(active));
      btn.classList.toggle("active", active);
    });
    if (world.videoUrl && world.videoThumb) {
      videoCard.href = world.videoUrl;
      if (videoImg.dataset.src !== world.videoThumb) {
        videoImg.dataset.src = world.videoThumb;
        videoImg.src = world.videoThumb;
      }
      videoCard.setAttribute("aria-label", `${ui.worldVideoAriaPrefix} ${world.title}`);
      videoCard.hidden = false;
    } else {
      videoCard.hidden = true;
    }
    void renderWorld(world);
  }

  function step(delta: -1 | 1) {
    const nextIdx = currentIndex + delta;
    if (nextIdx >= 0 && nextIdx < harleyWorlds.length) showIndex(nextIdx);
  }

  function open(world: HarleyWorldInfo) {
    const idx = harleyWorlds.findIndex((item) => item.id === world.id);
    if (!dialog.open) dialog.showModal();
    showIndex(idx >= 0 ? idx : 0);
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
  let dragStart: { x: number; y: number; tx: number; ty: number; moved: boolean; startedOnStage: boolean } | undefined;
  let pinchStart: { dist: number; scale: number; midX: number; midY: number; tx: number; ty: number } | undefined;
  let downOutside = false;
  let gestureHappened = false;

  const onDialogPointerDown = (e: PointerEvent) => {
    const target = e.target as HTMLElement | null;
    downOutside = !target?.closest(".world-stage, .world-modal-bar, .world-video-card");
  };
  dialog.addEventListener("pointerdown", onDialogPointerDown, { capture: true });

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const startedOnStage = stage.contains(e.target as Node | null);
    if (!startedOnStage && scale <= 1.02) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      gestureHappened = false;
      dragStart = { x: e.clientX, y: e.clientY, tx, ty, moved: false, startedOnStage };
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
    if (activePointers.size === 1 && pinchStart) {
      pinchStart = undefined;
      const [remaining] = [...activePointers.values()];
      dragStart = { x: remaining.x, y: remaining.y, tx, ty, moved: true, startedOnStage: true };
      return;
    }
    if (activePointers.size < 2) pinchStart = undefined;
    if (activePointers.size === 0) {
      viewport.classList.remove("is-dragging");
      if (dragStart && !dragStart.moved && !gestureHappened && e.type === "pointerup" && dragStart.startedOnStage) {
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
    if (!target?.closest(".world-stage, .world-modal-bar, .world-video-card")) {
      dialog.close();
    }
  };
  dialog.addEventListener("click", onDialogClick);

  const onResize = () => {
    if (!dialog.open || !currentPage) return;
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resizeTimer = null;
      if (!dialog.open || !currentPage) return;
      const unscaled = currentPage.getViewport({ scale: 1 });
      const sized = computeStageSize(unscaled.width, unscaled.height);
      fitPdfScale = sized.fit;
      baseW = sized.width;
      baseH = sized.height;
      basePixelScale = (baseCanvas.width || 1) / Math.max(1, baseW);
      stage.style.width = `${baseW}px`;
      stage.style.height = `${baseH}px`;
      clearTile();
      if (scale > 1.02) {
        const clamped = clampPan(scale, tx, ty);
        tx = clamped.tx;
        ty = clamped.ty;
        applyTransform(false);
      }
    }, 100);
  };
  window.addEventListener("resize", onResize);

  const onClose = () => {
    activePointers.clear();
    dragStart = undefined;
    pinchStart = undefined;
    downOutside = false;
    gestureHappened = false;
    viewport.classList.remove("is-dragging");
    clearTile();
    resetZoom(false);
  };
  dialog.addEventListener("close", onClose);

  function dispose() {
    clearTile();
    if (resizeTimer !== null) {
      window.clearTimeout(resizeTimer);
      resizeTimer = null;
    }
    if (baseRenderTask) {
      try {
        baseRenderTask.cancel();
      } catch {
        /* ignore */
      }
      baseRenderTask = null;
    }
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
