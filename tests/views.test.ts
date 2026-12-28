// @vitest-environment jsdom
import {
  type App,
  TFile,
  TFolder,
  type ViewStateResult,
  type WorkspaceLeaf,
} from "obsidian";
import { beforeEach, expect, it, vi } from "vitest";
import {
  LEGACY_DASHBOARD_VIEW_TYPE,
  SIDEBAR_VIEW_TYPE,
} from "../src/constants";
import PersianTasksPlugin, { SidebarView } from "../src/main";
import { CommandRegistry, TaskIndex } from "../src/services";
import { normalizeSidebarState } from "../src/templates/SidebarView/state";
import type { Profile } from "../src/types";
import { installObsidianDomHelpers } from "./helpers/dom";

const mockState = vi.hoisted(() => ({
  confirmResult: true,
  notices: [] as string[],
  apiVersionOk: true,
}));

vi.mock("obsidian", () => {
  class MockMarkdownView {
    file: TFile | null = null;
  }
  class MockComponent {
    addChild<T>(child: T): T {
      return child;
    }
    removeChild() {}
    unload() {}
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
    setDestructive() {
      this.buttonEl.classList.add("mod-warning");
      return this;
    }
    onClick(cb: () => void) {
      this.buttonEl.addEventListener("click", cb);
      return this;
    }
  }
  return {
    TFile: class {},
    TFolder: class {},
    MarkdownView: MockMarkdownView,
    Component: MockComponent,
    ButtonComponent,
    Modal: class {
      modalEl = document.createElement("div");
      contentEl = document.createElement("div");
      setTitle() {}
      open() {
        (this as unknown as { onOpen?: () => void }).onOpen?.();
        const buttons = Array.from(this.contentEl.querySelectorAll("button"));
        const target = mockState.confirmResult ? buttons[1] : buttons[0];
        target?.click();
      }
      close() {
        (this as unknown as { onClose?: () => void }).onClose?.();
      }
    },
    Notice: class {
      constructor(message: string) {
        mockState.notices.push(message);
      }
    },
    Plugin: class {
      app: App;
      constructor(app: App) {
        this.app = app;
      }
    },
    PluginSettingTab: class {},
    AbstractInputSuggest: class {},
    ItemView: class extends MockComponent {
      contentEl = document.createElement("div");
      async setState() {}
    },
    MarkdownRenderer: {
      render: vi.fn(async (_app: App, markdown: string, el: HTMLElement) => {
        el.textContent = markdown;
      }),
    },
    setIcon: (el: HTMLElement, name: string) => {
      el.setAttribute("data-icon", name);
    },
    setTooltip: (el: HTMLElement, text: string) => {
      el.setAttribute("title", text);
    },
    requireApiVersion: () => mockState.apiVersionOk,
    prepareFuzzySearch: () => () => null,
  };
});

const day = "2026-12-25"; // Friday, 4 Dey 1405
const jalaliProfile: Profile = {
  folder: "Daily",
  name: "Jalali",
  fa: true,
  format: "jYYYY-jMM-jDD",
};
const gregorianProfile: Profile = {
  folder: "Journal/[YYYY]/[MM]",
  name: "Gregorian",
  fa: false,
  format: "YYYY-MM-DD",
};

function setup(
  profile: Profile = jalaliProfile,
  path = "Daily/1405-10-04.md",
  content = "- [ ] Call printer 🔺\n- [x] Done",
  listItems = [
    { task: " ", parent: -1, position: { start: { line: 0 } } },
    { task: "x", parent: -1, position: { start: { line: 1 } } },
  ],
) {
  const file = Object.assign(new TFile(), { path });
  const leaf = {
    openFile: vi.fn(async () => {}),
    setViewState: vi.fn(async () => {}),
  };
  const vault = {
    getRoot: () => Object.assign(new TFolder(), { name: "", children: [] }),
    getAbstractFileByPath: vi.fn((p: string) => (p === path ? file : null)),
    read: vi.fn(async () => content),
    process: vi.fn(async (_: TFile, cb: (s: string) => string) => cb(content)),
    createFolder: vi.fn(async () => {}),
    create: vi.fn(async (p: string) => Object.assign(new TFile(), { path: p })),
  };
  const workspace = {
    requestSaveLayout: vi.fn(),
    getLeavesOfType: vi.fn(() => []),
    detachLeavesOfType: vi.fn(),
    revealLeaf: vi.fn(async () => {}),
    setActiveLeaf: vi.fn(),
    getRightLeaf: vi.fn(() => leaf),
    getLeaf: vi.fn(() => leaf),
    getMostRecentLeaf: vi.fn(() => leaf),
    getActiveViewOfType: vi.fn(() => null),
  };
  const app = {
    vault,
    workspace,
    metadataCache: {
      getFileCache: () => ({ listItems }),
    },
  } as unknown as App;
  const index = new TaskIndex(app);
  index.profile = profile;
  return { index, file, vault, workspace, leaf, content, app };
}

