import type { ChronologieBundle, TimelineEvent } from "./chronology";
import type { createMarkers } from "./markers";

const warmedImages = new Set<string>();
function warmImage(src: string) {
  if (!src || warmedImages.has(src)) return;
  warmedImages.add(src);
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  img.decode?.().catch(() => undefined);
}

function createStory(root: HTMLElement, navigate: (event: TimelineEvent) => void, bundle: ChronologieBundle) {
  const { eventById } = bundle;
  const image = root.querySelector<HTMLImageElement>(".picture-fg") ?? root.querySelector("img")!;
  const backdrop = root.querySelector<HTMLImageElement>(".picture-bg");
  image.decoding = "async";
  if (backdrop) backdrop.decoding = "async";
  const title = root.querySelector("h2")!;
  const date = root.querySelector<HTMLElement>(".event-date")!;
  const description = root.querySelector("p")!;
  const travellers = root.querySelector<HTMLElement>(".travellers")!;
  const adaptedBadge = root.querySelector<HTMLElement>(".adapted-badge");
  let group: NonNullable<TimelineEvent["trip"]>["members"] | undefined;

  return (event: TimelineEvent) => {
    image.toggleAttribute("data-whole", Boolean(event.showWholeImage));
    if (image.dataset.src !== event.image) {
      image.dataset.src = event.image;
      image.src = event.image;
    }
    const focusY = event.imageFocusY ?? 50;
    const zoom = event.imageZoom == null ? 1 : Math.max(0.4, Math.min(2.5, event.imageZoom / 100));
    const offsetX = event.imageOffsetX == null ? 0 : Math.max(-60, Math.min(60, event.imageOffsetX));
    const offsetY = event.imageOffsetY == null ? 0 : Math.max(-60, Math.min(60, event.imageOffsetY));
    const needsBackdrop = Boolean(event.showWholeImage || zoom < 1 || offsetX !== 0 || offsetY !== 0);
    if (backdrop) {
      backdrop.hidden = !needsBackdrop;
      if (needsBackdrop) {
        if (backdrop.dataset.src !== event.image) {
          backdrop.dataset.src = event.image;
          backdrop.src = event.image;
        }
        backdrop.style.objectPosition = `50% ${focusY}%`;
      } else if (backdrop.dataset.src) {
        delete backdrop.dataset.src;
        backdrop.removeAttribute("src");
      }
    }
    image.style.objectPosition = `50% ${focusY}%`;
    image.style.transformOrigin = `50% ${focusY}%`;
    const transforms: string[] = [];
    if (offsetX !== 0 || offsetY !== 0) transforms.push(`translate(${offsetX}%, ${offsetY}%)`);
    if (zoom !== 1) transforms.push(`scale(${zoom})`);
    image.style.transform = transforms.join(" ");
    title.textContent = event.title;
    const [stage, subtitle] = event.date.split(" : ");
    date.textContent = `${event.period.label} · ${subtitle === event.title ? stage : event.date.replace(" : ", " · ")}`;
    date.style.color = event.color;
    description.textContent = event.text;
    if (adaptedBadge) adaptedBadge.hidden = !event.adapted;

    const members = event.trip?.members;
    if (members !== group) {
      group = members;
      travellers.hidden = !members || members.length < 2;
      travellers.classList.toggle("travellers-grid", Boolean(members && members.length >= 5));
      travellers.replaceChildren();
      if (members && members.length > 1) {
        travellers.setAttribute("aria-label", members.map((member) => member.name).join(" · "));
        for (const { id, name } of members) {
          const item = eventById.get(id)!;
          const choice = document.createElement("button");
          choice.type = "button";
          choice.className = "traveller";
          choice.dataset.member = id;
          choice.style.setProperty("--event-color", item.color);
          choice.setAttribute("aria-label", item.title);
          const thumbnail = document.createElement("img");
          thumbnail.alt = "";
          thumbnail.decoding = "async";
          thumbnail.src = item.image;
          thumbnail.style.objectPosition = `50% ${item.imageFocusY ?? 50}%`;
          choice.append(thumbnail, name);
          choice.onclick = (e) => {
            e.stopPropagation();
            if (choice.getAttribute("aria-pressed") !== "true") navigate(item);
          };
          travellers.append(choice);
        }
      }
    }
    for (const choice of travellers.querySelectorAll("button")) {
      choice.setAttribute("aria-pressed", String(choice.dataset.member === event.id));
    }
  };
}

