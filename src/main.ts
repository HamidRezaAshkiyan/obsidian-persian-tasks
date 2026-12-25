import { calendarProfiles } from "./calendar";
import { filename, validJournal } from "./journal";
import {
  Plugin,
  PluginSettingTab,
  Setting,
  ItemView,
  Modal,
  Notice,
  TFile,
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
    followCalendar: undefined as boolean | undefined,
  };
  index = new Index(
    this.app,
    () => this.render(),
    () => this.syncProfiles(),
  );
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

  private writes = Promise.resolve();
  private labels: (() => void)[] = [];

  calendar?: ReturnType<typeof calendarProfiles>;
  private calendarKey?: string;

  syncProfiles(force = false) {
    const data =
      this.config.followCalendar !== false
        ? calendarProfiles(this.app, this.today)
        : undefined;
    const key = JSON.stringify(data);
    if (key !== this.calendarKey) {
      this.calendarKey = key;
      this.calendar = data;
    } else if (!force) return;
    const source = this.calendar ?? this.config;
    this.index.reset(source.profiles[source.active]);
    this.render();
  }

  async save() {
    for (const refresh of this.labels) refresh();
    this.index.readonlyMode = this.config.read;
    this.syncProfiles(true);
    const snapshot = JSON.parse(JSON.stringify(this.config));
    this.writes = this.writes
      .then(() => this.saveData(snapshot))
      .catch(() => {
        new Notice(
          this.t("Could not save settings", "ذخیره تنظیمات انجام نشد"),
        );
      });
    await this.writes;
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
      const command = this.addCommand({
        id: day ? "day" : "agenda",
        name: this.title(day),
        callback: () => void this.show(day),
      });
      this.labels.push(() => {
        command.name = this.title(day);
      });
    }
    const add = this.addCommand({
      id: "add",
      name: this.t("Add task", "افزودن کار"),
      callback: () => this.capture(now()),
    });
    const ribbon = this.addRibbonIcon(
      "list-checks",
      this.title(false),
      () => void this.show(false),
    );
    this.labels.push(() => {
      add.name = this.t("Add task", "افزودن کار");
      ribbon.setAttribute("aria-label", this.title(false));
    });
    const reset = () => this.syncProfiles(true);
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
      this.syncProfiles();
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

export class Settings extends PluginSettingTab {
  editing?: Profile;
  draft: Profile = { name: "", folder: "", fa: true };

  edit(profile?: Profile) {
    this.editing = profile;
    this.draft = profile ? { ...profile } : { name: "", folder: "", fa: true };
    this.display();
  }

  constructor(public host: Tasks) {
    super(host.app, host);
  }

