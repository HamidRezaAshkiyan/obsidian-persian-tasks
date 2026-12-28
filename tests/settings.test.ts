// @vitest-environment jsdom
import type { App, PluginManifest } from "obsidian";
import { expect, it, vi } from "vitest";
import PersianTasksPlugin, { SettingsTab } from "../src/main";
import { installObsidianDomHelpers } from "./helpers/dom";

const controls = vi.hoisted(
  () =>
    new Map<
      string,
      {
        value: string;
        change?: (s: string) => void;
        options?: Record<string, string>;
      }
    >(),
);

vi.mock("obsidian", () => {
  class Setting {
    label = "";
    value = "";
    setName(name: string) {
      this.label = name;
      controls.set(name, this);
      return this;
    }
    setClass() {
      return this;
    }
    setDesc() {
      return this;
    }
    setPlaceholder() {
      return this;
    }
    setButtonText() {
      return this;
    }
    setDisabled() {
      return this;
    }
    setIcon() {
      return this;
    }
    setTooltip() {
      return this;
    }
    onClick() {
      return this;
    }
    setValue(value: string) {
      this.value = value;
      return this;
    }
    addOptions(options: Record<string, string>) {
      Object.assign(this, { options });
      return this;
    }
    onChange(change: (s: string) => void) {
      Object.assign(this, { change });
      return this;
    }
    addText(cb: (c: Setting) => void) {
      Object.assign(this, { inputEl: document.createElement("input") });
      cb(this);
      return this;
    }
    addButton(cb: (c: Setting) => void) {
      return this.addText(cb);
    }
    addExtraButton(cb: (c: Setting) => void) {
      return this.addText(cb);
    }
    addToggle(cb: (c: Setting) => void) {
      return this.addText(cb);
    }
    addDropdown(cb: (c: Setting) => void) {
      return this.addText(cb);
    }
  }

  class ButtonComponent {
    buttonEl = document.createElement("button");
    constructor(parent: HTMLElement) {
      this.buttonEl.type = "button";
      parent.append(this.buttonEl);
    }
    setButtonText(label: string) {
      this.buttonEl.textContent = label;
      return this;
    }
    setCta() {
      this.buttonEl.classList.add("mod-cta");
      return this;
    }
    setWarning() {
      this.buttonEl.classList.add("mod-warning");
      return this;
    }
    onClick(cb: () => void) {
      this.buttonEl.addEventListener("click", cb);
      return this;
    }
  }

  return {
    Setting,
    ButtonComponent,
    Modal: class {},
    Notice: class {},
    AbstractInputSuggest: class {},
    Plugin: class {
      app: App;
      constructor(app: App) {
        this.app = app;
      }
    },
    PluginSettingTab: class {},
    ItemView: class {},
    TFile: class {},
    TFolder: class {},
    setIcon: (el: HTMLElement, name: string) => {
      el.setAttribute("data-icon", name);
    },
    setTooltip: (el: HTMLElement, text: string) => {
      el.setAttribute("aria-description", text);
    },
    prepareFuzzySearch: () => () => null,
  };
});

