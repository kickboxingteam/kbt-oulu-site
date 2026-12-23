import fallback from "@/content/schedule-fallback.json";
import peruskurssit from "@/content/peruskurssit.json";

export type ScheduleRow = {
  day: string;
  start: string;
  end: string;
  sport: string;
  coach: string;
  hall: string;
};

export type Schedule = {
  rows: ScheduleRow[];
  source: "sheets" | "fallback";
  updatedAt: string;
  error?: string;
};

const HEADER_MAP: Record<string, keyof ScheduleRow> = {
  "päivä": "day",
  "paiva": "day",
  "day": "day",
  "aika alkaa": "start",
  "alkaa": "start",
  "start": "start",
  "aika loppuu": "end",
  "loppuu": "end",
  "end": "end",
  "laji": "sport",
  "sport": "sport",
  "ohjaaja": "coach",
  "coach": "coach",
  "valmentaja": "coach",
  "sali": "hall",
  "hall": "hall",
  "paikka": "hall",
};

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuotes) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        cur += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

function parseCsv(csv: string): ScheduleRow[] {
  const lines = csv
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headerCells = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const indices: Partial<Record<keyof ScheduleRow, number>> = {};
  headerCells.forEach((h, i) => {
    const key = HEADER_MAP[h];
    if (key && indices[key] === undefined) indices[key] = i;
  });

  const rows: ScheduleRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = parseCsvLine(lines[i]);
    const row: ScheduleRow = {
      day: indices.day !== undefined ? cells[indices.day] ?? "" : "",
      start: indices.start !== undefined ? cells[indices.start] ?? "" : "",
      end: indices.end !== undefined ? cells[indices.end] ?? "" : "",
      sport: indices.sport !== undefined ? cells[indices.sport] ?? "" : "",
      coach: indices.coach !== undefined ? cells[indices.coach] ?? "" : "",
      hall: indices.hall !== undefined ? cells[indices.hall] ?? "" : "",
    };
    // Vain täydet viikonpäivännimet kelpaavat — taulukon alle voi näin
    // kirjoittaa muistiinpanoja ilman että ne vuotavat sivun viikkoaikatauluun.
    if (DAY_ORDER.includes(row.day) && row.start) rows.push(row);
  }
  return rows;
}