beforeEach(() => {
  installObsidianDomHelpers();
  mockState.confirmResult = true;
  mockState.notices = [];
  mockState.apiVersionOk = true;
});

it("registers only the sidebar command", () => {
  const registered: { id: string }[] = [];
  const plugin = {
    addCommand: vi.fn((cmd: { id: string }) => registered.push(cmd)),
    removeCommand: vi.fn(),
  };
  const registry = new CommandRegistry(plugin as never, {
    openSidebar: () => {},
  });
  registry.init();
  expect(registered.map((c) => c.id)).toEqual(["day"]);
  registry.destroy();
  expect(plugin.removeCommand).toHaveBeenCalledWith("day");

  // Skips removeCommand on older Obsidian API versions without throwing.
  mockState.apiVersionOk = false;
  plugin.removeCommand.mockClear();
  registry.init();
  registry.destroy();
  expect(plugin.removeCommand).not.toHaveBeenCalled();
});

it("normalizes persisted sidebar state safely", () => {
  expect(normalizeSidebarState(null)).toEqual({
    selected: "",
    search: "",
    searchOpen: false,
    collapsed: [],
    collapsedTasks: [],
  });
  expect(
    normalizeSidebarState({
      selected: "2026-12-25",
      search: "report",
      searchOpen: false,
      collapsed: ["open", 42],
      collapsedTasks: ["Daily/1405-10-04.md:0", null],
    }),
  ).toEqual({
    selected: "2026-12-25",
    search: "report",
    searchOpen: true,
    collapsed: ["open"],
    collapsedTasks: ["Daily/1405-10-04.md:0"],
  });
  expect(
    normalizeSidebarState({ selected: "not-a-date", search: 123 }).selected,
  ).toBe("");
});

it("activates strictly in the right sidebar, avoids duplicates, and detaches legacy dashboard leaves", async () => {
  const { app, workspace, leaf } = setup();
  const host = new PersianTasksPlugin(app, {} as never);

  await host.activateSidebar();
  expect(workspace.getRightLeaf).toHaveBeenCalledWith(false);
  expect(leaf.setViewState).toHaveBeenCalledWith({
    type: SIDEBAR_VIEW_TYPE,
    active: true,
  });
  expect(workspace.getLeaf).not.toHaveBeenCalled();

  const existing = { id: "existing-sidebar" };
  workspace.getLeavesOfType.mockReturnValueOnce([existing] as never);
  await host.activateSidebar();
  expect(workspace.revealLeaf).toHaveBeenCalledWith(existing);
  expect(workspace.getRightLeaf).toHaveBeenCalledTimes(1);

  host.onunload();
  expect(workspace.detachLeavesOfType).not.toHaveBeenCalledWith(
    SIDEBAR_VIEW_TYPE,
  );
  expect(workspace.detachLeavesOfType).toHaveBeenCalledWith(
    LEGACY_DASHBOARD_VIEW_TYPE,
  );
});