function resetSwap(root: HTMLElement) {
  if (!root.dataset.swapping) return;
  delete root.dataset.swapping;
  root.dataset.swapToken = String(Number(root.dataset.swapToken || "0") + 1);
  root.classList.remove("morph-height");
  root.style.height = "";
  root.style.overflow = "";
  root.querySelectorAll(".tab-out, .tab-in").forEach((el) => el.classList.remove("tab-out", "tab-in"));
}

function animateTabSwap(
  root: HTMLElement,
  reducedMotion: MediaQueryList,
  swap: () => void,
  onMeasure?: (endHeight: number) => void,
) {
  const parts = Array.from(root.querySelectorAll<HTMLElement>(".picture img, .event-date, h2, .story > p"));
  if (reducedMotion.matches || parts.length === 0) {
    resetSwap(root);
    swap();
    onMeasure?.(root.getBoundingClientRect().height);
    return;
  }
  const token = String(Number(root.dataset.swapToken || "0") + 1);
  root.dataset.swapToken = token;
  root.dataset.swapping = "1";
  const startHeight = root.getBoundingClientRect().height;
  root.classList.remove("morph-height");
  root.style.height = `${startHeight}px`;
  root.style.overflow = "hidden";
  parts.forEach((el) => {
    el.classList.remove("tab-in");
    el.classList.add("tab-out");
  });
  window.setTimeout(() => {
    if (root.dataset.swapToken !== token) return;
    swap();
    root.style.height = "";
    const endHeight = root.getBoundingClientRect().height;
    if (Math.abs(endHeight - startHeight) > 1) {
      root.style.height = `${startHeight}px`;
      void root.offsetHeight;
      root.classList.add("morph-height");
      onMeasure?.(endHeight);
      root.style.height = `${endHeight}px`;
    } else {
      root.style.overflow = "";
      onMeasure?.(endHeight);
    }
    parts.forEach((el) => {
      el.classList.remove("tab-out");
      void el.offsetWidth;
      el.classList.add("tab-in");
    });
    window.setTimeout(() => {
      if (root.dataset.swapToken !== token) return;
      delete root.dataset.swapping;
      root.classList.remove("morph-height");
      root.style.height = "";
      root.style.overflow = "";
    }, 340);
  }, 110);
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

function createInlineCardElement(bundle: ChronologieBundle): HTMLElement {
  const { ui } = bundle;
  const article = document.createElement("article");
  article.className = "inline-card";
  article.hidden = true;

  const picture = document.createElement("div");
  picture.className = "picture";

  const bg = document.createElement("img");
  bg.alt = "";
  bg.setAttribute("aria-hidden", "true");
  bg.className = "picture-bg";
  bg.hidden = true;

  const fg = document.createElement("img");
  fg.alt = "";
  fg.className = "picture-fg";

  const actions = document.createElement("div");
  actions.className = "actions";

  const expand = document.createElement("button");
  expand.type = "button";
  expand.className = "expand-event";
  expand.title = ui.fullscreenEnter;
  expand.setAttribute("aria-haspopup", "dialog");
  expand.append(createSvgIcon("M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6"));

  const collapse = document.createElement("button");
  collapse.type = "button";
  collapse.className = "collapse-event";
  collapse.setAttribute("aria-label", ui.collapseAria);
  collapse.title = ui.collapseTitle;
  collapse.append(createSvgIcon("M6 6l12 12M6 18 18 6"));

  const adapted = document.createElement("span");
  adapted.className = "adapted-badge";
  adapted.hidden = true;
  adapted.textContent = `✦ ${ui.adaptedBadge}`;

  actions.append(expand, collapse);
  picture.append(bg, fg, adapted, actions);

  const heading = document.createElement("div");
  heading.className = "heading";
  const eventDate = document.createElement("div");
  eventDate.className = "event-date";
  const title = document.createElement("h2");
  heading.append(eventDate, title);

  const travellers = document.createElement("div");
  travellers.className = "travellers";
  travellers.setAttribute("role", "group");
  travellers.setAttribute("aria-label", ui.travellersAria);
  travellers.hidden = true;

  const story = document.createElement("div");
  story.className = "story";
  story.tabIndex = 0;
  story.append(document.createElement("p"));

  article.append(picture, heading, travellers, story);
  return article;
}

function createDetailCardElement(bundle: ChronologieBundle): HTMLElement {
  const { ui } = bundle;
  const article = document.createElement("article");
  article.className = "detail-card";

  const picture = document.createElement("div");
  picture.className = "picture";

  const bg = document.createElement("img");
  bg.alt = "";
  bg.setAttribute("aria-hidden", "true");
  bg.className = "picture-bg";
  bg.hidden = true;

  const fg = document.createElement("img");
  fg.alt = "";
  fg.className = "detail-cover picture-fg";

  const close = document.createElement("button");
  close.type = "button";
  close.className = "detail-close";
  close.setAttribute("aria-label", ui.close);
  close.append(createSvgIcon("M6 6l12 12M6 18 18 6"));

  const adapted = document.createElement("span");
  adapted.className = "adapted-badge";
  adapted.hidden = true;
  adapted.textContent = `✦ ${ui.adaptedBadge}`;

  picture.append(bg, fg, adapted, close);

  const story = document.createElement("div");
  story.className = "story";
  const eventDate = document.createElement("div");
  eventDate.className = "event-date";
  const title = document.createElement("h2");
  const travellers = document.createElement("div");
  travellers.className = "travellers";
  travellers.setAttribute("role", "group");
  travellers.setAttribute("aria-label", ui.travellersAria);
  travellers.hidden = true;
  const description = document.createElement("p");
  description.className = "detail-description";
  story.append(eventDate, title, travellers, description);

  const footer = document.createElement("footer");
  const progress = document.createElement("div");
  progress.className = "detail-progress";
  progress.setAttribute("aria-hidden", "true");
  footer.append(progress);

  article.append(picture, story, footer);
  return article;
}

function createPanel(
  scope: HTMLElement,
  id: string,
  navigate: (event: TimelineEvent) => void,
  dismiss: (event: TimelineEvent) => void,
  openDetail: (event: TimelineEvent) => void,
  bundle: ChronologieBundle,
) {
  const layer = scope.querySelector<HTMLElement>(".inline-cards-layer")!;
  const card = createInlineCardElement(bundle);
  const story = card.querySelector<HTMLElement>(".story")!;
  const expand = card.querySelector<HTMLButtonElement>(".expand-event")!;
  const close = card.querySelector<HTMLButtonElement>(".collapse-event")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const fill = createStory(card, navigate, bundle);
  card.id = id;
  card.querySelector("h2")!.id = `${id}-title`;
  card.setAttribute("aria-labelledby", `${id}-title`);
  story.setAttribute("aria-labelledby", `${id}-title`);
  layer.append(card);
  let active: TimelineEvent | undefined;
  let trigger: HTMLButtonElement | undefined;
  let pin: { x: number; y: number; anchorX: number; anchorY: number; paired: boolean; stacked: boolean } | undefined;

  close.onclick = () => {
    if (active) dismiss(active);
  };
  expand.onclick = () => {
    if (active) openDetail(active);
  };

  function showScrollHint() {
    story.toggleAttribute("data-more", story.scrollHeight - story.scrollTop - story.clientHeight > 2);
  }
  story.addEventListener("scroll", showScrollHint, { passive: true });
  const observer = new ResizeObserver(showScrollHint);
  observer.observe(story);
  observer.observe(story.querySelector("p")!);

  function hide() {
    if (!active) return;
    resetSwap(card);
    trigger?.setAttribute("aria-expanded", "false");
    if (card.contains(document.activeElement)) trigger?.focus({ preventScroll: true });
    trigger = undefined;
    pin = undefined;
    card.hidden = true;
    active = undefined;
  }

  function show(event: TimelineEvent, button: HTMLButtonElement, onMeasure?: (endHeight: number) => void) {
    if (event === active) return false;
    const sameGroup = Boolean(active && event.trip && active.trip?.members === event.trip.members && !card.hidden);
    const focusStory = button.matches(":focus-visible")
      || (card.contains(document.activeElement) && !document.activeElement?.closest(".traveller"));
    trigger?.setAttribute("aria-expanded", "false");
    trigger = button;
    trigger.setAttribute("aria-expanded", "true");
    trigger.setAttribute("aria-controls", id);
    active = event;
    const apply = () => {
      fill(event);
      card.style.setProperty("--event-color", event.color);
      expand.setAttribute("aria-label", `${bundle.ui.expandPrefix} : ${event.title}`);
      card.hidden = false;
      story.scrollTop = 0;
      if (focusStory) story.focus({ preventScroll: true });
    };
    if (sameGroup) {
      for (const choice of card.querySelectorAll<HTMLButtonElement>(".traveller")) {
        choice.setAttribute("aria-pressed", String(choice.dataset.member === event.id));
      }
      animateTabSwap(card, reducedMotion, apply, onMeasure);
    } else {
      pin = undefined;
      resetSwap(card);
      apply();
    }
    return sameGroup;
  }

  function dispose() {
    observer.disconnect();
    card.remove();
  }

  return {
    card,
    hide,
    show,
    dispose,
    get active() {
      return active;
    },
    get pin() {
      return pin;
    },
    set pin(value) {
      pin = value;
    },
  };
}

export function createInlineCard(
  scope: HTMLElement,
  markers: ReturnType<typeof createMarkers>,
  navigate: (event: TimelineEvent) => void,
  dismiss: (event: TimelineEvent) => void,
  openDetail: (event: TimelineEvent) => void,
  bundle: ChronologieBundle,
) {
  const panels = ["inline-card", "inline-card-pair"].map((id) => createPanel(scope, id, navigate, dismiss, openDetail, bundle));
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max));

  function update(selection: TimelineEvent[], width: number, height: number, toolbarTop: number) {
    const matches = (active: TimelineEvent | undefined, event: TimelineEvent) =>
      active === event || Boolean(event.trip && active?.trip?.members === event.trip.members);
    for (const panel of panels) {
      if (panel.active && !selection.some((event) => matches(panel.active, event))) panel.hide();
    }
    if (!selection.length) return;

    const margin = width < 600 ? 10 : 16;
    const gap = 12;
    const bottom = toolbarTop - gap;
    const available = bottom - margin;
    const paired = selection.length === 2;
    const stacked = paired && width < 560 && available > width * 0.85;
    const horizontal = width >= 760 && height <= width;
    const topHalf = Math.max(380, height * 0.54 - margin);
    const maxHeight = Math.floor(stacked ? (available - gap) / 2 : horizontal ? Math.min(available, topHalf) : available);
    const maxWidth = width - 2 * margin;
    const cardWidth = Math.min(324, Math.floor(paired && !stacked ? (maxWidth - gap) / 2 : maxWidth));

    const items = selection.map((event) => {
      const anchor = markers.anchorPoint(event);
      const panel = panels.find((p) => matches(p.active, event)) ?? panels.find((p) => !p.active)!;
      const onMeasure = (endHeight: number) => {
        if (!panel.pin) return;
        const clampedY = clamp(panel.pin.y, margin, bottom - endHeight);
        if (Math.abs(clampedY - panel.pin.y) > 0.5) {
          panel.pin.y = clampedY;
          panel.card.style.translate = `${Math.round(panel.pin.x)}px ${Math.round(clampedY)}px`;
        }
      };
      const sameGroup = panel.show(event, anchor.button, onMeasure);
      const card = panel.card;
      card.style.width = `${cardWidth}px`;
      card.style.setProperty("--available", `${maxHeight}px`);
      card.classList.toggle("compact", maxHeight < (horizontal ? 336 : 350) || cardWidth < 270);
      return { panel, card, anchor, sameGroup, x: 0, y: 0, height: 0 };
    });
    for (const item of items) {
      item.height = item.card.offsetHeight;
      const pin = item.panel.pin;
      const canReusePin = pin && pin.paired === paired && pin.stacked === stacked;
      if (canReusePin && (item.sameGroup || Math.hypot(item.anchor.x - pin.anchorX, item.anchor.y - pin.anchorY) < 0.5)) {
        item.x = clamp(pin.x, margin, width - margin - cardWidth);
        item.y = clamp(pin.y, margin, bottom - item.height);
      } else if (canReusePin) {
        item.x = clamp(pin.x + (item.anchor.x - pin.anchorX), margin, width - margin - cardWidth);
        item.y = clamp(pin.y + (item.anchor.y - pin.anchorY), margin, bottom - item.height);
      } else {
        item.x = clamp(item.anchor.x - cardWidth / 2, margin, width - margin - cardWidth);
        const preferred = item.anchor.y - item.height * 0.8;
        const aboveLine = item.anchor.axisY - gap - item.height;
        item.y = clamp(
          horizontal && item.anchor.y <= item.anchor.axisY ? Math.min(preferred, aboveLine) : preferred,
          margin,
          bottom - item.height,
        );
      }
    }

    if (paired) {
      if (stacked) {
        const [upper, lower] = items.sort((a, b) => a.anchor.y - b.anchor.y);
        upper.y = clamp(upper.y, margin, bottom - lower.height - gap - upper.height);
        lower.y = Math.max(lower.y, upper.y + upper.height + gap);
      } else {
        const [left, right] = items.sort((a, b) => a.anchor.x - b.anchor.x);
        const separation = cardWidth + gap;
        if (right.x - left.x < separation) {
          left.x = clamp((left.x + right.x - separation) / 2, margin, width - margin - cardWidth - separation);
          right.x = left.x + separation;
        }
      }
    }

    for (const { panel, card, anchor, x, y, height: cardH } of items) {
      panel.pin = { x, y, anchorX: anchor.x, anchorY: anchor.y, paired, stacked };
      card.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
      card.style.transformOrigin = `${clamp(anchor.x - x, 0, cardWidth)}px ${clamp(anchor.y - y, 0, cardH)}px`;
    }
  }

  function dispose() {
    panels.forEach((p) => p.dispose());
  }

  return { update, dispose };
}

