import { expect, it } from "vitest";
import {
  date,
  jalali,
  group,
  onDay,
  parse,
  append,
  toggle,
  friday,
  owned,
  ascii,
  digits,
} from "../src/domain";
const d = "2025-03-21";
function task(body: string, note = d) {
  const row = parse("- [ ] " + body, 0, note);
  if (!row) throw Error("Missing");
  return row;
}
it("round trips Nowruz and digits", () => {
  expect(jalali(d)).toBe("1404-01-01");
  expect(date(ascii(digits("1404-01-01", true)))).toBe(d);
  expect(date("1403-12-30")).toBe("2025-03-20");
  expect(date("1404-12-30")).toBeUndefined();
  expect(friday(d)).toBe(d);
  expect(friday("2025-03-22")).toBe("2025-03-28");
});
it.each([
  ["📅 2025-03-20 ⏳ 2025-03-21", "overdue"],
  ["📅 2025-03-22 ⏳ 2025-03-19", "ready"],
  ["📅 2025-03-22", "later"],
  ["test", "ready"],
  ["📅 2025-02-29", "review"],
  ["📅 2025-03-20 📅 2025-03-22", "review"],
  ["⏳ unknown", "review"],
])("%s", (body, g) => expect(group(task(body), d)).toBe(g));
it("uses note fallback only without fields", () => {
  const t = task("📅 2025-03-23 ⏳ 2025-03-22");
  expect(group(t, "2025-03-22")).toBe("ready");
  expect(group(task("📅 2025-03-28"), "2025-03-22")).toBe("week");
  expect(onDay(t, d)).toBe(false);
  expect(onDay(t, "2025-03-22")).toBe(true);
  expect(onDay(t, "2025-03-23")).toBe(true);
  expect(group(task("a", "2025-03-20"), d)).toBe("undated");
  expect(onDay(task("📅 bad"), d)).toBe(false);
});
it("ignores examples, links and custom statuses", () => {
  const t = task("`📅 bad` [[📅 bad]] [x](📅 bad) #کار");
  expect(t.review).toBe(false);
  expect(t.tags).toEqual(["#کار"]);
  expect(parse("- [/] test", 0, d)).toBeUndefined();
});
it.each(["✅ 2025-01-01", "🔁 every day", "📅 bad", "[completion:: xyz]"])(
  "protects %s",
  (s) => expect(task(s).locked).toBe(true),
);
it("edits only the intended nested line", () => {
  const raw = "  - [X] hello ^id",
    s = raw + "\r\n" + raw + "\r\n";
  const t = parse(raw, 1, d);
  if (!t) throw Error();
  expect(toggle(s, s, t)).toBe(raw + "\r\n  - [ ] hello ^id\r\n");
  expect(() => toggle(s + "x", s, t)).toThrow();
  expect(append(s, "ok")).toBe(s + "- [ ] ok\r\n");
  expect(() => append(s, "a\nb")).toThrow();
});
it("restricts daily note ownership", () => {
  const p = { name: "a", folder: "Daily", fa: true };
  expect(owned(p, "Daily/1404-01-01.md")).toBe(d);
  for (const path of [
    "Daily/X/1404-01-01.md",
    "Other/1404-01-01.md",
    "Daily/1404-13-01.md",
  ])
    expect(owned(p, path)).toBeUndefined();
});