it("renders checkbox-only priority indicators without arrow icons and hides Obsidian Tasks metadata", async () => {
  const md = [
    "- [ ] Highest 🔺",
    "- [ ] High ⏫",
    "- [ ] Medium 🔼",
    "- [ ] Low 🔽",
    "- [ ] Lowest ⏬",
    "- [ ] Normal 📅 2026-12-25 ⏳ 2026-12-26 🔁 daily",
  ].join("\n");
  const listItems = [0, 1, 2, 3, 4, 5].map((line) => ({
    task: " ",
    parent: -1,
    position: { start: { line } },
  }));
  const { app, index, file } = setup(
    jalaliProfile,
    "Daily/1405-10-04.md",
    md,
    listItems,
  );
  await index.update(file);

  const host = new PersianTasksPlugin(app, {} as never);
  host.index = index;
  host.today = day;
  host.config.fa = false;
  host.config.profiles = [jalaliProfile];
  host.applyLocale();

  const view = new SidebarView({} as WorkspaceLeaf, host);
  await view.onOpen();
  const root = view.contentEl;

  // Arrow icons are completely removed
  expect(root.querySelector(".pt-priority")).toBeNull();
  expect(root.querySelector('[data-icon="chevrons-up"]')).toBeNull();
  expect(root.querySelector('[data-icon="equal"]')).toBeNull();
  expect(root.querySelector('[data-icon="chevrons-down"]')).toBeNull();

  // All five semantic priority classes are applied with accessible labels on checkboxes
  const rows = root.querySelectorAll(".pt-row");
  const checks = root.querySelectorAll<HTMLInputElement>(
    'input[type="checkbox"]',
  );
  expect(rows[0].classList.contains("pt-row--priority-highest")).toBe(true);
  expect(checks[0].getAttribute("aria-description")).toBe("Highest priority");
  expect(checks[0].getAttribute("title")).toBe("Highest priority");
  expect(rows[1].classList.contains("pt-row--priority-high")).toBe(true);
  expect(rows[2].classList.contains("pt-row--priority-medium")).toBe(true);
  expect(rows[3].classList.contains("pt-row--priority-low")).toBe(true);
  expect(rows[4].classList.contains("pt-row--priority-lowest")).toBe(true);
  // Normal task retains default appearance with no priority class or label
  expect(rows[5].getAttribute("data-priority")).toBeNull();
  expect(checks[5].getAttribute("aria-description")).toBeNull();

  // Priority emojis and recognized Obsidian Tasks metadata are hidden from rendered text
  const texts = Array.from(root.querySelectorAll(".pt-row__text")).map(
    (el) => el.textContent,
  );
  expect(texts).toEqual([
    "Highest",
    "High",
    "Medium",
    "Low",
    "Lowest",
    "Normal",
  ]);
  expect(root.querySelector(".pt-chip")).toBeNull();
  const normalCheck = root.querySelectorAll<HTMLInputElement>(
    'input[type="checkbox"]',
  )[5];
  expect(normalCheck.disabled).toBe(false);

  await view.onClose();
});

it("supports independent collapsible parent tasks, preserves state across refresh, and completes collapsed descendants", async () => {
  const md = [
    "- [ ] Parent",
    "  Parent note",
    "  - [ ] Child",
    "    - [ ] Grandchild",
    "- [ ] Leaf",
  ].join("\n");
  const listItems = [
    { task: " ", parent: -1, position: { start: { line: 0 } } },
    { task: " ", parent: 0, position: { start: { line: 2 } } },
    { task: " ", parent: 2, position: { start: { line: 3 } } },
    { task: " ", parent: -1, position: { start: { line: 4 } } },
  ];
  const { app, index, file, vault } = setup(
    jalaliProfile,
    "Daily/1405-10-04.md",
    md,
    listItems,
  );
  await index.update(file);

  const host = new PersianTasksPlugin(app, {} as never);
  host.index = index;
  host.today = day;
  host.config.fa = true;
  host.config.profiles = [jalaliProfile];
  host.applyLocale();

  const view = new SidebarView({} as WorkspaceLeaf, host);
  await view.onOpen();
  const root = view.contentEl;

  // RTL chevron direction uses chevron-left when collapsed/base
  const collapseBtns =
    root.querySelectorAll<HTMLButtonElement>(".pt-row__collapse");
  // Collapse chevron is positioned at inline-end (last element after checkbox & content)
  expect(collapseBtns).toHaveLength(2);
  expect(collapseBtns[0].getAttribute("data-icon")).toBe("chevron-left");
  expect(collapseBtns[0].parentElement?.lastElementChild).toBe(collapseBtns[0]);
  expect(
    collapseBtns[0].previousElementSibling?.classList.contains(
      "pt-row__content",
    ),
  ).toBe(true);

  // Collapse Child independently
  collapseBtns[1].click();
  expect(collapseBtns[1].getAttribute("aria-expanded")).toBe("false");
  expect(collapseBtns[0].getAttribute("aria-expanded")).toBe("true");
  expect(view.getState().collapsedTasks).toEqual(["Daily/1405-10-04.md:2"]);

  // Collapse Parent — description remains visible, descendants hidden, completion unchanged
  collapseBtns[0].click();
  expect(collapseBtns[0].getAttribute("aria-expanded")).toBe("false");
  expect(
    root.querySelector<HTMLElement>(".pt-task-children-wrap")?.hidden,
  ).toBe(true);
  expect(root.querySelector(".pt-row__desc")?.textContent).toBe("Parent note");

  const parentCheckbox = root.querySelector<HTMLInputElement>(
    '[data-task-key="Daily/1405-10-04.md:0"] input[type="checkbox"]',
  );
  if (!parentCheckbox) throw Error();
  expect(parentCheckbox.checked).toBe(false);

  // Re-render preserves collapse state
  view.draw();
  expect(
    root.querySelector<HTMLElement>(".pt-task-children-wrap")?.hidden,
  ).toBe(true);

  // Completing collapsed parent recursively completes ALL collapsed descendants atomically
  parentCheckbox.checked = true;
  parentCheckbox.dispatchEvent(new Event("change"));
  await vi.waitFor(() => expect(vault.process).toHaveBeenCalledOnce());
  expect(await vault.process.mock.results[0].value).toBe(
    [
      "- [x] Parent",
      "  Parent note",
      "  - [x] Child",
      "    - [x] Grandchild",
      "- [ ] Leaf",
    ].join("\n"),
  );

  await view.onClose();
});