it("renders all settings on a single page without tabs and keeps a path draft across language changes", async () => {
  installObsidianDomHelpers();
  controls.clear();

  const plugin = new PersianTasksPlugin({} as App, {} as PluginManifest);
  const original = { name: "A", folder: "Daily", fa: true };
  plugin.config.profiles = [original];
  plugin.config.fa = false;
  plugin.applyLocale();
  const resetSpy = vi.fn();
  plugin.index.reset = resetSpy;
  const saved = vi.fn(async () => {});
  plugin.saveData = saved;

  const tab = new SettingsTab(plugin);
  const root = document.createElement("div");
  Object.assign(tab, { containerEl: root });

  tab.display();
  expect(root.dir).toBe("ltr");
  expect(root.firstElementChild?.classList.contains("pt-help-banner")).toBe(
    true,
  );
  expect(root.querySelector(".pt-help-banner-title")?.textContent).toBe(
    "For help, bug reports or feedback",
  );
  const enLinks = Array.from(
    root.querySelectorAll<HTMLAnchorElement>(".pt-social-links a"),
  );
  expect(enLinks).toHaveLength(4);
  expect(enLinks.map((a) => a.getAttribute("href"))).toEqual([
    "https://github.com/karfekr/obsidian-persian-tasks",
    "https://karfekr.ir",
    "https://t.me/karfekr",
    "https://t.me/ObsidianFarsi",
  ]);
  expect(enLinks.map((a) => a.getAttribute("data-icon"))).toEqual([
    "github",
    "brain",
    "send",
    "message-circle",
  ]);
  expect(enLinks[0].getAttribute("aria-label")).toBe("Plugin Documentation");
  expect(enLinks[1].getAttribute("aria-label")).toBe("Karfekr Website");
  expect(enLinks[2].getAttribute("aria-label")).toBe(
    "Karfekr Telegram Channel",
  );
  expect(enLinks[3].getAttribute("aria-label")).toBe(
    "Obsidian Farsi Community",
  );
  expect(root.querySelector(".pt-settings-tabs")).toBeNull();
  expect(root.querySelector('[role="group"]')).toBeNull();
  expect(controls.get("Language")?.options?.fa).toBe("Persian");
  expect(controls.get("Daily folder pattern")).toBeDefined();

  tab.edit(original);
  controls.get("Daily folder pattern")?.change?.("Journal/[jYYYY]");

  // Language control and profile editor remain visible together on the same page
  expect(controls.get("Language")).toBeDefined();
  controls.get("Language")?.change?.("fa");
  expect(root.dir).toBe("rtl");
  expect(root.querySelector(".pt-help-banner-title")?.textContent).toBe(
    "برای راهنمایی، گزارش خطا یا بازخورد",
  );
  const faLinks = Array.from(
    root.querySelectorAll<HTMLAnchorElement>(".pt-social-links a"),
  );
  expect(faLinks[0].getAttribute("aria-label")).toBe(
    "مستندات پلاگین و راهنمای استفاده",
  );
  expect(faLinks[1].getAttribute("aria-label")).toBe("وبسایت کارفکر");
  expect(faLinks[2].getAttribute("aria-label")).toBe("کانال تلگرام کارفکر");
  expect(faLinks[3].getAttribute("aria-label")).toBe("جامعه‌ی فارسی ابسیدین");
  expect(root.querySelector(".pt-settings-tabs")).toBeNull();

  // Draft persists immediately after language change on the same page
  expect(controls.get("الگوی پوشه روزانه")?.value).toBe("Journal/[jYYYY]");
  expect(original.folder).toBe("Daily");

  // Save edited profile
  const saveBtn = Array.from(root.querySelectorAll("button")).find(
    (btn) => btn.textContent === "ذخیره تغییرات",
  );
  expect(saveBtn).toBeDefined();
  saveBtn?.click();

  await vi.waitFor(() => expect(saved).toHaveBeenCalledTimes(2));
  expect(saved).toHaveBeenLastCalledWith({
    fa: true,
    active: 0,
    profiles: [{ ...original, folder: "Journal/[jYYYY]" }],
  });
  expect(resetSpy).toHaveBeenLastCalledWith(plugin.config.profiles[0]);
});

it("shows the Calendar-managed banner directly below sync settings without tabs", () => {
  installObsidianDomHelpers();
  controls.clear();

  const data = {
    dailyNoteFormat: "YYYY-MM-DD",
    weekCalculation: "jalali-first-week-start",
    activeProfile: { id: "1" },
    profiles: [{ id: "1", name: "Daily", notes: { dailyNotesPath: "Daily" } }],
  };
  const app = {
    plugins: { getPlugin: () => ({ api: { getNoteSettings: () => data } }) },
  } as unknown as App;

  const plugin = new PersianTasksPlugin(app, {} as PluginManifest);
  plugin.config.fa = false;
  plugin.config.followCalendar = true;
  plugin.applyLocale();

  const tab = new SettingsTab(plugin);
  const root = document.createElement("div");
  Object.assign(tab, { containerEl: root });

  tab.display();
  expect(root.querySelector(".pt-settings-tabs")).toBeNull();
  expect(controls.get("Language")).toBeDefined();
  expect(controls.get("Use Persian Calendar profiles")).toBeDefined();
  expect(root.querySelector(".pt-settings-banner")?.textContent).toBe(
    "Profiles are currently managed by Persian Calendar.",
  );
});

it("updates social link aria-labels on locale change and unsubscribes on hide and unload", () => {
  installObsidianDomHelpers();
  controls.clear();

  const cleanups: Array<() => void> = [];
  const plugin = new PersianTasksPlugin({} as App, {} as PluginManifest);
  plugin.register = (cb: () => void) => {
    cleanups.push(cb);
  };
  plugin.config.fa = false;
  plugin.applyLocale();

  const tab = new SettingsTab(plugin);
  const root = document.createElement("div");
  Object.assign(tab, { containerEl: root });

  tab.display();
  const firstLink = root.querySelector<HTMLAnchorElement>(".pt-social-links a");
  expect(firstLink?.getAttribute("aria-label")).toBe("Plugin Documentation");

  plugin.config.fa = true;
  plugin.applyLocale();
  expect(firstLink?.getAttribute("aria-label")).toBe(
    "مستندات پلاگین و راهنمای استفاده",
  );

  tab.hide();
  plugin.config.fa = false;
  plugin.applyLocale();
  expect(firstLink?.getAttribute("aria-label")).toBe(
    "مستندات پلاگین و راهنمای استفاده",
  );

  // Re-display and verify plugin unload cleanup callback also unsubscribes
  tab.display();
  const secondLink =
    root.querySelector<HTMLAnchorElement>(".pt-social-links a");
  expect(secondLink?.getAttribute("aria-label")).toBe("Plugin Documentation");
  for (const cleanup of cleanups) cleanup();
  plugin.config.fa = true;
  plugin.applyLocale();
  expect(secondLink?.getAttribute("aria-label")).toBe("Plugin Documentation");
});
