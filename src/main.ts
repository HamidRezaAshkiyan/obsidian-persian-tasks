import {
  Plugin,
  PluginSettingTab,
  Setting,
  ItemView,
  Modal,
  Notice,
  TFile,
  normalizePath,
  type WorkspaceLeaf,
} from "obsidian";
import {
  now,
  shift,
  ascii,
  jalali,
  date,
  digits,
  pathFor,
  group,
  onDay,
  next,
  friday,
  type Profile,
} from "./domain";
import { Index, type Row } from "./vault";
const dashboard = "persian-tasks-agenda",
  panel = "persian-tasks-day";
const groups = {
  overdue: ["Overdue", "عقب‌افتاده"],
  ready: ["Today / ready", "امروز / آماده"],
  week: ["This week", "این هفته"],
  later: ["Later", "بعداً"],
  undated: ["Undated", "بدون تاریخ"],
  completed: ["Completed", "انجام‌شده"],
  review: ["Check dates", "بررسی تاریخ‌ها"],
} as const;
function button(parent: HTMLElement, label: string, action: () => void) {
  const b = parent.createEl("button", { text: label });
  b.onclick = action;
  return b;
}
function select(
  parent: HTMLElement,
  label: string,
  options: string[],
  value: string,
  change: (value: string) => void,
) {
  const s = parent.createEl("select", { attr: { "aria-label": label } });
  for (const text of options) s.createEl("option", { text, value: text });
  s.value = value;
  s.onchange = () => change(s.value);
}
export default class Tasks extends Plugin {
  config = {
    profiles: [] as Profile[],
    active: 0,
    fa: navigator.language.startsWith("fa"),
    read: false,
  };
  index = new Index(this.app, () => this.render());
  t = (en: string, fa: string) => (this.config.fa ? fa : en);
  title = (day: boolean) =>
    day
      ? this.t("Day panel", "کارهای روز")
      : this.t("Tasks dashboard", "داشبورد کارها");
  today = now();
  views = new Set<Agenda>();
  render() {
    for (const v of this.views) v.draw();
  }
  async save() {
    this.index.readonlyMode = this.config.read;
    this.index.reset(this.config.profiles[this.config.active]);
    this.render();
    await this.saveData(this.config);
  }
  async show(day: boolean) {
    const w = this.app.workspace,
      type = day ? panel : dashboard;
    const leaf =
      w.getLeavesOfType(type)[0] ??
      (day ? w.getRightLeaf(false) : w.getLeaf("tab"));
    if (leaf) {
      await leaf.setViewState({ type, active: true });
      await w.revealLeaf(leaf);
    }
  }
  capture(day: string) {
    const p = this.index.profile;
    if (!p || this.config.read) {
      new Notice(
        this.t(
          "Choose a writable profile in Persian Tasks settings",
          "نمایه قابل ویرایش را در تنظیمات انتخاب کنید",
        ),
      );
      return;
    }
    const path = pathFor(p, day),
      file = this.app.vault.getFileByPath(path);
    const modal = new Modal(this.app),
      root = modal.contentEl;
    root.dir = this.config.fa ? "rtl" : "ltr";
    modal.setTitle(this.t("Add task", "افزودن کار"));
    root.createEl("p", { text: path, attr: { dir: "ltr" } });
    const input = root.createEl("input", {
      attr: { dir: "auto", placeholder: this.t("Task description", "شرح کار") },
    });
    const submit = button(
      root,
      file
        ? this.t("Add", "افزودن")
        : this.t("Create note and add", "ساخت یادداشت و افزودن"),
      async () => {
        if (submit.disabled || !input.value.trim()) return;
        submit.disabled = true;
        try {
          await this.index.add(p, day, input.value, file);
          modal.close();
        } catch {
          submit.disabled = false;
          this.conflict();
        }
      },
    );
    input.onkeydown = (e) => {
      if (e.key === "Enter" && file && !e.isComposing) submit.click();
    };
    modal.open();
    input.focus();
  }
  conflict() {
    new Notice(
      this.t(
        "Could not save. Check the note and retry.",
        "ذخیره نشد. یادداشت را بررسی و دوباره تلاش کنید.",
      ),
    );
  }
  async onload() {
    Object.assign(this.config, await this.loadData());
    this.index.readonlyMode = this.config.read;
    this.addSettingTab(new Settings(this));
    for (const day of [false, true]) {
      const type = day ? panel : dashboard;
      this.registerView(type, (leaf) => new Agenda(leaf, this, day));
      this.addCommand({
        id: day ? "day" : "agenda",
        name: this.title(day),
        callback: () => void this.show(day),
      });
    }
    this.addCommand({
      id: "add",
      name: this.t("Add task", "افزودن کار"),
      callback: () => this.capture(now()),
    });
    this.addRibbonIcon(
      "list-checks",
      this.title(false),
      () => void this.show(false),
    );
    const reset = () =>
      this.index.reset(this.config.profiles[this.config.active]);
    this.app.workspace.onLayoutReady(reset);
    this.registerEvent(
      this.app.metadataCache.on(
        "changed",
        (file) => void this.index.update(file),
      ),
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, old) => {
        if (file instanceof TFile) {
          this.index.drop(old);
          void this.index.update(file);
        } else reset();
      }),
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) =>
        file instanceof TFile ? this.index.drop(file.path) : reset(),
      ),
    );
    this.registerEvent(
      this.app.vault.on("create", (file) => {
        if (file instanceof TFile) void this.index.update(file);
        else if (file.path === this.index.profile?.folder) reset();
      }),
    );
    const tick = () => {
      const d = now();
      if (d !== this.today) {
        this.today = d;
        this.render();
      }
    };
    this.registerInterval(window.setInterval(tick, 10000));
    this.registerDomEvent(document, "visibilitychange", tick);
  }
  onunload() {
    this.index.reset();
    this.views.clear();
    for (const type of [dashboard, panel])
      this.app.workspace.detachLeavesOfType(type);
  }
}
class Settings extends PluginSettingTab {
  constructor(public host: Tasks) {
    super(host.app, host);
  }
  display() {
    const { containerEl: r, host: h } = this,
      { config: c, t } = h;
    r.empty();
    r.dir = c.fa ? "rtl" : "ltr";
    const save = () => {
      void h.save();
      this.display();
    };
    new Setting(r).setName("فارسی").addToggle((b) =>
      b.setValue(c.fa).onChange((v) => {
        c.fa = v;
        save();
      }),
    );
    new Setting(r).setName(t("Read only", "فقط خواندنی")).addToggle((b) =>
      b.setValue(c.read).onChange((v) => {
        c.read = v;
        save();
      }),
    );
    c.profiles.forEach(
      (p, i) =>
        void new Setting(r)
          .setName(p.name)
          .setDesc(pathFor(p, now()))
          .addButton((b) =>
            b
              .setButtonText(
                i === c.active ? t("Active", "فعال") : t("Select", "انتخاب"),
              )
              .onClick(() => {
                c.active = i;
                save();
              }),
          )
          .addButton((b) =>
            b.setButtonText(t("Remove profile", "حذف نمایه")).onClick(() => {
              const active = c.profiles[c.active];
              c.profiles.splice(i, 1);
              c.active = Math.max(0, c.profiles.indexOf(active));
              save();
            }),
          ),
    );
    const p = { name: "", folder: "", fa: true };
    const preview = () => {
      example.textContent = pathFor(p, now());
    };
    new Setting(r).setName(t("New profile", "نمایه جدید")).addText((b) =>
      b.setPlaceholder(t("Name", "نام")).onChange((v) => {
        p.name = v.trim();
      }),
    );
    new Setting(r)
      .setName(t("Existing daily folder", "پوشه موجود روزانه"))
      .addText((b) =>
        b.setPlaceholder("Daily").onChange((v) => {
          p.folder = normalizePath(v.trim());
          preview();
        }),
      );
    new Setting(r)
      .setName(t("Jalali filenames", "نام فایل شمسی"))
      .addToggle((b) =>
        b.setValue(true).onChange((v) => {
          p.fa = v;
          preview();
        }),
      );
    const example = r.createEl("p", { attr: { dir: "ltr" } });
    preview();
    button(r, t("Add and activate", "افزودن و فعال‌سازی"), () => {
      if (
        !p.name ||
        !p.folder ||
        p.folder === "/" ||
        p.folder.split("/").some((s) => s.startsWith(".")) ||
        !h.app.vault.getFolderByPath(p.folder) ||
        c.profiles.some(
          (q) =>
            q.name === p.name ||
            q.folder.toLowerCase() === p.folder.toLowerCase(),
        )
      ) {
        new Notice(
          t(
            "Use a unique name and an existing, unused subfolder.",
            "نام یکتا و زیرپوشه موجود و استفاده‌نشده انتخاب کنید.",
          ),
        );
        return;
      }
      c.active = c.profiles.push(p) - 1;
      save();
    });
  }
}
export class Agenda extends ItemView {
  selected = "";
  byNote = false;
  status = 0;
  tag = "";
  page = 0;
  last?: Profile;
  constructor(
    leaf: WorkspaceLeaf,
    public host: Tasks,
    public day: boolean,
  ) {
    super(leaf);
  }
  getViewType() {
    return this.day ? panel : dashboard;
  }
  getDisplayText() {
    return this.host.title(this.day);
  }
  async onOpen() {
    this.host.views.add(this);
    this.draw();
  }
  async onClose() {
    this.host.views.delete(this);
  }
  draw() {
    const { host: h, contentEl: r } = this,
      { index: i, t, config: c, today: d } = h,
      p = i.profile;
    const num = (s: string | number) => digits(String(s), c.fa);
    const redraw = () => {
      this.page = 0;
      this.draw();
    };
    r.empty();
    r.classList.add("pt-root");
    r.dir = c.fa ? "rtl" : "ltr";
    r.createEl("h2", { text: this.getDisplayText() });
    if (!p) {
      r.createEl("p", {
        text: t(
          "Add a daily folder in Settings → Persian Tasks.",
          "پوشه روزانه را در تنظیمات ← Persian Tasks اضافه کنید.",
        ),
      });
      return;
    }
    if (this.last !== p) {
      this.last = p;
      this.tag = "";
      this.page = 0;
    }
    const day = (this.day && this.selected) || d;
    const bar = r.createDiv("pt-bar");
    select(
      bar,
      t("Profile", "نمایه"),
      c.profiles.map((x) => x.name),
      p.name,
      (v) => {
        c.active = c.profiles.findIndex((x) => x.name === v);
        void h.save();
      },
    );
    if (!c.read)
      button(bar, t("+ Task", "+ کار"), () => h.capture(day)).addClass(
        "mod-cta",
      );
    if (i.pending.size)
      r.createEl("small", { text: t("Loading…", "در حال بارگذاری…") });
    if (i.errors.size)
      button(r, t("Read error · Retry", "خطای خواندن · تلاش مجدد"), () =>
        i.reset(p),
      );
    let rows = Array.from(i.rows.values()).flat();
    if (this.day) {
      const nav = r.createDiv("pt-bar");
      button(nav, t("Previous", "قبل"), () => {
        this.selected = shift(day, -1);
        redraw();
      });
      button(nav, t("Today", "امروز"), () => {
        this.selected = "";
        redraw();
      });
      button(nav, t("Next", "بعد"), () => {
        this.selected = shift(day, 1);
        redraw();
      });
      const field = nav.createEl("input", {
        attr: {
          dir: "ltr",
          "aria-label": t("Jalali YYYY-MM-DD", "تاریخ شمسی YYYY-MM-DD"),
        },
      });
      field.value = num(jalali(day));
      field.onchange = () => {
        const v = date(ascii(field.value));
        if (v) {
          this.selected = v;
          redraw();
        } else {
          field.value = num(jalali(day));
          new Notice(t("Invalid date", "تاریخ نامعتبر"));
        }
      };
      rows = rows.filter((x) => onDay(x, day));
      const done = rows.filter((x) => x.done).length;
      r.createEl("p", {
        text: t("Completed", "انجام‌شده") + " " + num(done + "/" + rows.length),
      });
      r.createEl("progress", {
        attr: { value: String(done), max: String(rows.length || 1) },
      });
    } else {
      const filters = r.createDiv("pt-bar");
      const statuses = [
        t("Open", "باز"),
        t("Completed", "انجام‌شده"),
        t("All", "همه"),
      ];
      select(
        filters,
        t("Status", "وضعیت"),
        statuses,
        statuses[this.status],
        (v) => {
          this.status = statuses.indexOf(v);
          redraw();
        },
      );
      const tags = [...new Set(rows.flatMap((x) => x.tags))].sort(),
        all = t("All tags", "همه برچسب‌ها");
      if (!i.pending.size && !tags.includes(this.tag)) this.tag = "";
      select(filters, all, [all, ...tags], this.tag || all, (v) => {
        this.tag = v === all ? "" : v;
        redraw();
      });
      button(
        filters,
        this.byNote ? t("Agenda", "برنامه") : t("By note", "بر اساس یادداشت"),
        () => {
          this.byNote = !this.byNote;
          redraw();
        },
      );
      rows = rows.filter(
        (x) =>
          (this.status === 2 || x.done === Boolean(this.status)) &&
          (!this.tag || x.tags.includes(this.tag)),
      );
    }
    const end = friday(d),
      bucket = (x: Row) =>
        this.day
          ? x.done
            ? "completed"
            : "open"
          : this.byNote
            ? x.path
            : group(x, d, end);
    const order = ["open", ...Object.keys(groups)];
    const rank = (x: Row) =>
      this.byNote ? x.path : String(order.indexOf(bucket(x)));
    rows.sort(
      (a, b) =>
        rank(a).localeCompare(rank(b)) ||
        next(a).localeCompare(next(b)) ||
        a.path.localeCompare(b.path) ||
        a.line - b.line,
    );
    const counts = new Map<string, number>();
    for (const x of rows)
      counts.set(bucket(x), (counts.get(bucket(x)) || 0) + 1);
    if (!rows.length && !i.pending.size)
      r.createEl("p", { text: t("No matching tasks", "کاری پیدا نشد") });
    const pages = Math.ceil(rows.length / 50);
    this.page = Math.max(0, Math.min(pages - 1, this.page));
    if (pages > 1) {
      const pager = r.createDiv("pt-bar");
      button(pager, t("Previous", "قبل"), () => {
        this.page--;
        this.draw();
      }).disabled = !this.page;
      pager.createSpan({
        text: num(this.page + 1 + " / " + pages) + " · " + num(rows.length),
      });
      button(pager, t("Next", "بعد"), () => {
        this.page++;
        this.draw();
      }).disabled = this.page === pages - 1;
    }
    let previous = "",
      section: HTMLElement = r;
    for (const x of rows.slice(this.page * 50, this.page * 50 + 50)) {
      const key = bucket(x);
      if (key !== previous) {
        previous = key;
        const label = this.byNote
          ? key
          : key === "open"
            ? t("Open", "باز")
            : groups[key as keyof typeof groups][Number(c.fa)];
        const box = r.createEl("details");
        box.open = true;
        box.createEl("summary", {
          text: label + " · " + num(counts.get(key) ?? 0),
        });
        section = box;
      }
      this.row(section, x);
    }
  }
  row(root: HTMLElement, x: Row) {
    const { host: h } = this,
      { config: c, t } = h,
      el = root.createDiv("pt-row");
    const check = el.createEl("input", {
      type: "checkbox",
      attr: { "aria-label": x.body || x.path },
    });
    check.checked = x.done;
    check.disabled = c.read || x.locked;
    check.onchange = async () => {
      check.disabled = true;
      try {
        await h.index.change(x);
      } catch {
        h.conflict();
        await h.index.update(x.file);
      }
      this.draw();
    };
    const body = el.createDiv();
    body.createEl("div", { text: x.body, attr: { dir: "auto" } });
    for (const [icon, value] of [
      ["⏳", x.scheduled],
      ["📅", x.due],
    ])
      if (value && !x.review)
        body.createSpan({
          cls: "pt-chip",
          text: icon + " " + digits(jalali(value), c.fa),
          attr: { dir: "ltr" },
        });
    if (x.locked)
      body.createEl("small", {
        text: x.review
          ? t("Check dates", "بررسی تاریخ‌ها")
          : t("Edit in source", "ویرایش در یادداشت"),
      });
    button(
      body,
      x.path + " · " + digits(String(x.line + 1), c.fa),
      async () => {
        if (x.file.path !== x.path || h.index.profile !== x.profile) return;
        await h.app.workspace
          .getLeaf(false)
          .openFile(x.file, { eState: { line: x.line } });
      },
    ).addClass("pt-source");
  }
}