it("removes status filter tabs and task menus while preserving Open/Completed headers and descriptions", async () => {
  const md = [
    "- [x] تست",
    "  - [ ] تست",
    "- [x] خسته ام",
    "  توضیحات تسک",
    "- [x] چرا اینطوری کار میکنم؟",
    "  - [x] تست",
    "- [ ] تسک باز",
  ].join("\n");
  const listItems = [
    { task: "x", parent: -1, position: { start: { line: 0 } } },
    { task: " ", parent: 0, position: { start: { line: 1 } } },
    { task: "x", parent: -1, position: { start: { line: 2 } } },
    { task: "x", parent: -1, position: { start: { line: 4 } } },
    { task: "x", parent: 4, position: { start: { line: 5 } } },
    { task: " ", parent: -1, position: { start: { line: 6 } } },
  ];
  const { app, index, file } = setup(
    jalaliProfile,
    "Daily/1405-10-04.md",
    md,
    listItems,
  );
  await index.update(file);

  const host = new PersianTasksPlugin(app, {} as never);
  host.index = index;
  host.today = day;
  host.config.fa = true;
  host.config.profiles = [jalaliProfile, gregorianProfile];
  host.applyLocale();

  const view = new SidebarView({} as WorkspaceLeaf, host);
  await view.onOpen();
  const root = view.contentEl;

  expect(root.dir).toBe("rtl");
  expect(root.querySelector(".pt-date-header")?.textContent).toBe(
    "جمعه، ۴ دی ۱۴۰۵",
  );
  expect(root.querySelector(".pt-status-bar")).toBeNull();
  expect(root.querySelector(".pt-segmented")).toBeNull();
  expect(root.querySelector(".pt-row__more")).toBeNull();
  expect(root.querySelector(".pt-row__actions")).toBeNull();
  expect(root.querySelector('[data-icon="settings"]')).toBeNull();
  expect(root.querySelector('[data-icon="plus"]')).toBeNull();
  expect(root.querySelector('.pt-datebar [data-icon="calendar"]')).toBeNull();
  expect(root.querySelector(".pt-date-input")).toBeNull();
  expect(root.querySelector(".pt-datebar__tool")).toBeNull();
  expect(root.querySelector('[data-icon="target"]')).toBeNull();

  // Single-row datebar contains strictly previous button, date header, and next button
  const datebarChildren = Array.from(
    root.querySelector(".pt-datebar")?.children ?? [],
  );
  expect(datebarChildren).toHaveLength(3);
  expect(datebarChildren[0].classList.contains("pt-datebar__prev")).toBe(true);
  expect(datebarChildren[0].getAttribute("data-icon")).toBe("chevron-right");
  expect(datebarChildren[1].classList.contains("pt-date-header")).toBe(true);
  expect(datebarChildren[2].classList.contains("pt-datebar__next")).toBe(true);
  expect(datebarChildren[2].getAttribute("data-icon")).toBe("chevron-left");

  // Topbar actions replace refresh with an icon-only Go to Today button in the same slot
  const actionChildren = Array.from(
    root.querySelector(".pt-topbar__actions")?.children ?? [],
  );
  expect(actionChildren).toHaveLength(2);
  expect(root.querySelector(".pt-refresh-btn")).toBeNull();
  expect(root.querySelector('[data-icon="refresh-cw"]')).toBeNull();
  const todayBtn = actionChildren[1] as HTMLButtonElement;
  expect(todayBtn.classList.contains("pt-today-btn")).toBe(true);
  expect(todayBtn.getAttribute("data-icon")).toBe("locate-fixed");
  expect(todayBtn.textContent).toBe("");
  expect(todayBtn.getAttribute("aria-label")).toBe("رفتن به امروز");
  expect(todayBtn.getAttribute("title")).toBe("رفتن به امروز");

  // Today's date header is highlighted with the primary state class
  const dateHeaderEl = root.querySelector<HTMLButtonElement>(".pt-date-header");
  expect(dateHeaderEl?.classList.contains("is-today")).toBe(true);
  expect(dateHeaderEl?.getAttribute("aria-current")).toBe("date");

  // Switching locale updates the Go to Today tooltip and accessible label
  host.config.fa = false;
  host.applyLocale();
  view.draw();
  expect(todayBtn.getAttribute("aria-label")).toBe("Go to today");
  expect(todayBtn.getAttribute("title")).toBe("Go to today");
  host.config.fa = true;
  host.applyLocale();
  view.draw();
  expect(todayBtn.getAttribute("aria-label")).toBe("رفتن به امروز");
  expect(todayBtn.getAttribute("title")).toBe("رفتن به امروز");

  // Navigate away from today and back using the Go to Today button without changing profile
  const activeProfileBefore = host.index.profile;
  (datebarChildren[0] as HTMLButtonElement).click();
  (datebarChildren[0] as HTMLButtonElement).click();
  expect(root.querySelector(".pt-date-header")?.textContent).toBe(
    "چهارشنبه، ۲ دی ۱۴۰۵",
  );
  expect(dateHeaderEl?.classList.contains("is-today")).toBe(false);
  expect(dateHeaderEl?.getAttribute("aria-current")).toBeNull();
  todayBtn.click();
  expect(root.querySelector(".pt-date-header")?.textContent).toBe(
    "جمعه، ۴ دی ۱۴۰۵",
  );
  expect(dateHeaderEl?.classList.contains("is-today")).toBe(true);
  expect(dateHeaderEl?.getAttribute("aria-current")).toBe("date");
  expect(view.getState().selected).toBe("");
  expect(host.index.profile).toBe(activeProfileBefore);

  // Previous / next date navigation works and defaults back to today on reopen
  (datebarChildren[0] as HTMLButtonElement).click();
  expect(root.querySelector(".pt-date-header")?.textContent).toBe(
    "پنج\u200cشنبه، ۳ دی ۱۴۰۵",
  );
  (datebarChildren[2] as HTMLButtonElement).click();
  expect(root.querySelector(".pt-date-header")?.textContent).toBe(
    "جمعه، ۴ دی ۱۴۰۵",
  );

  const groups = root.querySelectorAll(".pt-group");
  expect(groups).toHaveLength(2);
  expect(groups[0].querySelector(".pt-group__title")?.textContent).toBe("باز");
  expect(groups[0].querySelector(".pt-group__count")?.textContent).toBe("۱");
  expect(groups[1].querySelector(".pt-group__title")?.textContent).toBe(
    "انجام‌شده",
  );
  expect(groups[1].querySelector(".pt-group__count")?.textContent).toBe("۵");

  const completedRoots = groups[1].querySelectorAll(
    ".pt-group__body > .pt-task-node",
  );
  expect(completedRoots).toHaveLength(3);
  const firstChecks = completedRoots[0].querySelectorAll<HTMLInputElement>(
    'input[type="checkbox"]',
  );
  expect(firstChecks[0].checked).toBe(true);
  expect(firstChecks[1].checked).toBe(false);
  expect(completedRoots[1].querySelector(".pt-row__desc")?.textContent).toBe(
    "توضیحات تسک",
  );

  // Search retains hierarchy & descriptions without showing unrelated siblings
  await view.setState({ search: "توضیحات" }, {} as ViewStateResult);
  expect(root.querySelectorAll(".pt-group")).toHaveLength(1);
  expect(root.querySelectorAll(".pt-row")).toHaveLength(1);

  await view.onClose();
});