export function createDetail(scope: HTMLElement, bundle: ChronologieBundle) {
  const { events, ui } = bundle;
  const dialog = scope.querySelector<HTMLDialogElement>("dialog.chrono-dialog")!;
  const stage = dialog.querySelector<HTMLElement>(".detail-stage")!;
  const previous = dialog.querySelector<HTMLButtonElement>(".dialog-prev")!;
  const next = dialog.querySelector<HTMLButtonElement>(".dialog-next")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  type SlotCard = {
    el: HTMLElement;
    fill: (event: TimelineEvent) => void;
    progress: HTMLElement;
    slot: number;
    eventIndex: number;
  };

  let index = 0;
  const pool: SlotCard[] = [-2, -1, 0, 1, 2].map((slot) => {
    const el = createDetailCardElement(bundle);
    const progress = el.querySelector<HTMLElement>(".detail-progress")!;
    const closeBtn = el.querySelector<HTMLButtonElement>(".detail-close")!;
    const fill = createStory(el, (event) => swapTab(event), bundle);
    const entry: SlotCard = { el, fill, progress, slot, eventIndex: -1 };
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      dialog.close();
    };
    el.addEventListener("click", (e) => {
      if ((e.target as HTMLElement | null)?.closest(".traveller, .detail-close")) return;
      if (entry.slot === -1) {
        e.stopPropagation();
        step(-1);
      } else if (entry.slot === 1) {
        e.stopPropagation();
        step(1);
      }
    });
    stage.append(el);
    return entry;
  });

  function populate(entry: SlotCard, eventIndex: number) {
    entry.eventIndex = eventIndex;
    const event = events[eventIndex];
    if (!event) {
      entry.el.hidden = true;
      entry.el.setAttribute("aria-hidden", "true");
      return;
    }
    entry.el.hidden = false;
    entry.el.toggleAttribute("aria-hidden", entry.slot !== 0);
    entry.fill(event);
    entry.el.style.setProperty("--event-color", event.color);
    entry.el.style.borderColor = event.hasAccent ? `${event.color}aa` : "";
    entry.progress.style.setProperty("--portion", `${((eventIndex + 1) / events.length) * 100}%`);
    if (entry.el.scrollTop !== 0) entry.el.scrollTop = 0;
  }

  function warmAround(centerIndex: number) {
    for (const offset of [-3, -2, -1, 1, 2, 3]) {
      const ev = events[centerIndex + offset];
      if (ev) warmImage(ev.image);
    }
  }

  function syncSlotAttr(entry: SlotCard, instant = false) {
    if (instant) {
      entry.el.classList.add("no-transition");
      entry.el.dataset.slot = String(entry.slot);
      void entry.el.offsetWidth;
      entry.el.classList.remove("no-transition");
    } else {
      if (entry.el.classList.contains("no-transition")) {
        void entry.el.offsetWidth;
        entry.el.classList.remove("no-transition");
      }
      entry.el.dataset.slot = String(entry.slot);
    }
    entry.el.toggleAttribute("aria-hidden", entry.slot !== 0 || Boolean(entry.el.hidden));
    entry.el.tabIndex = -1;
  }

  function updateControls() {
    previous.disabled = index === 0;
    next.disabled = index === events.length - 1;
    dialog.setAttribute("aria-label", events[index]?.title ?? ui.dialogAria);
  }

  function layoutAll(targetIndex: number) {
    cancelPendingRecycle();
    index = targetIndex;
    const orderedSlots = [-2, -1, 0, 1, 2];
    pool.forEach((entry, i) => {
      entry.slot = orderedSlots[i];
      resetSwap(entry.el);
      populate(entry, index + entry.slot);
      syncSlotAttr(entry, true);
    });
    warmAround(index);
    updateControls();
  }

  let recycleTimer: number | null = null;
  function cancelPendingRecycle() {
    if (recycleTimer !== null) {
      window.clearTimeout(recycleTimer);
      recycleTimer = null;
    }
  }

  function step(delta: -1 | 1) {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= events.length) return;
    cancelPendingRecycle();
    index = nextIndex;
    let recycled: { entry: SlotCard; targetIndex: number; targetSlot: number } | undefined;
    for (const entry of pool) {
      resetSwap(entry.el);
      const nextSlot = entry.slot - delta;
      if (nextSlot < -2) {
        entry.slot = 2;
        entry.el.classList.add("no-transition");
        entry.el.dataset.slot = "2";
        entry.el.setAttribute("aria-hidden", "true");
        recycled = { entry, targetIndex: index + 2, targetSlot: 2 };
      } else if (nextSlot > 2) {
        entry.slot = -2;
        entry.el.classList.add("no-transition");
        entry.el.dataset.slot = "-2";
        entry.el.setAttribute("aria-hidden", "true");
        recycled = { entry, targetIndex: index - 2, targetSlot: -2 };
      } else {
        entry.slot = nextSlot;
        if (entry.eventIndex !== index + entry.slot) populate(entry, index + entry.slot);
        syncSlotAttr(entry, false);
      }
    }
    if (recycled) {
      const { entry, targetIndex, targetSlot } = recycled;
      recycleTimer = window.setTimeout(() => {
        recycleTimer = null;
        if (entry.slot === targetSlot && index === nextIndex) {
          populate(entry, targetIndex);
          entry.el.classList.remove("no-transition");
        }
      }, 90);
    }
    warmAround(index);
    updateControls();
  }

  function jumpTo(targetIndex: number) {
    if (targetIndex < 0 || targetIndex >= events.length || targetIndex === index) return;
    const diff = targetIndex - index;
    if (Math.abs(diff) === 1) {
      step(diff as -1 | 1);
      return;
    }
    if (reducedMotion.matches) {
      layoutAll(targetIndex);
      return;
    }
    cancelPendingRecycle();
    const dir: -1 | 1 = diff > 0 ? 1 : -1;
    const bySlot = new Map<number, SlotCard>(pool.map((entry) => [entry.slot, entry]));
    const farOut = bySlot.get(-2 * dir)!;
    const nearOut = bySlot.get(-1 * dir)!;
    const center = bySlot.get(0)!;
    const nearIn = bySlot.get(1 * dir)!;
    const farIn = bySlot.get(2 * dir)!;

    for (const entry of pool) resetSwap(entry.el);
    index = targetIndex;

    if (Math.abs(diff) === 2) {
      const farInWasHidden = farIn.el.hidden;
      if (nearIn.eventIndex !== index - dir) populate(nearIn, index - dir);
      if (farIn.eventIndex !== index) populate(farIn, index);
      if (farInWasHidden) syncSlotAttr(farIn, true);

      farOut.slot = 2 * dir;
      populate(farOut, index + dir);
      syncSlotAttr(farOut, true);

      nearOut.slot = 2 * dir;
      nearOut.el.classList.add("no-transition");
      nearOut.el.dataset.slot = String(2 * dir);
      nearOut.el.setAttribute("aria-hidden", "true");

      center.slot = -2 * dir;
      nearIn.slot = -1 * dir;
      farIn.slot = 0;
      farOut.slot = 1 * dir;
      syncSlotAttr(center, false);
      syncSlotAttr(nearIn, false);
      syncSlotAttr(farIn, false);
      syncSlotAttr(farOut, false);

      recycleTimer = window.setTimeout(() => {
        recycleTimer = null;
        if (nearOut.slot === 2 * dir && index === targetIndex) {
          populate(nearOut, index + 2 * dir);
          nearOut.el.classList.remove("no-transition");
        }
      }, 90);
    } else {
      farIn.slot = 2 * dir;
      populate(farIn, index);
      syncSlotAttr(farIn, true);

      farOut.slot = 2 * dir;
      populate(farOut, index + dir);
      syncSlotAttr(farOut, true);

      nearIn.slot = -2 * dir;
      populate(nearIn, index - dir);
      syncSlotAttr(nearIn, true);

      nearOut.slot = 2 * dir;
      nearOut.el.classList.add("no-transition");
      nearOut.el.dataset.slot = String(2 * dir);
      nearOut.el.setAttribute("aria-hidden", "true");

      center.slot = -2 * dir;
      farIn.slot = 0;
      farOut.slot = 1 * dir;
      nearIn.slot = -1 * dir;
      syncSlotAttr(center, false);
      syncSlotAttr(farIn, false);
      syncSlotAttr(farOut, false);
      syncSlotAttr(nearIn, false);

      recycleTimer = window.setTimeout(() => {
        recycleTimer = null;
        if (index === targetIndex) {
          if (nearOut.slot === 2 * dir) {
            populate(nearOut, index + 2 * dir);
            nearOut.el.classList.remove("no-transition");
          }
          if (center.slot === -2 * dir) {
            populate(center, index - 2 * dir);
          }
        }
      }, 390);
    }

    warmAround(index);
    updateControls();
  }

  function swapTab(event: TimelineEvent) {
    jumpTo(event.index);
  }

  function open(event: TimelineEvent) {
    const wasOpen = dialog.open;
    layoutAll(event.index);
    if (!wasOpen) {
      dialog.showModal();
      stage.classList.remove("opening");
      if (!reducedMotion.matches) {
        void stage.offsetWidth;
        stage.classList.add("opening");
      }
    }
  }

  previous.onclick = () => step(-1);
  next.onclick = () => step(1);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  };
  dialog.addEventListener("keydown", onKeyDown);

  let touchStartX = 0;
  let touchStartY = 0;
  const onTouchStart = (e: TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  };
  const onTouchEnd = (e: TouchEvent) => {
    if (e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      step(dx < 0 ? 1 : -1);
    }
  };
  stage.addEventListener("touchstart", onTouchStart, { passive: true });
  stage.addEventListener("touchend", onTouchEnd, { passive: true });

  const onDialogClick = (event: MouseEvent) => {
    const target = event.target as HTMLElement | null;
    if (!target?.closest(".detail-card, .dialog-arrow")) dialog.close();
  };
  dialog.addEventListener("click", onDialogClick);

  function dispose() {
    cancelPendingRecycle();
    dialog.removeEventListener("keydown", onKeyDown);
    dialog.removeEventListener("click", onDialogClick);
    stage.removeEventListener("touchstart", onTouchStart);
    stage.removeEventListener("touchend", onTouchEnd);
    pool.forEach((entry) => entry.el.remove());
  }

  return { dialog, open, dispose };
}
