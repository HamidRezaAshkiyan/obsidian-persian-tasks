// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import Tasks, { Settings } from "../src/main";
import type { App, PluginManifest } from "obsidian";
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
    setDesc() {
      return this;
    }
    setPlaceholder() {
      return this;
    }
    setButtonText() {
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
      cb(this);
      return this;
    }
    addButton = this.addText;
    addToggle = this.addText;
    addDropdown = this.addText;
  }
  return {
    Setting,
    Plugin: class {},
    PluginSettingTab: class {},
    ItemView: class {},
    TFile: class {},
    TFolder: class {},
  };
});
it("keeps a path draft across language changes and persists the edited profile", async () => {
  const plugin = new Tasks({} as App, {} as PluginManifest);
  const original = { name: "A", folder: "Daily", fa: true };
  plugin.config.profiles = [original];
  plugin.config.fa = false;
  plugin.index.reset = vi.fn();
  const saved = vi.fn(async () => {});
  plugin.saveData = saved;
  const tab = new Settings(plugin);
  const root = document.createElement("div");
  Object.assign(root, {
    empty: () => root.replaceChildren(),
    createEl: (tag: string, opts: { text?: string }) => {
      const el = document.createElement(tag);
      el.textContent = opts?.text ?? "";
      root.append(el);
      return el;
    },
  });
  Object.assign(tab, { containerEl: root });
  tab.edit(original);
  expect(root.dir).toBe("ltr");
  expect(controls.get("Language")?.options?.fa).toBe("Persian");
  controls.get("Daily folder pattern")?.change?.("Journal/[jYYYY]");
  controls.get("Language")?.change?.("fa");
  expect(root.dir).toBe("rtl");
  expect(controls.get("الگوی پوشه روزانه")?.value).toBe("Journal/[jYYYY]");
  expect(original.folder).toBe("Daily");
  root.querySelectorAll("button")[1].click();
  await vi.waitFor(() => expect(saved).toHaveBeenCalledTimes(2));
  expect(saved).toHaveBeenLastCalledWith({
    fa: true,
    read: false,
    active: 0,
    profiles: [{ ...original, folder: "Journal/[jYYYY]" }],
  });
  expect(plugin.index.reset).toHaveBeenLastCalledWith(
    plugin.config.profiles[0],
  );
});