  display() {
    const { containerEl: container, host: plugin } = this,
      { config: settings, t } = plugin;
    container.empty();
    container.classList.add("pt-settings");
    container.dir = settings.fa ? "rtl" : "ltr";
    const save = () => {
      void plugin.save();
      this.display();
    };
    new Setting(container)
      .setName(t("Language", "زبان"))
      .addDropdown((control) =>
        control
          .addOptions({
            en: t("English", "انگلیسی"),
            fa: t("Persian", "فارسی"),
          })
          .setValue(settings.fa ? "fa" : "en")
          .onChange((value) => {
            settings.fa = value === "fa";
            save();
          }),
      );
    new Setting(container)
      .setName(t("Read only", "فقط خواندنی"))
      .addToggle((b) =>
        b.setValue(settings.read).onChange((v) => {
          settings.read = v;
          save();
        }),
      );
    if (calendarProfiles(plugin.app, plugin.today)) {
      new Setting(container)
        .setName(
          t(
            "Use Persian Calendar profiles",
            "استفاده از نمایه‌های تقویم فارسی",
          ),
        )
        .setDesc(
          t(
            "Follow the active profile. Local profiles are kept.",
            "نمایه فعال را دنبال کنید. نمایه‌های محلی حفظ می‌شوند.",
          ),
        )
        .addToggle((b) =>
          b.setValue(settings.followCalendar !== false).onChange((v) => {
            settings.followCalendar = v;
            save();
          }),
        );
      if (settings.followCalendar !== false) return;
    }
    settings.profiles.forEach(
      (profile, profileIndex) =>
        void new Setting(container)
          .setName(profile.name)
          .setDesc("\u2066" + pathFor(profile, now()) + "\u2069")
          .addButton((b) =>
            b
              .setButtonText(t("Edit", "ویرایش"))
              .onClick(() => this.edit(profile)),
          )
          .addButton((b) =>
            b
              .setButtonText(
                profileIndex === settings.active
                  ? t("Active", "فعال")
                  : t("Select", "انتخاب"),
              )
              .onClick(() => {
                settings.active = profileIndex;
                save();
              }),
          )
          .addButton((b) =>
            b.setButtonText(t("Remove profile", "حذف نمایه")).onClick(() => {
              const active = settings.profiles[settings.active];
              settings.profiles.splice(profileIndex, 1);
              if (this.editing === profile) this.edit();
              settings.active = Math.max(0, settings.profiles.indexOf(active));
              save();
            }),
          ),
    );
    const profile = this.draft;
    const preview = () => {
      const valid = validJournal(profile, now());
      example.dir = valid || !settings.fa ? "ltr" : "rtl";
      example.textContent = valid
        ? pathFor(profile, now())
        : t(
            "Use a complete calendar date across the folder and filename.",
            "تاریخ کامل شمسی یا میلادی را در مسیر و نام فایل وارد کنید.",
          );
    };
    new Setting(container)
      .setName(
        this.editing
          ? t("Edit profile", "ویرایش نمایه")
          : t("New profile", "نمایه جدید"),
      )
      .addText((b) =>
        b
          .setValue(profile.name)
          .setPlaceholder(t("Name", "نام"))
          .onChange((v) => {
            profile.name = v.trim();
          }),
      );
    new Setting(container)
      .setName(t("Daily folder pattern", "الگوی پوشه روزانه"))
      .addText((b) =>
        b
          .setValue(profile.folder)
          .setPlaceholder("Journal/[jYYYY]/[jMM]")
          .onChange((v) => {
            profile.folder = v.trim().replace(/^\/+|\/+$/g, "");
            preview();
          }),
      );
    new Setting(container)
      .setName(t("Filename pattern", "الگوی نام فایل"))
      .setDesc(
        t(
          "Use [jYYYY] in folders and jYYYY-jMM-jDD or YYYY-MM-DD in filenames. Omit .md.",
          "در پوشه از [jYYYY] و در نام فایل از jYYYY-jMM-jDD یا YYYY-MM-DD بدون پسوند استفاده کنید.",
        ),
      )
      .addText((b) =>
        b
          .setValue(filename(profile))
          .setPlaceholder("jYYYY-jMM-jDD")
          .onChange((value) => {
            profile.format = value.trim();
            preview();
          }),
      );
    new Setting(container)
      .setName(t("Week numbering", "شماره‌گذاری هفته"))
      .addDropdown((b) =>
        b
          .addOptions({
            "jalali-first-week-start": t(
              "Jalali · first Saturday",
              "شمسی · اولین شنبه",
            ),
            "jalali-first-day-of-year": t(
              "Jalali · first day",
              "شمسی · روز اول",
            ),
            "gregorian-first-week-start": t(
              "Gregorian · first Saturday",
              "میلادی · اولین شنبه",
            ),
            "gregorian-first-day-of-year": t(
              "Gregorian · first day",
              "میلادی · روز اول",
            ),
          })
          .setValue(profile.weekCalculation ?? "jalali-first-week-start")
          .onChange((value) => {
            profile.weekCalculation = value;
            preview();
          }),
      );
    const example = container.createEl("p", { attr: { dir: "ltr" } });
    preview();
    if (this.editing)
      button(container, t("Cancel", "انصراف"), () => this.edit());
    button(
      container,
      this.editing
        ? t("Save changes", "ذخیره تغییرات")
        : t("Add and activate", "افزودن و فعال‌سازی"),
      () => {
        if (
          !profile.name ||
          !validJournal(profile, now()) ||
          settings.profiles.some(
            (q) =>
              q !== this.editing &&
              (q.name === profile.name ||
                q.folder.toLowerCase() === profile.folder.toLowerCase()),
          )
        ) {
          new Notice(
            t(
              "Choose a unique name, an unused folder pattern and a valid date format.",
              "نام یکتا، الگوی پوشه مجزا و تاریخ معتبر انتخاب کنید.",
            ),
          );
          return;
        }
        const index = this.editing
          ? settings.profiles.indexOf(this.editing)
          : -1;
        if (index >= 0) settings.profiles[index] = { ...profile };
        else settings.active = settings.profiles.push({ ...profile }) - 1;
        this.editing = undefined;
        this.draft = { name: "", folder: "", fa: true };
        save();
      },
    );
  }
}

