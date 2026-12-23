import sourceData from "./chronologie.json";

export interface RawChronologieEvent {
  id: string;
  title: string;
  image: string;
  text: string;
  period: string;
  year?: number;
  date?: string;
  related?: string[];
  imageFocusY?: number;
  imageZoom?: number;
  imageOffsetX?: number;
  imageOffsetY?: number;
  showWholeImage?: boolean;
  imuError?: string;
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

export const leftEnd = -44.5;
export const rightEnd = 99.8;
export const imuErrorLabel = "L’erreur d’Imu";

export function yearToX(year: number): number {
  if (year < -5000) {
    return -42.6 - 2.0 * ((Math.abs(year) - 5000) / 3000) ** 0.55;
  }
  const stages: [number, number][] = [
    [-5000, -42.6], [-4000, -38.1], [-3000, -33.7], [-1100, -29.3],
    [-1000, -26.4], [-850, -23.4], [-800, -17.2], [-700, -7.7],
    [-550, -5.5], [-400, -2.0], [-200, 2.1], [-100, 6.0],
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

export const portalStages = [
  { date: "Porte temporelle · 1er temps", label: "1 · Départ de Lili", x: 62.9, color: "#ff848d", lead: "depart_lili" },
  { date: "Porte temporelle · 2e temps", label: "2 · Envois", x: 72.1, color: "#9beaff", lead: "depart_lettres" },
] as const;

export const futureStages: Record<string, number> = {
  "Grande guerre": 41.15,
  "Chute de Teach": 44.25,
  "Laugh Tale : Découverte du One Piece": 47.35,
  "Après Laugh Tale": 51.15,
  "Naissance de Lili": 55,
  "Sacrifice de Law": 58.85,
  ...Object.fromEntries(portalStages.map((stage) => [stage.date, stage.x])),
  "Après le portail": 81.6,
  "Banquet final": 86,
  "Après le banquet": 91,
  "Vie de pirate": 95.8,
};

export const undatedStages: Record<string, number> = {
  "Peu après -800 ans": -11.0,
  "Water 7": (yearToX(-11) + yearToX(-2)) / 2,
};

export const returns: ReturnLink[] = source.returns;

export type Trip = {
  route: ReturnLink;
  departure: boolean;
  partner?: string;
  members: Member[];
};

const trips = new Map<string, Trip>();
for (const route of returns) {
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

for (const route of returns) {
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

export const events = source.events.map((event, index) => {
  const trip = trips.get(event.id);
  const period = source.periods.find((item) => item.id === event.period)!;
  const date = event.date ?? `${event.year} ans`;
  const boundary = event === birth;
  const x = event.period === "future"
    ? futureStages[date]
    : event.year == null
      ? undatedStages[date]
      : yearToX(event.year);
  if (!Number.isFinite(x)) throw new Error(`Repère manquant pour ${event.id} (${date})`);
  const portal = portalStages.find((stage) => stage.date === date);
  const color = trip?.route.color ?? (event.imuError ? "#ff826c" : period.color);
  return {
    ...event,
    image: `/chronologie/images/${event.image}`,
    index,
    date,
    x,
    portal,
    portalLead: portal?.lead === event.id,
    major: Boolean(trip) || boundary,
    boundary,
    period,
    color,
    isLinked: Boolean(trip),
    trip,
  };
});

export type TimelineEvent = (typeof events)[number];
export const eventById = new Map(events.map((e) => [e.id, e]));

export function partnerOf(event: TimelineEvent) {
  return event.trip?.partner ? eventById.get(event.trip.partner) : undefined;
}

for (const [id, trip] of trips) {
  const event = eventById.get(id);
  const leader = eventById.get(trip.members[0].id);
  if (!event || !leader || event.x !== leader.x) throw new Error(`Trajet incohérent pour ${id}`);
}

const presentStart = events.find((event) => event.id === birth.id)!.x;
const presentEnd = yearToX(0);
const divisions = [leftEnd, presentStart, presentEnd, rightEnd];
export const periods = source.periods.map((period, index) => ({
  ...period,
  start: divisions[index],
  end: divisions[index + 1],
}));
