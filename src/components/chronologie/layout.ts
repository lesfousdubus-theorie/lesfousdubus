import type { TimelineEvent } from "./chronology";

export type Box = { x: number; y: number; width: number; height: number };

export function overlaps(a: Box, b: Box, gap = 6) {
  return Math.abs(a.x - b.x) * 2 < a.width + b.width + gap * 2
    && Math.abs(a.y - b.y) * 2 < a.height + b.height + gap * 2;
}

export function cardRails(shells: TimelineEvent[][], portrait: boolean) {
  const width = portrait ? 2.45 : 2.5;
  const step = width * (portrait ? 0.96 : 1.16);
  const pitch = width * (portrait ? 1.16 : 0.96);
  const first = width * (portrait ? 1.97 : 1.38);
  const placements: { x: number; height: number }[] = [];
  const groups = new Map<number, TimelineEvent[][]>();
  for (const shell of shells) {
    const x = shell[0].x;
    if (!groups.has(x)) groups.set(x, []);
    groups.get(x)!.push(shell);
  }

  const count = (group: TimelineEvent[][]) => group.reduce((sum, shell) => sum + shell.length, 0);
  const occupied: Box[] = [];
  const ordered = [...groups.values()].sort((a, b) => count(a) - count(b) || a[0][0].x - b[0][0].x);
  for (const group of ordered) {
    const tallShells = group.filter((s) => s.length >= 3).length;
    const columns = Math.max(
      Math.ceil(count(group) / 6),
      portrait ? Math.max(...group.map((s) => s.length)) : Math.min(3, tallShells),
    );
    group.sort((a, b) => Number(b[0].portalLead) - Number(a[0].portalLead) || b.length - a.length);
    for (const shell of group) {
      const event = shell[0];
      const span = portrait ? shell.length : 1;
      const levels = portrait ? 1 : shell.length;
      const slots = Array.from({ length: columns - span + 1 }, (_, i) => {
        const x = event.x + (i - (columns - span) / 2) * step;
        const slot = { x, y: (levels - 1) / 2, width: (span - 0.045) * step, height: levels };
        while (occupied.some((other) => overlaps(other, slot, 0))) slot.y++;
        return slot;
      });
      const best = slots.sort((a, b) => a.y - b.y || Math.abs(a.x - event.x) - Math.abs(b.x - event.x))[0];
      occupied.push(best);
      placements[event.index] = { x: best.x, height: first + best.y * pitch };
    }
  }
  return { width, placements };
}