export class Agenda extends ItemView {
  allDates = false;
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
    const { host: plugin, contentEl: container } = this,
      { index: index, t, config: settings, today: today } = plugin,
      profile = index.profile;
    const num = (s: string | number) => digits(String(s), settings.fa);
    const redraw = () => {
      this.page = 0;
      this.draw();
    };
    container.empty();
    container.classList.add("pt-root");
    container.dir = settings.fa ? "rtl" : "ltr";
    container.createEl("h2", { text: this.getDisplayText() });
    if (!profile) {
      container.createEl("p", {
        text: t(
          "Add a daily folder in Settings → Persian Tasks.",
          "پوشه روزانه را در تنظیمات ← Persian Tasks اضافه کنید.",
        ),
      });
      return;
    }
    if (this.last !== profile) {
      this.last = profile;
      this.tag = "";
      this.page = 0;
    }
    const singleDay = this.day && !this.allDates;
    const day = (singleDay && this.selected) || today;
    const source = plugin.calendar ?? settings;
    const bar = container.createDiv("pt-bar");
    select(
      bar,
      t("Profile", "نمایه"),
      source.profiles.map((task) => task.name),
      profile.name,
      (v) => {
        source.active = source.profiles.findIndex((task) => task.name === v);
        if (plugin.calendar) plugin.syncProfiles(true);
        else void plugin.save();
      },
    );
    if (this.day)
      button(
        bar,
        this.allDates ? t("Day", "روز") : t("All dates", "همه تاریخ‌ها"),
        () => {
          this.allDates = !this.allDates;
          this.byNote = false;
          redraw();
        },
      );
    if (!settings.read)
      button(bar, t("+ Task", "+ کار"), () => plugin.capture(day)).addClass(
        "mod-cta",
      );
    if (index.pending.size)
      container.createEl("small", { text: t("Loading…", "در حال بارگذاری…") });
    if (index.errors.size)
      button(
        container,
        t("Read error · Retry", "خطای خواندن · تلاش مجدد"),
        () => index.reset(profile),
      );
    let rows = Array.from(index.rows.values()).flat();
    if (singleDay) {
      const nav = container.createDiv("pt-bar");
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
      rows = rows.filter((task) => onDay(task, day));
      const done = rows.filter((task) => task.done).length;
      container.createEl("p", {
        text: t("Completed", "انجام‌شده") + " " + num(done + "/" + rows.length),
      });
      container.createEl("progress", {
        attr: { value: String(done), max: String(rows.length || 1) },
      });
    } else {
      const filters = container.createDiv("pt-bar");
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
      const tags = [...new Set(rows.flatMap((task) => task.tags))].sort(),
        all = t("All tags", "همه برچسب‌ها");
      if (!index.pending.size && !tags.includes(this.tag)) this.tag = "";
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
        (task) =>
          (this.status === 2 || task.done === Boolean(this.status)) &&
          (!this.tag || task.tags.includes(this.tag)),
      );
    }
    const end = friday(today),
      bucket = (task: Row) =>
        singleDay
          ? task.done
            ? "completed"
            : "open"
          : this.byNote
            ? task.path
            : group(task, today, end);
    const order = ["open", ...Object.keys(groups)];
    const rank = (task: Row) =>
      this.byNote ? task.path : String(order.indexOf(bucket(task)));
    rows.sort(
      (a, b) =>
        rank(a).localeCompare(rank(b)) ||
        next(a).localeCompare(next(b)) ||
        a.path.localeCompare(b.path) ||
        a.line - b.line,
    );
    const counts = new Map<string, number>();
    for (const task of rows)
      counts.set(bucket(task), (counts.get(bucket(task)) || 0) + 1);
    if (!rows.length && !index.pending.size)
      container.createEl("p", {
        text: t("No matching tasks", "کاری پیدا نشد"),
      });
    const pages = Math.ceil(rows.length / 50);
    this.page = Math.max(0, Math.min(pages - 1, this.page));
    if (pages > 1) {
      const pager = container.createDiv("pt-bar");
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
      section: HTMLElement = container;
    for (const task of rows.slice(this.page * 50, this.page * 50 + 50)) {
      const key = bucket(task);
      if (key !== previous) {
        previous = key;
        const label = this.byNote
          ? key
          : key === "open"
            ? t("Open", "باز")
            : groups[key as keyof typeof groups][Number(settings.fa)];
        const box = container.createEl("details");
        box.open = true;
        box.createEl("summary", {
          text: label + " · " + num(counts.get(key) ?? 0),
        });
        section = box;
      }
      this.row(section, task);
    }
  }

  row(root: HTMLElement, task: Row) {
    const { host: plugin } = this,
      { config: settings, t } = plugin,
      el = root.createDiv("pt-row");
    const check = el.createEl("input", {
      type: "checkbox",
      attr: { "aria-label": task.body || task.path },
    });
    check.checked = task.done;
    check.disabled = settings.read || task.locked;
    check.onchange = async () => {
      check.disabled = true;
      try {
        await plugin.index.change(task);
      } catch {
        plugin.conflict();
        await plugin.index.update(task.file);
      }
      this.draw();
    };
    const body = el.createDiv();
    body.createEl("div", { text: task.body, attr: { dir: "auto" } });
    for (const [icon, value] of [
      ["⏳", task.scheduled],
      ["📅", task.due],
    ])
      if (value && !task.review)
        body.createSpan({
          cls: "pt-chip",
          text: icon + " " + digits(jalali(value), settings.fa),
          attr: { dir: "ltr" },
        });
    if (task.locked)
      body.createEl("small", {
        text: task.review
          ? t("Check dates", "بررسی تاریخ‌ها")
          : t("Edit in source", "ویرایش در یادداشت"),
      });
    button(
      body,
      task.path + " · " + digits(String(task.line + 1), settings.fa),
      async () => {
        if (
          task.file.path !== task.path ||
          plugin.index.profile !== task.profile
        )
          return;
        await plugin.app.workspace
          .getLeaf(false)
          .openFile(task.file, { eState: { line: task.line } });
      },
    ).addClass("pt-source");
  }
}
