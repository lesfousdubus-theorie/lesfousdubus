import type { Locale } from "@/lib/i18n-shared";
import sourceData from "./chronologie.json";
import {
  EVENTS_EN,
  PERIOD_LABELS_EN,
  PORTAL_LABELS_EN,
  RETURNS_EN,
  STAGE_DATES_EN,
  getChronologieUi,
} from "./chronologie-en";

export interface RawChronologieEvent {
  id: string;
  title: string;
  image: string;
  text: string;
  period: string;
  year?: number;
  date?: string;
  imageFocusY?: number;
  imageZoom?: number;
  imageOffsetX?: number;
  imageOffsetY?: number;
  showWholeImage?: boolean;
  imuError?: boolean;
  adapted?: boolean;
  color?: string;
}

export interface PeriodSpec {
  id: string;
  label: string;
  color: string;
}

export type Traveller = { from: string; to: string; name: string };
export type Member = { id: string; name: string };
export type ReturnLink = Traveller & {
  color: string;
  label?: string;
  companions?: Traveller[];
  consequences?: Member[];
  shareDepartureWith?: string;
};

interface RawSource {
  returns: ReturnLink[];
  periods: PeriodSpec[];
  events: RawChronologieEvent[];
}

const source = sourceData as RawSource;
const present = source.events.filter((event) => event.period === "present");
const birth = present[0];

export const leftEnd = -45.0;
export const rightEnd = 99.8;

export function yearToX(year: number): number {
  if (year < -5000) {
    return -43.0 - 2.0 * ((Math.abs(year) - 5000) / 3000) ** 0.55;
  }
  const stages: [number, number][] = [
    [-5000, -43.0], [-4000, -39.3], [-3000, -35.6], [-1100, -32.0],
    [-1000, -27.2], [-900, -22.5], [-800, -17.8], [-750, -7.4], [-700, -4.5],
    [-550, -3.0], [-400, -1.6], [-200, 2.1], [-100, 6.0],
    [-80, 7.8], [-38, 14.2],
    [-25, 16.4], [-24, 18.2], [-19, 20.4],
    [-17, 21.8], [-15, 23.2], [-11, 24.9],
    [-2, 28.1], [-1.92, 29.5], [-0.05, 33.65], [0, 37.75],
  ];
  for (let i = 1; i < stages.length; i++) {
    const [a, x] = stages[i - 1];
    const [b, end] = stages[i];
    if (year <= b) return x + (end - x) * ((year - a) / (b - a));
  }
  return 37.75;
}

export interface PortalStage {
  date: string;
  label: string;
  x: number;
  color: string;
  lead: string;
}

const rawPortalStages: readonly PortalStage[] = [
  { date: "Porte temporelle · 1er temps", label: "1 · Départ de Lili", x: 62.9, color: "#ff848d", lead: "depart_lili" },
  { date: "Porte temporelle · 2e temps", label: "2 · Envoi 1", x: 72.1, color: "#9beaff", lead: "depart_lettres" },
  { date: "Porte temporelle · 3e temps", label: "3 · Envoi 2", x: 90.6, color: "#ffdf7a", lead: "depart_loki" },
];

export const futureStages: Record<string, number> = {
  "Grande guerre": 41.15,
  "Chute de Teach": 44.25,
  "Laugh Tale : Découverte du One Piece": 47.35,
  "Réveil de la Galley-La": 50.55,
  "Après Laugh Tale": 53.5,
  "Naissance de Lili": 56.45,
  "Sacrifice de Law": 59.4,
  ...Object.fromEntries(rawPortalStages.slice(0, 2).map((stage) => [stage.date, stage.x])),
  "Après le portail": 81.2,
  "Banquet final": 85,
  "Porte temporelle · 3e temps": rawPortalStages[2].x,
  "Vie de pirate": 96.6,
};

export const undatedStages: Record<string, number> = {
  "Après -800 ans": -13.2,
  "Peu après -800 ans": -10.3,
  "Water 7": (yearToX(-11) + yearToX(-2)) / 2,
};

export type Trip = {
  route: ReturnLink;
  departure: boolean;
  partner?: string;
  members: Member[];
};

export type TimelineEvent = Omit<RawChronologieEvent, "period"> & {
  index: number;
  rawDate: string;
  date: string;
  x: number;
  portal?: PortalStage;
  portalLead: boolean;
  major: boolean;
  boundary: boolean;
  period: PeriodSpec;
  color: string;
  hasAccent: boolean;
  isLinked: boolean;
  adapted: boolean;
  trip?: Trip;
};

export interface ChronologieBundle {
  locale: Locale;
  ui: ReturnType<typeof getChronologieUi>;
  imuErrorLabel: string;
  returns: ReturnLink[];
  portalStages: PortalStage[];
  periods: (PeriodSpec & { start: number; end: number })[];
  events: TimelineEvent[];
  eventById: Map<string, TimelineEvent>;
  partnerOf: (event: TimelineEvent) => TimelineEvent | undefined;
}

function localizeDate(rawDate: string, locale: Locale): string {
  if (locale !== "en") return rawDate;
  if (STAGE_DATES_EN[rawDate]) return STAGE_DATES_EN[rawDate];
  return rawDate.replace(/ ans\b/g, " yrs");
}

