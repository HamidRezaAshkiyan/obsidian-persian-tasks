import {
  compilePattern,
  formatPattern,
  parsePattern,
  validatePattern,
} from "@karfekr/date-engine";
import {
  CalendarDate,
  PersianCalendar,
  GregorianCalendar,
  parseDate,
  toCalendar,
  getDayOfWeek,
} from "@internationalized/date";

const persian = new PersianCalendar();
const western = new GregorianCalendar();

export type Profile = {
  name: string;
  folder: string;
  /** Retained for pre-pattern profiles. */
  fa: boolean;
  format?: string;
  weekCalculation?: string;
};

export const filename = (p: Profile) =>
  p.format ?? (p.fa ? "jYYYY-jMM-jDD" : "YYYY-MM-DD");
const saturdayOffset = (day: CalendarDate) => getDayOfWeek(day, "en-US", "sat");

function weekNumber(day: CalendarDate, mode = "jalali-first-week-start") {
  const anchor = mode.startsWith("gregorian") ? day : toCalendar(day, persian);
  const fromStart = mode.endsWith("week-start");
  function firstWeek(year: number) {
    const first = new CalendarDate(anchor.calendar, year, 1, 1);
    const offset = saturdayOffset(first);
    return first.add({ days: fromStart ? (7 - offset) % 7 : -offset });
  }
  let start = firstWeek(anchor.year);
  if (fromStart && day.compare(start) < 0) start = firstWeek(anchor.year - 1);
  if (!fromStart && day.compare(firstWeek(anchor.year + 1)) >= 0) return 1;
  return Math.floor(day.compare(start) / 7) + 1;
}

function context(iso: string, profile: Profile) {
  const day = parseDate(iso);
  const j = toCalendar(day, persian);
  return {
    gy: day.year,
    gm: day.month,
    gd: day.day,
    jy: j.year,
    jm: j.month,
    jd: j.day,
    season: Math.ceil(j.month / 3),
    quarter: Math.ceil(day.month / 3),
    dow: saturdayOffset(day) + 1,
    week: weekNumber(day, profile.weekCalculation),
  };
}

export function pathFor(profile: Profile, iso: string) {
  const parts = context(iso, profile);
  const folder = formatPattern(profile.folder, parts, "bracketed");
  const name = formatPattern(filename(profile), parts);
  return folder + "/" + name + ".md";
}

// YY and jYY need a century when no full year is supplied. Match modern journals.
function resolve(
  year: number | undefined,
  month: number | undefined,
  day: number | undefined,
  jalali: boolean,
  short: boolean,
) {
  if (year === undefined || !month || !day) return;
  if (short)
    year += jalali ? (year < 50 ? 1400 : 1300) : year < 50 ? 2000 : 1900;
  if (year < 1 || year > 9999) return;
  const result = new CalendarDate(jalali ? persian : western, year, month, day);
  if (result.year !== year || result.month !== month || result.day !== day)
    return;
  const iso = toCalendar(result, western).toString();
  return iso.length === 10 ? iso : undefined;
}

export function owned(profile: Profile, path: string) {
  const slash = path.lastIndexOf("/");
  if (slash < 1 || !path.endsWith(".md")) return;
  const folder = parsePattern(
    profile.folder,
    path.slice(0, slash),
    "bracketed",
  );
  if (!folder) return;
  const pattern = filename(profile);
  const file = parsePattern(pattern, path.slice(slash + 1, -3));
  if (!file) return;
  const segments = [
    ...compilePattern(profile.folder, "bracketed").segments,
    ...compilePattern(pattern).segments,
  ];
  const has = (name: string) =>
    segments.some((s) => s.type === "token" && s.token.token === name);
  const fields = { ...folder, ...file };
  if (has("jYYYY") && folder.jy !== undefined && folder.jy >= 100)
    fields.jy = folder.jy;
  if (has("YYYY") && folder.gy !== undefined && folder.gy >= 100)
    fields.gy = folder.gy;
  const iso =
    resolve(fields.jy, fields.jm, fields.jd, true, !has("jYYYY")) ??
    resolve(fields.gy, fields.gm, fields.gd, false, !has("YYYY"));
  // Reject inconsistent folder, weekday, week, cross-calendar or repeated fields.
  if (iso && pathFor(profile, iso) === path) return iso;
}

export function validJournal(profile: Profile, day: string) {
  const format = filename(profile);
  const safe = (s: string) =>
    !!s &&
    !s.startsWith(".") &&
    !Array.from(s).some((c) => c.charCodeAt(0) < 32) &&
    !/[\\:*?"<>|]/.test(s) &&
    !s.replace(/\[[^\[\]]+\]/g, "").match(/[\[\]]/);
  if (
    !profile.folder.split("/").every(safe) ||
    !safe(format) ||
    format.includes("/") ||
    format.endsWith(".md")
  )
    return false;
  if (
    !validatePattern(profile.folder, "bracketed").valid ||
    !validatePattern(format).valid
  )
    return false;
  const path = pathFor(profile, day);
  return (
    path
      .split("/")
      .every((part) => part && !part.startsWith(".") && part.trim() === part) &&
    owned(profile, path) === day
  );
}