it("opens the correct Gregorian daily note while still showing the Jalali header", async () => {
  const gregorianPath = "Journal/2026/12/2026-12-25.md";
  const { app, index, file, leaf } = setup(gregorianProfile, gregorianPath);
  await index.update(file);

  const host = new PersianTasksPlugin(app, {} as never);
  host.index = index;
  host.today = day;
  host.config.fa = true;
  host.config.profiles = [gregorianProfile];
  host.applyLocale();

  const view = new SidebarView({} as WorkspaceLeaf, host);
  await view.onOpen();

  const dateHeader =
    view.contentEl.querySelector<HTMLButtonElement>(".pt-date-header");
  expect(dateHeader?.textContent).toBe("جمعه، ۴ دی ۱۴۰۵");
  expect(
    view.contentEl
      .querySelector(".pt-datebar__prev")
      ?.getAttribute("data-icon"),
  ).toBe("chevron-right");
  expect(
    view.contentEl
      .querySelector(".pt-datebar__next")
      ?.getAttribute("data-icon"),
  ).toBe("chevron-left");
  dateHeader?.click();
  await vi.waitFor(() => expect(leaf.openFile).toHaveBeenCalledOnce());
  expect(leaf.openFile).toHaveBeenCalledWith(file, { active: true });

  await view.onClose();
});