function buildChronologie(locale: Locale): ChronologieBundle {
  const ui = getChronologieUi(locale);
  const localizedPortalStages: PortalStage[] = rawPortalStages.map((stage) => ({
    ...stage,
    label: locale === "en" ? (PORTAL_LABELS_EN[stage.date] ?? stage.label) : stage.label,
  }));

  const localizedReturns: ReturnLink[] = source.returns.map((route) => {
    if (locale !== "en") return route;
    const tr = RETURNS_EN[route.from];
    if (!tr) return route;
    return {
      ...route,
      name: tr.name,
      label: tr.label ?? route.label,
      companions: route.companions?.map((c) => ({
        ...c,
        name: tr.companions?.[c.from] ?? c.name,
      })),
      consequences: route.consequences?.map((c) => ({
        ...c,
        name: tr.consequences?.[c.id] ?? c.name,
      })),
    };
  });

  const localizedPeriods: PeriodSpec[] = source.periods.map((period) => ({
    ...period,
    label: locale === "en" ? (PERIOD_LABELS_EN[period.id] ?? period.label) : period.label,
  }));

  const trips = new Map<string, Trip>();
  for (const route of localizedReturns) {
    const travellers = [route, ...(route.companions ?? [])];
    for (const side of ["from", "to"] as const) {
      const departure = side === "from";
      const members = travellers.map((t) => ({ id: t[side], name: t.name }));
      for (const traveller of travellers) {
        trips.set(traveller[side], {
          route,
          departure,
          partner: departure ? traveller.to : traveller.from,
          members,
        });
      }
      if (!departure) {
        for (const consequence of route.consequences ?? []) {
          members.push(consequence);
          trips.set(consequence.id, { route, departure, members });
        }
      }
    }
  }

  for (const route of localizedReturns) {
    if (!route.shareDepartureWith) continue;
    const leader = trips.get(route.shareDepartureWith);
    const branch = trips.get(route.from)!;
    if (!leader?.departure || leader === branch || leader.route.shareDepartureWith) {
      throw new Error(`Départ commun invalide pour ${route.from}`);
    }
    for (const member of branch.members) {
      leader.members.push(member);
      trips.get(member.id)!.members = leader.members;
    }
  }

  const builtEvents: TimelineEvent[] = source.events.map((event, index) => {
    const trip = trips.get(event.id);
    const period = localizedPeriods.find((item) => item.id === event.period)!;
    const rawDate = event.date ?? `${event.year} ans`;
    const tr = locale === "en" ? EVENTS_EN[event.id] : undefined;
    const date = tr?.date ?? localizeDate(rawDate, locale);
    const boundary = event === birth;
    const x = event.period === "future"
      ? futureStages[rawDate]
      : event.year == null
        ? undatedStages[rawDate]
        : yearToX(event.year);
    if (!Number.isFinite(x)) throw new Error(`Repère manquant pour ${event.id} (${rawDate})`);
    const portal = localizedPortalStages.find((stage) => stage.date === rawDate);
    const hasAccent = Boolean(trip || event.color);
    const color = event.color ?? trip?.route.color ?? (event.imuError ? "#ff3040" : period.color);
    return {
      ...event,
      title: tr?.title ?? event.title,
      text: tr?.text ?? event.text,
      imuError: Boolean(event.imuError),
      adapted: Boolean(event.adapted),
      image: `/chronologie/images/${event.image}`,
      index,
      rawDate,
      date,
      x,
      portal,
      portalLead: portal?.lead === event.id,
      major: Boolean(trip) || boundary,
      boundary,
      period,
      color,
      hasAccent,
      isLinked: Boolean(trip),
      trip,
    };
  });

  const byId = new Map(builtEvents.map((e) => [e.id, e]));
  const partnerOf = (event: TimelineEvent) => (event.trip?.partner ? byId.get(event.trip.partner) : undefined);

  for (const [id, trip] of trips) {
    const event = byId.get(id);
    const leader = byId.get(trip.members[0].id);
    if (!event || !leader || event.x !== leader.x) throw new Error(`Trajet incohérent pour ${id}`);
  }

  const presentStart = builtEvents.find((event) => event.id === birth.id)!.x;
  const presentEnd = yearToX(0);
  const divisions = [leftEnd, presentStart, presentEnd, rightEnd];
  const periodsWithBounds = localizedPeriods.map((period, index) => ({
    ...period,
    start: divisions[index],
    end: divisions[index + 1],
  }));

  return {
    locale,
    ui,
    imuErrorLabel: ui.imuErrorLabel,
    returns: localizedReturns,
    portalStages: localizedPortalStages,
    periods: periodsWithBounds,
    events: builtEvents,
    eventById: byId,
    partnerOf,
  };
}

const bundleCache = new Map<Locale, ChronologieBundle>();
export function getChronologie(locale: Locale = "fr"): ChronologieBundle {
  let bundle = bundleCache.get(locale);
  if (!bundle) {
    bundle = buildChronologie(locale);
    bundleCache.set(locale, bundle);
  }
  return bundle;
}

const defaultBundle = getChronologie("fr");
export const imuErrorLabel = defaultBundle.imuErrorLabel;
export const portalStages = defaultBundle.portalStages;
export const returns = defaultBundle.returns;
export const events = defaultBundle.events;
export const eventById = defaultBundle.eventById;
export const partnerOf = defaultBundle.partnerOf;
export const periods = defaultBundle.periods;