export async function getSchedule(): Promise<Schedule> {
  const url = process.env.NEXT_PUBLIC_SCHEDULE_CSV_URL;
  const fallbackSchedule: Schedule = {
    rows: fallback.rows as ScheduleRow[],
    source: "fallback",
    updatedAt: fallback.updatedAt,
  };

  if (!url) return fallbackSchedule;

  try {
    const res = await fetch(url, { next: { revalidate: 600 } });
    if (!res.ok) {
      return { ...fallbackSchedule, error: `HTTP ${res.status}` };
    }
    const csv = await res.text();
    const rows = parseCsv(csv);
    if (rows.length === 0) {
      return { ...fallbackSchedule, error: "Tyhjä CSV" };
    }
    return {
      rows,
      source: "sheets",
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  } catch (err) {
    return {
      ...fallbackSchedule,
      error: err instanceof Error ? err.message : "Tuntematon virhe",
    };
  }
}

// ---------------------------------------------------------------------------
// Peruskurssit tulevat tiedostosta content/peruskurssit.json (ei Sheetistä).
// Tiedostossa olevat kurssit näkyvät sivulla; kun pekut loppuvat, lista
// tyhjennetään. Virheellinen rivi kaataa buildin tarkoituksella, jolloin
// Vercel pitää edellisen version julkaistuna eikä rikkinäistä dataa näy.

export type PeruskurssiRow = {
  day: string;
  start: string;
  end: string;
  sport: string;
};

type Peruskurssi = {
  laji: string;
  aloitus?: string;
  ajat: { paiva: string; alkaa: string; loppuu: string }[];
};

/**
 * Vakiotreeni (Sheetin rivi), joka muuttuu pekujen ajaksi: poistuu kokonaan
 * tai saa uuden alkamis- ja/tai loppumisajan. Rivi tunnistetaan Sheetin
 * päivästä, alkamisajasta ja lajista.
 */
type VakioMuutos = {
  paiva: string;
  alkaa: string;
  laji: string;
  poistuu?: boolean;
  uusiAlku?: string;
  uusiLoppu?: string;
};

// Tyypitetään erikseen, jotta tyhjä lista ("kurssit": []) ei kaada tyyppitarkistusta.
const KURSSIT: Peruskurssi[] = peruskurssit.kurssit;
const VAKIOMUUTOKSET: VakioMuutos[] = peruskurssit.vakiomuutokset;

const TIME_RE = /^\d{1,2}:\d{2}$/;
const DATE_RE = /^\d{1,2}\.\d{1,2}\.\d{4}$/;

function checkPeruskurssit() {
  for (const k of KURSSIT) {
    if (k.aloitus && !DATE_RE.test(k.aloitus)) {
      throw new Error(`peruskurssit.json: ${k.laji} aloitus "${k.aloitus}" ei ole muotoa pp.kk.vvvv`);
    }
    for (const a of k.ajat) {
      if (!DAY_ORDER.includes(a.paiva) || !TIME_RE.test(a.alkaa) || !TIME_RE.test(a.loppuu)) {
        throw new Error(`peruskurssit.json: ${k.laji} virheellinen aika ${JSON.stringify(a)}`);
      }
    }
  }
  for (const m of VAKIOMUUTOKSET) {
    const times = [m.uusiAlku, m.uusiLoppu].filter((t) => t !== undefined);
    const timesOk = times.length > 0 && times.every((t) => TIME_RE.test(t as string));
    const ok =
      DAY_ORDER.includes(m.paiva) &&
      TIME_RE.test(m.alkaa) &&
      m.laji.trim().length > 0 &&
      (m.poistuu === true ? times.length === 0 : timesOk);
    if (!ok) {
      throw new Error(
        `peruskurssit.json: virheellinen vakiomuutos ${JSON.stringify(m)} — anna joko "poistuu": true tai "uusiAlku"/"uusiLoppu": "hh:mm"`,
      );
    }
  }
}

/** pp.kk.vvvv → vvvvkkpp-luku vertailua varten */
function dateKey(fi: string): number {
  const [d, m, y] = fi.split(".").map(Number);
  return y * 10000 + m * 100 + d;
}

/** Tämä päivä Suomen ajassa vvvvkkpp-lukuna (Vercelin palvelin on UTC:ssa). */
function helsinkiToday(): number {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Helsinki",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return Number(ymd.replaceAll("-", ""));
}

/** Viimeinen annettu viikonpäivä ennen päivää `fi` (pp.kk.vvvv), muodossa "8.1." */
function lastWeekdayBefore(fi: string, day: string): string {
  const [d, m, y] = fi.split(".").map(Number);
  const target = (DAY_ORDER.indexOf(day) + 1) % 7; // getUTCDay: su = 0
  const date = new Date(Date.UTC(y, m - 1, d));
  do {
    date.setUTCDate(date.getUTCDate() - 1);
  } while (date.getUTCDay() !== target);
  return `${date.getUTCDate()}.${date.getUTCMonth() + 1}.`;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Pekukauden muutokset vakiotreeneihin (peruskurssit.json → vakiomuutokset).
 * Muutokset tulevat voimaan aikaisimpana pekujen aloituspäivänä. Sitä ennen
 * poistuvat rivit näkyvät "8.1. asti" -merkinnällä. Kun kurssit-lista on tyhjä,
 * mitään ei muuteta.
 */
export function applyPekkuMuutokset<T extends ScheduleRow>(
  rows: T[],
  today: number = helsinkiToday(),
): (T & { note?: string })[] {
  checkPeruskurssit();
  const starts = KURSSIT.filter((k) => k.aloitus).map((k) => k.aloitus as string);
  if (starts.length === 0 || VAKIOMUUTOKSET.length === 0) return rows;
  const switchDate = starts.reduce((a, b) => (dateKey(b) < dateKey(a) ? b : a));
  const active = today >= dateKey(switchDate);

  const out: (T & { note?: string })[] = [];
  const used = new Set<VakioMuutos>();
  for (const row of rows) {
    const m = VAKIOMUUTOKSET.find(
      (x) => x.paiva === row.day && x.alkaa === row.start && norm(x.laji) === norm(row.sport),
    );
    if (!m) {
      out.push(row);
      continue;
    }
    used.add(m);
    if (m.poistuu) {
      if (!active) out.push({ ...row, note: `${lastWeekdayBefore(switchDate, row.day)} asti` });
    } else {
      out.push(active ? { ...row, start: m.uusiAlku ?? row.start, end: m.uusiLoppu ?? row.end } : row);
    }
  }
  for (const m of VAKIOMUUTOKSET) {
    if (!used.has(m)) {
      console.warn(`peruskurssit.json: vakiomuutosta ei löytynyt viikkoaikataulusta: ${JSON.stringify(m)}`);
    }
  }
  return out;
}

/** Laji (pienillä kirjaimilla) → aloituspäivä pp.kk.vvvv */
export async function getPeruskurssiInfo(): Promise<Map<string, string>> {
  checkPeruskurssit();
  const map = new Map<string, string>();
  for (const k of KURSSIT) {
    if (k.aloitus) map.set(k.laji.toLowerCase(), k.aloitus);
  }
  return map;
}

export async function getPeruskurssiSchedule(): Promise<PeruskurssiRow[]> {
  checkPeruskurssit();
  return KURSSIT.flatMap((k) =>
    k.ajat.map((a) => ({ day: a.paiva, start: a.alkaa, end: a.loppuu, sport: k.laji })),
  );
}

export const DAY_ORDER = [
  "Maanantai",
  "Tiistai",
  "Keskiviikko",
  "Torstai",
  "Perjantai",
  "Lauantai",
  "Sunnuntai",
];

export function groupByDay<T extends ScheduleRow>(rows: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const r of rows) {
    const list = map.get(r.day) ?? [];
    list.push(r);
    map.set(r.day, list);
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.start.localeCompare(b.start));
  }
  return new Map(
    [...map.entries()].sort(([a], [b]) => {
      const ai = DAY_ORDER.indexOf(a);
      const bi = DAY_ORDER.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    }),
  );
}