it("prompts before creating a missing daily note", async () => {
  const { app, index, vault, leaf } = setup(gregorianProfile, "other.md");
  const host = new PersianTasksPlugin(app, {} as never);
  host.index = index;
  host.today = day;
  host.config.fa = false;
  host.applyLocale();

  mockState.confirmResult = false;
  await host.openDailyNote(day);
  expect(vault.create).not.toHaveBeenCalled();

  mockState.confirmResult = true;
  await host.openDailyNote(day);
  expect(vault.createFolder).toHaveBeenCalledWith("Journal/2026");
  expect(vault.createFolder).toHaveBeenCalledWith("Journal/2026/12");
  expect(vault.create).toHaveBeenCalledWith(
    "Journal/2026/12/2026-12-25.md",
    "",
  );
  expect(leaf.openFile).toHaveBeenCalledOnce();
});

it("drops in-flight reads on profile switch and rename", async () => {
  const { index, file } = setup();
  const first = index.update(file);
  index.reset();
  await first;
  expect(index.rows.size).toBe(0);

  index.profile = jalaliProfile;
  const second = index.update(file);
  index.drop(file.path);
  await second;
  expect(index.rows.size).toBe(0);
});

it("checks profile ownership inside process and rejects stale writes", async () => {
  const { index, file, vault, content } = setup();
  await index.update(file);
  const row = index.rows.get(file.path)?.[0];
  if (!row) throw Error();

  vault.process.mockImplementationOnce(async (_, cb) => {
    index.profile = undefined;
    return cb(content);
  });
  await expect(index.toggle(row)).rejects.toThrow("Conflict");
});

it("follows Calendar without persisting profiles and rejects stale writes", async () => {
  const { app, file, vault } = setup(
    { name: "Local", folder: "Daily", fa: false },
    "Daily/2026-12-25.md",
  );
  const host = new PersianTasksPlugin(app, {} as never);
  host.index = new TaskIndex(
    app,
    () => {},
    () => host.syncProfiles(),
  );
  const localProfile = { name: "Local", folder: "Daily", fa: false };
  host.config.profiles = [localProfile];
  host.syncProfiles(true);
  expect(host.index.profile).toBe(localProfile);

  const data = {
    dailyNoteFormat: "YYYY-MM-DD",
    weekCalculation: "jalali-first-week-start",
    activeProfile: { id: "2" },
    profiles: ["Home", "Daily"].map((name, i) => ({
      name,
      id: String(i + 1),
      notes: { dailyNotesPath: name },
    })),
  };
  Object.assign(app, {
    plugins: { getPlugin: () => ({ api: { getNoteSettings: () => data } }) },
  });
  host.syncProfiles();
  expect(host.calendar?.profiles).toHaveLength(2);
  expect(host.index.profile?.folder).toBe("Daily");

  await host.index.update(file);
  const row = host.index.rows.get(file.path)?.[0];
  if (!row) throw Error();
  vault.process.mockImplementationOnce(async (_, cb) => {
    data.activeProfile.id = "1";
    return cb(row.snapshot);
  });
  await expect(host.index.toggle(row)).rejects.toThrow("Conflict");
  expect(host.index.profile?.folder).toBe("Home");

  host.config.followCalendar = false;
  host.syncProfiles();
  expect(host.index.profile).toBe(localProfile);
  expect(host.config.profiles).toEqual([localProfile]);
});
