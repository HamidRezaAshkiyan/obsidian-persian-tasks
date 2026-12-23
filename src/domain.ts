import {
  CalendarDate,
  PersianCalendar,
  GregorianCalendar,
  toCalendar,
  today,
  parseDate,
  getDayOfWeek,
} from "@internationalized/date";

const persian = new PersianCalendar(),
  western = new GregorianCalendar();

export const now = () => today("Asia/Tehran").toString();

export function jalali(day: string) {
  const d = toCalendar(parseDate(day), persian);
  return [d.year, d.month, d.day]
    .map((n, i) => String(n).padStart(i ? 2 : 4, "0"))
    .join("-");
}

export function date(s: string, fa = true) {
  if (!/^\d{4}-\d\d-\d\d$/.test(s)) return;
  const [y, m, d] = s.split("-").map(Number);
  const iso = toCalendar(
    new CalendarDate(fa ? persian : western, y, m, d),
    western,
  ).toString();
  if (iso.length === 10 && (fa ? jalali(iso) : iso) === s) return iso;
}

export function digits(s: string, fa: boolean) {
  return fa ? s.replace(/\d/g, (c) => "۰۱۲۳۴۵۶۷۸۹"[Number(c)]) : s;
}

export const ascii = (s: string) =>
  s.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c)));

export const shift = (day: string, n: number) =>
  parseDate(day).add({ days: n }).toString();

export const friday = (day: string) =>
  shift(day, 6 - getDayOfWeek(parseDate(day), "en-US", "sat"));

export type Profile = { name: string; folder: string; fa: boolean };

export function pathFor(p: Profile, day: string) {
  return p.folder + "/" + (p.fa ? jalali(day) : day) + ".md";
}

export function owned(p: Profile, path: string) {
  if (!path.endsWith(".md") || !path.startsWith(p.folder + "/")) return;
  return date(path.slice(p.folder.length + 1, -3), p.fa);
}

export function parse(raw: string, line: number, note: string) {
  const match = raw.match(
    /^(\s*(?:>\s*)*(?:[-+*]|\d+[.)])\s+\[)([ xX])\](?:\s+|$)(.*)$/,
  );
  if (!match) return;
  const body = match[3];
  const clean = body.replace(/(`+).*?\1|\[\[.*?\]\]|\[[^\]]*\]\([^)]*\)/g, " ");
  let review = false;
  function field(icon: string) {
    const values = clean
      .split(icon)
      .slice(1)
      .map((s) => date(s.trimStart().split(/\s/)[0], false));
    if (values.some((v) => !v) || new Set(values).size > 1) review = true;
    return values[0];
  }
  const due = field("📅"),
    scheduled = field("⏳");
  return {
    line,
    note,
    body,
    offset: match[1].length,
    done: match[2] !== " ",
    due,
    scheduled,
    review,
    locked:
      review || /🔁|✅|❌|\[(?:repeat|completion|recurrence)::/i.test(body),
    tags:
      clean.match(/(?:^|\s)#[\p{L}\p{M}\d_/-]+/gu)?.map((t) => t.trim()) ?? [],
  };
}

export type Task = NonNullable<ReturnType<typeof parse>>;

export function onDay(t: Task, d: string) {
  return (
    !t.review &&
    (t.due === d ||
      t.scheduled === d ||
      (!t.due && !t.scheduled && t.note === d))
  );
}

export const next = (t: Task) =>
  [t.scheduled, t.due].filter(Boolean).sort()[0] ?? t.note;

export function group(t: Task, d: string, end = friday(d)) {
  if (t.review) return "review";
  if (t.done) return "completed";
  if (t.due && t.due < d) return "overdue";
  if (t.due === d || (t.scheduled && t.scheduled <= d)) return "ready";
  if (!t.due && !t.scheduled) return t.note === d ? "ready" : "undated";
  return next(t) <= end ? "week" : "later";
}

export function toggle(source: string, snapshot: string, t: Task) {
  if (source !== snapshot || t.locked) throw Error("Conflict");
  const lines = source.split("\n"),
    raw = lines[t.line],
    current = parse(raw?.replace(/\r$/, "") ?? "", t.line, t.note);
  if (
    !current ||
    current.locked ||
    current.done !== t.done ||
    current.offset !== t.offset ||
    current.body !== t.body
  )
    throw Error("Conflict");
  lines[t.line] =
    raw.slice(0, t.offset) + (t.done ? " " : "x") + raw.slice(t.offset + 1);
  return lines.join("\n");
}

export function append(source: string, text: string) {
  if (!text.trim() || /[\r\n]/.test(text)) throw Error("Invalid task");
  const nl = source.includes("\r\n") ? "\r\n" : "\n";
  return (
    source +
    (source && !source.endsWith("\n") ? nl : "") +
    "- [ ] " +
    text.trim() +
    nl
  );
}
