// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { type App, TFile, TFolder, type WorkspaceLeaf } from "obsidian";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CALENDAR_PLUGIN_ID, TASKS_PLUGIN_ID } from "../src/constants";
import PersianTasksPlugin, { SidebarView } from "../src/main";
import {
  TaskIndex,
  compareVersions,
  detectTasksApi,
  formatTaskDate,
  mapTasksPriority,
  matchesTaskContent,
  parseNoteTasks,
  parseTask,
  queryTasksForFile,
  resolveTaskProvider,
  stripTaskMetadata,
  toggleTaskRecursiveWithDelegation,
  type TasksApiV1,
  type TasksReadOnlyTask,
} from "../src/services";
import type { Profile, Task } from "../src/types";
import { installObsidianDomHelpers } from "./helpers/dom";

vi.mock("obsidian", () => {
  class MockComponent {
    addChild<T>(child: T): T {
      return child;
    }
    removeChild() {}
    unload() {}
  }
  return {
    TFile: class {},
    TFolder: class {},
    MarkdownView: class {
      file: TFile | null = null;
    },
    Component: MockComponent,
    ButtonComponent: class {
      buttonEl = document.createElement("button");
      constructor(parent: HTMLElement) {
        parent.append(this.buttonEl);
      }
      setButtonText(label: string) {
        this.buttonEl.textContent = label;
        return this;
      }
      setCta() {
        return this;
      }
      setDestructive() {
        return this;
      }
      onClick(cb: () => void) {
        this.buttonEl.addEventListener("click", cb);
        return this;
      }
    },
    Modal: class {},
    Notice: class {},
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
    prepareFuzzySearch: () => () => null,
  };
});

const day = "2026-12-25"; // Friday, 4 Dey 1405
const dailyPath = "Daily/1405-10-04.md";
const testProfile: Profile = {
  name: "Daily",
  folder: "Daily",
  fa: true,
  format: "jYYYY-jMM-jDD",
};

type FakeTasksPluginConfig = {
  version?: string;
  enabled?: boolean;
  apiV1?: TasksApiV1;
};

type FakeCalendarConfig = {
  profiles: { id: string; name: string; notes: { dailyNotesPath: string } }[];
  activeId: string;
  format?: string;
};

function createTestEnv(opts: {
  content?: string;
  listItems?: {
    task?: string;
    parent?: number;
    position: { start: { line: number } };
  }[];
  profile?: Profile;
  path?: string;
  tasks?: FakeTasksPluginConfig;
  calendar?: FakeCalendarConfig;
}) {
  const profile = opts.profile ?? testProfile;
  const path = opts.path ?? dailyPath;
  let currentContent = opts.content ?? "- [ ] Task A\n- [ ] Task B";
  const listItems = opts.listItems ?? [
    { task: " ", parent: -1, position: { start: { line: 0 } } },
    { task: " ", parent: -1, position: { start: { line: 1 } } },
  ];

  const file = Object.assign(new TFile(), { path });
  const folder = Object.assign(new TFolder(), {
    name: profile.folder,
    path: profile.folder,
    children: [file],
  });
  const root = Object.assign(new TFolder(), {
    name: "",
    path: "",
    children: [folder],
  });

  const enabledPlugins = new Set<string>();
  const pluginMap = new Map<string, unknown>();

  if (opts.tasks) {
    const enabled = opts.tasks.enabled !== false;
    if (enabled) enabledPlugins.add(TASKS_PLUGIN_ID);
    pluginMap.set(TASKS_PLUGIN_ID, {
      manifest: opts.tasks.version
        ? { version: opts.tasks.version }
        : undefined,
      apiV1: opts.tasks.apiV1,
    });
  }

  if (opts.calendar) {
    enabledPlugins.add(CALENDAR_PLUGIN_ID);
    pluginMap.set(CALENDAR_PLUGIN_ID, {
      api: {
        getNoteSettings: () => ({
          dailyNoteFormat: opts.calendar?.format ?? "jYYYY-jMM-jDD",
          weekCalculation: "jalali-first-week-start",
          activeProfile: { id: opts.calendar?.activeId },
          profiles: opts.calendar?.profiles,
        }),
      },
    });
  }

  const vault = {
    getRoot: () => root,
    getAbstractFileByPath: (p: string) => (p === path ? file : null),
    read: vi.fn(async () => currentContent),
    process: vi.fn(
      async (_f: TFile, cb: (source: string) => string): Promise<string> => {
        const next = cb(currentContent);
        currentContent = next;
        return next;
      },
    ),
  };

  const app = {
    vault,
    metadataCache: {
      getFileCache: () => ({ listItems }),
    },
    plugins: {
      enabledPlugins,
      getPlugin: (id: string) => pluginMap.get(id) ?? null,
    },
  } as unknown as App;

  const setTasksPlugin = (cfg?: FakeTasksPluginConfig) => {
    pluginMap.delete(TASKS_PLUGIN_ID);
    enabledPlugins.delete(TASKS_PLUGIN_ID);
    if (cfg) {
      if (cfg.enabled !== false) enabledPlugins.add(TASKS_PLUGIN_ID);
      pluginMap.set(TASKS_PLUGIN_ID, {
        manifest: cfg.version ? { version: cfg.version } : undefined,
        apiV1: cfg.apiV1,
      });
    }
  };

  const index = new TaskIndex(app);
  index.profile = profile;

  return {
    app,
    index,
    file,
    vault,
    setTasksPlugin,
    getContent: () => currentContent,
    setContent: (next: string) => {
      currentContent = next;
    },
  };
}

function makeReadOnlyTask(
  overrides: Partial<TasksReadOnlyTask> & {
    path: string;
    lineNumber: number;
    originalMarkdown: string;
  },
): TasksReadOnlyTask {
  return Object.freeze({
    description: "",
    status: Object.freeze({
      symbol: " ",
      name: "Todo",
      type: "TODO",
      nextStatusSymbol: "x",
    }),
    priority: "3",
    tags: Object.freeze([]),
    dependsOn: Object.freeze([]),
    ...overrides,
  });
}

describe("capability detection and version gating", () => {
  beforeEach(() => {
    installObsidianDomHelpers();
  });

  it("compares semver strings accurately", () => {
    expect(compareVersions("8.8.0", "8.7.0")).toBeGreaterThan(0);
    expect(compareVersions("8.7.0", "8.7.0")).toBe(0);
    expect(compareVersions("8.6.9", "8.7.0")).toBeLessThan(0);
    expect(compareVersions("7.2.0", "7.2.0")).toBe(0);
    expect(compareVersions("7.1.9", "7.2.0")).toBeLessThan(0);
    expect(compareVersions("invalid", "7.2.0")).toBeUndefined();
  });

  it("maps Obsidian Tasks priority codes and formats dates safely", () => {
    expect(mapTasksPriority("0")).toBe("highest");
    expect(mapTasksPriority("1")).toBe("high");
    expect(mapTasksPriority("2")).toBe("medium");
    expect(mapTasksPriority("3")).toBeUndefined();
    expect(mapTasksPriority("4")).toBe("low");
    expect(mapTasksPriority("5")).toBe("lowest");

    expect(
      formatTaskDate({ isValid: () => true, format: () => "2026-12-25" }),
    ).toBe("2026-12-25");
    expect(
      formatTaskDate({ isValid: () => false, format: () => "Invalid date" }),
    ).toBeUndefined();
    expect(formatTaskDate("2026-12-25T00:00:00Z")).toBe("2026-12-25");
    expect(formatTaskDate(null)).toBeUndefined();
  });

  it("handles missing, disabled, outdated, partial, and full Tasks APIs", () => {
    // Missing
    const missing = createTestEnv({});
    expect(detectTasksApi(missing.app).capabilities).toEqual({
      installed: false,
      compatible: false,
      canQueryTasks: false,
      canToggleTask: false,
    });
    expect(resolveTaskProvider(missing.app).kind).toBe("native");

    // Disabled even though plugin instance exists
    const disabled = createTestEnv({
      tasks: {
        version: "8.8.0",
        enabled: false,
        apiV1: {
          executeToggleTaskDoneCommand: (l) => l,
          queryTasks: () => [],
        },
      },
    });
    expect(detectTasksApi(disabled.app).capabilities.installed).toBe(false);
    expect(resolveTaskProvider(disabled.app).kind).toBe("native");

    // Outdated (< 7.2.0)
    const outdated = createTestEnv({
      tasks: {
        version: "7.1.0",
        apiV1: {
          executeToggleTaskDoneCommand: (l) => l,
        },
      },
    });
    expect(detectTasksApi(outdated.app).capabilities).toEqual({
      installed: true,
      compatible: false,
      version: "7.1.0",
      canQueryTasks: false,
      canToggleTask: false,
    });
    expect(resolveTaskProvider(outdated.app).kind).toBe("native");

    // Partial compatibility (7.2.0 - 8.6.x): toggle only, no queryTasks
    const partial = createTestEnv({
      tasks: {
        version: "8.6.0",
        apiV1: {
          executeToggleTaskDoneCommand: (l) => l,
        },
      },
    });
    expect(detectTasksApi(partial.app).capabilities).toEqual({
      installed: true,
      compatible: true,
      version: "8.6.0",
      canQueryTasks: false,
      canToggleTask: true,
    });
    expect(resolveTaskProvider(partial.app).kind).toBe("obsidian-tasks");

    // Full compatibility (>= 8.7.0)
    const full = createTestEnv({
      tasks: {
        version: "8.8.0",
        apiV1: {
          executeToggleTaskDoneCommand: (l) => l,
          queryTasks: () => [],
        },
      },
    });
    expect(detectTasksApi(full.app).capabilities).toEqual({
      installed: true,
      compatible: true,
      version: "8.8.0",
      canQueryTasks: true,
      canToggleTask: true,
    });
  });

  it("handles missing or malformed apiV1 objects safely", () => {
    const noApi = createTestEnv({ tasks: { version: "8.8.0" } });
    expect(detectTasksApi(noApi.app).capabilities.compatible).toBe(false);

    const throwingQuery = createTestEnv({
      tasks: {
        version: "8.8.0",
        apiV1: {
          queryTasks: () => {
            throw new Error("query error");
          },
        },
      },
    });
    expect(queryTasksForFile(throwingQuery.app, dailyPath)).toBeUndefined();
  });
});

describe("four plugin configurations", () => {
  beforeEach(() => {
    installObsidianDomHelpers();
  });

  it("1. Persian Tasks alone (standalone native mode)", async () => {
    const md = "- [ ] Buy milk ⏫\n- [/] Custom status ignored standalone";
    const env = createTestEnv({ content: md });
    await env.index.update(env.file);
    const rows = env.index.rows.get(dailyPath) ?? [];
    expect(rows).toHaveLength(1);
    expect(rows[0].provider).toBe("native");
    expect(rows[0].priority).toBe("high");
    expect(rows[0].displayBody).toBe("Buy milk");

    await env.index.toggle(rows[0]);
    expect(env.getContent()).toBe(
      "- [x] Buy milk ⏫\n- [/] Custom status ignored standalone",
    );
  });

  it("2. Persian Tasks with Persian Calendar only", () => {
    const env = createTestEnv({
      calendar: {
        activeId: "cal-1",
        profiles: [
          { id: "cal-1", name: "Work", notes: { dailyNotesPath: "Daily" } },
        ],
      },
    });
    const plugin = new PersianTasksPlugin(env.app, {} as never);
    plugin.config.followCalendar = true;
    plugin.today = day;
    plugin.syncProfiles(true);
    expect(plugin.calendar?.profiles[0].name).toBe("Work");
    expect(plugin.index.getTasksCapabilities().compatible).toBe(false);
  });

  it("3. Persian Tasks with Obsidian Tasks only", async () => {
    const md = "- [ ] Review PR #work 📅 2026-12-25";
    const toggleFn = vi.fn(
      (line: string) => `${line.replace("[ ]", "[x]")} ✅ 2026-12-25`,
    );
    const queryFn = vi.fn(() => [
      makeReadOnlyTask({
        path: dailyPath,
        lineNumber: 0,
        originalMarkdown: md,
        priority: "1",
        due: "2026-12-25",
        tags: ["#work"],
      }),
    ]);

    const env = createTestEnv({
      content: md,
      listItems: [{ task: " ", parent: -1, position: { start: { line: 0 } } }],
      tasks: {
        version: "8.8.0",
        apiV1: { executeToggleTaskDoneCommand: toggleFn, queryTasks: queryFn },
      },
    });
    await env.index.update(env.file);
    const rows = env.index.rows.get(dailyPath) ?? [];
    expect(rows).toHaveLength(1);
    expect(rows[0].provider).toBe("obsidian-tasks");
    expect(rows[0].priority).toBe("high");
    expect(rows[0].tasksMeta?.dates?.due).toBe("2026-12-25");

    await env.index.toggle(rows[0]);
    expect(toggleFn).toHaveBeenCalledWith(md, dailyPath);
    expect(env.getContent()).toBe(
      "- [x] Review PR #work 📅 2026-12-25 ✅ 2026-12-25",
    );
  });

  it("4. Persian Tasks with both Persian Calendar and Obsidian Tasks", async () => {
    const md = "- [ ] Sync sprint 📅 2026-12-25";
    const env = createTestEnv({
      content: md,
      listItems: [{ task: " ", parent: -1, position: { start: { line: 0 } } }],
      calendar: {
        activeId: "cal-1",
        profiles: [
          { id: "cal-1", name: "Team", notes: { dailyNotesPath: "Daily" } },
        ],
      },
      tasks: {
        version: "8.8.0",
        apiV1: {
          executeToggleTaskDoneCommand: (line) =>
            `${line.replace("[ ]", "[x]")} ✅ 2026-12-25`,
          queryTasks: () => [
            makeReadOnlyTask({
              path: dailyPath,
              lineNumber: 0,
              originalMarkdown: md,
              priority: "0",
            }),
          ],
        },
      },
    });

    const plugin = new PersianTasksPlugin(env.app, {} as never);
    plugin.today = day;
    plugin.config.followCalendar = true;
    plugin.syncProfiles(true);
    expect(plugin.calendar?.profiles[0].name).toBe("Team");

    await plugin.index.update(env.file);
    const row = plugin.index.rows.get(dailyPath)?.[0];
    expect(row?.priority).toBe("highest");
    expect(row?.provider).toBe("obsidian-tasks");
  });
});

describe("global filter, global query, cold cache, and stale cache guarantees", () => {
  it("always sends ignore global query and filters strictly by exact path", () => {
    const queryFn = vi.fn(() => [
      makeReadOnlyTask({
        path: dailyPath,
        lineNumber: 0,
        originalMarkdown: "- [ ] Exact match",
      }),
      makeReadOnlyTask({
        path: `Archive/${dailyPath}`,
        lineNumber: 0,
        originalMarkdown: "- [ ] Wrong file substring match",
      }),
    ]);

    const env = createTestEnv({
      tasks: { version: "8.8.0", apiV1: { queryTasks: queryFn } },
    });
    const results = queryTasksForFile(env.app, dailyPath);
    expect(queryFn).toHaveBeenCalledWith(
      `ignore global query\npath includes ${dailyPath}`,
      dailyPath,
    );
    expect(results).toHaveLength(1);
    expect(results?.[0].originalMarkdown).toBe("- [ ] Exact match");
  });

  it("never hides ordinary Markdown tasks excluded by Global Filter or cold cache", async () => {
    const md = [
      "- [ ] Filtered task #task 🔺",
      "- [ ] Ordinary task without global filter 🔼",
      "  Continued description",
    ].join("\n");
    const env = createTestEnv({
      content: md,
      listItems: [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: " ", parent: -1, position: { start: { line: 1 } } },
      ],
      tasks: {
        version: "8.8.0",
        apiV1: {
          // Simulates Global Filter omitting line 1 (or cold cache returning []).
          queryTasks: () => [
            makeReadOnlyTask({
              path: dailyPath,
              lineNumber: 0,
              originalMarkdown: "- [ ] Filtered task #task 🔺",
              priority: "0",
            }),
          ],
        },
      },
    });

    await env.index.update(env.file);
    const rows = env.index.rows.get(dailyPath) ?? [];
    expect(rows).toHaveLength(2);
    expect(rows[0].priority).toBe("highest");
    expect(rows[0].displayBody).toBe("Filtered task #task");
    expect(rows[1].priority).toBe("medium");
    expect(rows[1].displayBody).toBe("Ordinary task without global filter");
    expect(rows[1].description).toBe("Continued description");
  });

  it("ignores stale ReadOnlyTask metadata when originalMarkdown differs from live line", () => {
    const md = "- [ ] Edited live text";
    const enrichments = new Map([
      [
        0,
        {
          priority: "highest" as const,
          originalMarkdown: "- [ ] Old cached text 🔺",
          status: {
            symbol: " ",
            name: "Todo",
            type: "TODO" as const,
            nextStatusSymbol: "x",
          },
        },
      ],
    ]);
    const tasks = parseNoteTasks(
      md,
      [{ task: " ", parent: -1, position: { start: { line: 0 } } }],
      day,
      enrichments,
    );
    expect(tasks).toHaveLength(1);
    expect(tasks[0].priority).toBeUndefined();
    expect(tasks[0].provider).toBe("native");
  });
});

describe("plugin enable/disable lifecycle", () => {
  it("re-indexes when Obsidian Tasks is enabled or disabled and rejects mid-write changes", async () => {
    const md = "- [ ] Work item\n- [/] In progress item";
    const env = createTestEnv({
      content: md,
      listItems: [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: "/", parent: -1, position: { start: { line: 1 } } },
      ],
    });
    const plugin = new PersianTasksPlugin(env.app, {} as never);
    plugin.index = env.index;
    plugin.config.profiles = [testProfile];
    plugin.config.followCalendar = false;
    plugin.syncProfiles(true);

    // Initially standalone: only `[ ]` line is parsed.
    await plugin.index.update(env.file);
    expect(plugin.index.rows.get(dailyPath)).toHaveLength(1);

    // Enable Obsidian Tasks dynamically.
    const resetSpy = vi.spyOn(plugin.index, "reset");
    env.setTasksPlugin({
      version: "8.8.0",
      apiV1: {
        executeToggleTaskDoneCommand: (l) => l.replace("[ ]", "[x]"),
        queryTasks: () => [
          makeReadOnlyTask({
            path: dailyPath,
            lineNumber: 1,
            originalMarkdown: "- [/] In progress item",
            status: {
              symbol: "/",
              name: "In Progress",
              type: "IN_PROGRESS",
              nextStatusSymbol: "x",
            },
          }),
        ],
      },
    });
    plugin.syncProfiles();
    expect(resetSpy).toHaveBeenCalledOnce();

    await plugin.index.update(env.file);
    expect(plugin.index.rows.get(dailyPath)).toHaveLength(2);
    expect(plugin.index.rows.get(dailyPath)?.[1].status?.type).toBe(
      "IN_PROGRESS",
    );

    // Disabling Tasks during vault.process aborts atomically.
    const row = plugin.index.rows.get(dailyPath)?.[0];
    if (!row) throw new Error("Missing row");
    env.vault.process.mockImplementationOnce(async (_f, cb) => {
      env.setTasksPlugin(undefined);
      return cb(md);
    });
    await expect(plugin.index.toggle(row)).rejects.toThrow("Conflict");
  });
});

describe("safe recursive completion, custom statuses, and recurring tasks", () => {
  it("keeps recurring parent description and children attached when recurrenceOnNextLine is true", () => {
    const md = [
      "- [ ] Weekly review 🔁 every week 📅 2026-12-25",
      "  Review key notes",
      "  - [ ] Child A 🔁 every week 📅 2026-12-25",
      "  - [x] Already done child",
    ].join("\n");
    const tasks = parseNoteTasks(
      md,
      [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: " ", parent: 0, position: { start: { line: 2 } } },
        { task: "x", parent: 0, position: { start: { line: 3 } } },
      ],
      day,
    );

    const toggled: string[] = [];
    const next = toggleTaskRecursiveWithDelegation(
      md,
      md,
      tasks[0],
      tasks,
      (line) => {
        toggled.push(line);
        if (line.includes("Weekly review")) {
          return [
            "- [x] Weekly review 🔁 every week 📅 2026-12-25 ✅ 2026-12-25",
            "- [ ] Weekly review 🔁 every week 📅 2027-01-01",
          ].join("\n");
        }
        return [
          "  - [x] Child A 🔁 every week 📅 2026-12-25 ✅ 2026-12-25",
          "  - [ ] Child A 🔁 every week 📅 2027-01-01",
        ].join("\n");
      },
    );

    // Already-completed child was NEVER toggled.
    expect(toggled).toHaveLength(2);
    expect(toggled.some((l) => l.includes("Already done child"))).toBe(false);

    // Generated parent occurrence sits cleanly after the entire subtree.
    expect(next).toBe(
      [
        "- [x] Weekly review 🔁 every week 📅 2026-12-25 ✅ 2026-12-25",
        "  Review key notes",
        "  - [x] Child A 🔁 every week 📅 2026-12-25 ✅ 2026-12-25",
        "  - [ ] Child A 🔁 every week 📅 2027-01-01",
        "  - [x] Already done child",
        "- [ ] Weekly review 🔁 every week 📅 2027-01-01",
      ].join("\n"),
    );
  });

  it("places generated occurrence before completed parent when recurrenceOnNextLine is false", () => {
    const md = [
      "- [ ] Standup 🔁 every day 📅 2026-12-25",
      "  Check blockers",
      "  - [ ] Share status",
    ].join("\n");
    const tasks = parseNoteTasks(
      md,
      [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: " ", parent: 0, position: { start: { line: 2 } } },
      ],
      day,
    );

    const next = toggleTaskRecursiveWithDelegation(
      md,
      md,
      tasks[0],
      tasks,
      (line) => {
        if (line.includes("Standup")) {
          return [
            "- [ ] Standup 🔁 every day 📅 2026-12-26",
            "- [x] Standup 🔁 every day 📅 2026-12-25 ✅ 2026-12-25",
          ].join("\n");
        }
        return line.replace("[ ]", "[x]");
      },
    );

    expect(next).toBe(
      [
        "- [ ] Standup 🔁 every day 📅 2026-12-26",
        "- [x] Standup 🔁 every day 📅 2026-12-25 ✅ 2026-12-25",
        "  Check blockers",
        "  - [x] Share status",
      ].join("\n"),
    );
  });

  it("does not recursively complete descendants when a custom status transitions to IN_PROGRESS", () => {
    const md = ["- [ ] Parent", "  - [ ] Child"].join("\n");
    const enrichments = new Map([
      [
        0,
        {
          status: {
            symbol: " ",
            name: "Todo",
            type: "TODO" as const,
            nextStatusSymbol: "/",
          },
        },
      ],
      [
        1,
        {
          status: {
            symbol: "/",
            name: "In Progress",
            type: "IN_PROGRESS" as const,
            nextStatusSymbol: "x",
          },
        },
      ],
    ]);
    const tasks = parseNoteTasks(
      md,
      [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: " ", parent: 0, position: { start: { line: 1 } } },
      ],
      day,
      enrichments,
    );

    const calls: string[] = [];
    const next = toggleTaskRecursiveWithDelegation(
      md,
      md,
      tasks[0],
      tasks,
      (line) => {
        calls.push(line);
        return line.replace("[ ]", "[/]");
      },
    );

    expect(calls).toEqual(["- [ ] Parent"]);
    expect(next).toBe(["- [/] Parent", "  - [ ] Child"].join("\n"));
  });

  it("skips CANCELLED and DONE descendants during recursive parent completion", () => {
    const md = [
      "- [ ] Parent",
      "  - [-] Cancelled child",
      "  - [x] Done child",
      "  - [/] In progress child",
    ].join("\n");
    const enrichments = new Map([
      [
        0,
        {
          status: {
            symbol: " ",
            name: "Todo",
            type: "TODO" as const,
            nextStatusSymbol: "x",
          },
        },
      ],
      [
        1,
        {
          status: {
            symbol: "-",
            name: "Cancelled",
            type: "CANCELLED" as const,
            nextStatusSymbol: " ",
          },
        },
      ],
      [
        2,
        {
          status: {
            symbol: "x",
            name: "Done",
            type: "DONE" as const,
            nextStatusSymbol: " ",
          },
        },
      ],
      [
        3,
        {
          status: {
            symbol: "/",
            name: "In Progress",
            type: "IN_PROGRESS" as const,
            nextStatusSymbol: "x",
          },
        },
      ],
    ]);
    const tasks = parseNoteTasks(
      md,
      [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: "-", parent: 0, position: { start: { line: 1 } } },
        { task: "x", parent: 0, position: { start: { line: 2 } } },
        { task: "/", parent: 0, position: { start: { line: 3 } } },
      ],
      day,
      enrichments,
    );

    const toggledLines: string[] = [];
    const next = toggleTaskRecursiveWithDelegation(
      md,
      md,
      tasks[0],
      tasks,
      (line) => {
        toggledLines.push(line);
        return line.replace(/\[.\]/, "[x]");
      },
    );

    expect(toggledLines).toEqual(["- [ ] Parent", "  - [/] In progress child"]);
    expect(next).toBe(
      [
        "- [x] Parent",
        "  - [-] Cancelled child",
        "  - [x] Done child",
        "  - [x] In progress child",
      ].join("\n"),
    );
  });

  it("handles onCompletion delete safely and preserves CRLF line endings", () => {
    // Leaf deletion succeeds cleanly.
    const leafMd = "- [ ] Ephemeral 🏁 delete\r\n- [ ] Keep me";
    const leafTasks = parseNoteTasks(
      leafMd,
      [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: " ", parent: -1, position: { start: { line: 1 } } },
      ],
      day,
    );
    expect(
      toggleTaskRecursiveWithDelegation(
        leafMd,
        leafMd,
        leafTasks[0],
        leafTasks,
        () => "",
      ),
    ).toBe("- [ ] Keep me");

    // Parent deletion with child aborts instead of orphaning children.
    const parentMd = "- [ ] Ephemeral 🏁 delete\n  - [ ] Child";
    const parentTasks = parseNoteTasks(
      parentMd,
      [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: " ", parent: 0, position: { start: { line: 1 } } },
      ],
      day,
    );
    expect(() =>
      toggleTaskRecursiveWithDelegation(
        parentMd,
        parentMd,
        parentTasks[0],
        parentTasks,
        () => "",
      ),
    ).toThrow(/Cannot delete/);

    // CRLF preserved across normal toggle.
    const crlfMd = "- [ ] One\r\n- [ ] Two";
    const crlfTasks = parseNoteTasks(
      crlfMd,
      [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: " ", parent: -1, position: { start: { line: 1 } } },
      ],
      day,
    );
    expect(
      toggleTaskRecursiveWithDelegation(
        crlfMd,
        crlfMd,
        crlfTasks[0],
        crlfTasks,
        (l) => l.replace("[ ]", "[x]"),
      ),
    ).toBe("- [x] One\r\n- [ ] Two");
  });

  it("rejects stale snapshots and malformed delegate results atomically", () => {
    const task: Task = {
      line: 0,
      note: day,
      body: "Original",
      displayBody: "Original",
      offset: 3,
      done: false,
      tags: [],
    };
    expect(() =>
      toggleTaskRecursiveWithDelegation(
        "- [ ] Modified externally",
        "- [ ] Original",
        task,
        [task],
        (l) => l,
      ),
    ).toThrow("Conflict");
  });

  it("skips NON_TASK entries reported by Obsidian Tasks", () => {
    const md = "- [b] Decorative note";
    const tasks = parseNoteTasks(
      md,
      [{ task: "b", parent: -1, position: { start: { line: 0 } } }],
      day,
      new Map([
        [
          0,
          {
            originalMarkdown: md,
            status: {
              symbol: "b",
              name: "Bookmark",
              type: "NON_TASK",
              nextStatusSymbol: "b",
            },
          },
        ],
      ]),
    );
    expect(tasks).toHaveLength(0);
  });
});

describe("priority checkbox outline UI, RTL/LTR, themes, and narrow layout CSS", () => {
  beforeEach(() => {
    installObsidianDomHelpers();
  });

  it("renders localized priority checkbox tooltips in Persian RTL and English LTR including completed tasks", async () => {
    const md = [
      "- [ ] تسک فوری 🔺",
      "- [x] تسک انجام‌شده با اولویت بالا ⏫",
      "- [ ] تسک عادی",
    ].join("\n");
    const env = createTestEnv({
      content: md,
      listItems: [
        { task: " ", parent: -1, position: { start: { line: 0 } } },
        { task: "x", parent: -1, position: { start: { line: 1 } } },
        { task: " ", parent: -1, position: { start: { line: 2 } } },
      ],
    });
    await env.index.update(env.file);

    const host = new PersianTasksPlugin(env.app, {} as never);
    host.index = env.index;
    host.today = day;
    host.config.profiles = [testProfile];
    host.config.fa = true;
    host.applyLocale();

    const view = new SidebarView({} as WorkspaceLeaf, host);
    await view.onOpen();

    expect(view.contentEl.dir).toBe("rtl");
    const checks = Array.from(
      view.contentEl.querySelectorAll<HTMLInputElement>(".pt-check__input"),
    );
    expect(checks[0].getAttribute("aria-description")).toBe("بالاترین اولویت");
    expect(checks[0].getAttribute("title")).toBe("بالاترین اولویت");
    // Normal task has no priority attribute or tooltip
    expect(checks[1].getAttribute("aria-description")).toBeNull();
    // Completed high-priority task keeps data-priority on checkbox and row
    expect(checks[2].checked).toBe(true);
    expect(checks[2].closest(".pt-check")?.getAttribute("data-priority")).toBe(
      "high",
    );
    expect(checks[2].closest(".pt-row")?.getAttribute("data-priority")).toBe(
      "high",
    );
    expect(checks[2].getAttribute("aria-description")).toBe("اولویت بالا");

    // Switch to LTR English
    host.config.fa = false;
    host.applyLocale();
    view.draw();
    expect(view.contentEl.dir).toBe("ltr");
    const ltrChecks = Array.from(
      view.contentEl.querySelectorAll<HTMLInputElement>(".pt-check__input"),
    );
    expect(ltrChecks[0].getAttribute("aria-description")).toBe(
      "Highest priority",
    );
    expect(ltrChecks[2].getAttribute("aria-description")).toBe("High priority");

    await view.onClose();
  });

  it("uses a custom circular checkbox component with integrated priority borders and no external ring", () => {
    const taskListCss = readFileSync(
      resolve("src/styles/sections/task-list.css"),
      "utf8",
    );
    const responsiveCss = readFileSync(
      resolve("src/styles/sections/responsive.css"),
      "utf8",
    );
    const toolbarCss = readFileSync(
      resolve("src/styles/sections/toolbar.css"),
      "utf8",
    );
    const emptyStateCss = readFileSync(
      resolve("src/styles/sections/empty-state.css"),
      "utf8",
    );

    // Exact semantic variable mappings on the custom checkbox component
    expect(taskListCss).toContain("--pt-priority-color: var(--color-red)");
    expect(taskListCss).toContain("--pt-priority-color: var(--color-orange)");
    expect(taskListCss).toContain("--pt-priority-color: var(--color-yellow)");
    expect(taskListCss).toContain("--pt-priority-color: var(--color-blue)");
    expect(taskListCss).toContain("--pt-priority-color: var(--color-cyan)");

    // No leading priority border, title tint, priority background, or external box-shadow ring
    expect(taskListCss).not.toContain("border-inline-start-color");
    expect(taskListCss).not.toMatch(/\.pt-check[^{]*\{[^}]*box-shadow/);
    expect(taskListCss).not.toMatch(
      /\.pt-row--priority-[a-z]+.*\.pt-row__text/,
    );
    expect(taskListCss).not.toMatch(
      /\.pt-row--priority-[a-z]+[^{]*\{[^}]*background/,
    );

    // Custom circular checkbox integrates priority color directly into border + checked fill
    expect(taskListCss).toContain(".pt-check[data-priority]");
    expect(taskListCss).toContain(
      "--pt-check-border-color: var(--pt-priority-color)",
    );
    expect(taskListCss).toContain("border-radius: 50%");
    expect(taskListCss).toContain(
      ".pt-check__input:focus-visible + .pt-check__box",
    );
    expect(taskListCss).toContain(".pt-check__input:checked + .pt-check__box");
    expect(taskListCss).toContain("box-sizing: border-box");
    expect(taskListCss).toContain("aspect-ratio: 1 / 1");
    expect(taskListCss).toContain("flex-shrink: 0");
    expect(taskListCss).toContain('input[type="checkbox"].pt-check__input');
    expect(taskListCss).toContain("width: var(--pt-check-size);");
    expect(taskListCss).toContain("height: var(--pt-check-size);");

    // Loading bar and spinner styles are completely removed
    expect(toolbarCss).not.toContain(".pt-loading-bar");
    expect(emptyStateCss).not.toContain("pt-empty__icon--spin");
    expect(emptyStateCss).not.toContain("@keyframes pt-spin");

    // Narrow sidebar container queries remain intact
    expect(responsiveCss).toContain("@container pt-view (max-width: 280px)");
    expect(responsiveCss).toContain("@container pt-view (max-width: 220px)");
  });
});

describe("metadata hiding and clean sidebar presentation", () => {
  beforeEach(() => {
    installObsidianDomHelpers();
  });

  it("strips all recognized Obsidian Tasks metadata while keeping ordinary emojis, dates, code, and links", () => {
    expect(
      stripTaskMetadata(
        "Ship launch 🚀 2026-12-25 🔺 📅 2026-12-25 ⏳ 2026-12-24 🛫 2026-12-20 ➕ 2026-12-19 ✅ 2026-12-26 ❌ 2026-12-27 🔁 every week 🆔 task-1 ⛔ dep-a, dep-b 🏁 delete #work",
      ),
    ).toBe("Ship launch 🚀 2026-12-25 #work");

    // Ordinary emojis (including standalone signifier glyphs without Tasks values) are preserved.
    expect(stripTaskMetadata("All checks ✅ passed on 2026-12-25")).toBe(
      "All checks ✅ passed on 2026-12-25",
    );
    expect(stripTaskMetadata("Fix 🔁 icon in toolbar")).toBe(
      "Fix 🔁 icon in toolbar",
    );
    expect(stripTaskMetadata("Finish race 🏁 today")).toBe(
      "Finish race 🏁 today",
    );
    expect(stripTaskMetadata("Check 📅 calendar app")).toBe(
      "Check 📅 calendar app",
    );
    expect(stripTaskMetadata("On completion flag 🏁 keep")).toBe(
      "On completion flag",
    );

    // Inline code, wikilinks, and Markdown links remain untouched.
    expect(
      stripTaskMetadata(
        "Document `📅 2026-12-25` and `🔺` with [[Note ⏫]] and [Docs](https://example.com) 🔼",
      ),
    ).toBe(
      "Document `📅 2026-12-25` and `🔺` with [[Note ⏫]] and [Docs](https://example.com)",
    );
  });

  it("hides metadata across parent, nested, completed, incomplete, and searched tasks while preserving Markdown on disk", async () => {
    const md = [
      "- [ ] Parent task 🚀 ⏫ 📅 2026-12-25 🔁 every week 🆔 p1",
      "  Parent details with 2026-12-25",
      "  - [ ] Nested task 🔼 ⏳ 2026-12-26 ⛔ p1 🏁 keep",
      "- [x] Finished task 🎉 🔺 ✅ 2026-12-25 ❌ 2026-12-25 ➕ 2026-12-20",
      "- [ ] 📅 2026-12-25 🆔 meta-only",
    ].join("\n");
    const listItems = [
      { task: " ", parent: -1, position: { start: { line: 0 } } },
      { task: " ", parent: 0, position: { start: { line: 2 } } },
      { task: "x", parent: -1, position: { start: { line: 3 } } },
      { task: " ", parent: -1, position: { start: { line: 4 } } },
    ];
    const toggleFn = vi.fn((line: string) =>
      line.includes("Parent task")
        ? [
            `${line.replace("[ ]", "[x]")} ✅ 2026-12-25`,
            "- [ ] Parent task 🚀 ⏫ 📅 2027-01-01 🔁 every week 🆔 p1",
          ].join("\n")
        : `${line.replace("[ ]", "[x]")} ✅ 2026-12-25`,
    );

    const env = createTestEnv({
      content: md,
      listItems,
      tasks: {
        version: "8.8.0",
        apiV1: {
          executeToggleTaskDoneCommand: toggleFn,
          queryTasks: () => [
            makeReadOnlyTask({
              path: dailyPath,
              lineNumber: 0,
              originalMarkdown: md.split("\n")[0],
              description: "Parent task 🚀",
              priority: "1",
              due: "2026-12-25",
              recurrenceRule: "every week",
              id: "p1",
            }),
            makeReadOnlyTask({
              path: dailyPath,
              lineNumber: 2,
              originalMarkdown: md.split("\n")[2],
              description: "Nested task",
              priority: "2",
              scheduled: "2026-12-26",
              dependsOn: ["p1"],
              onCompletion: "keep",
            }),
            makeReadOnlyTask({
              path: dailyPath,
              lineNumber: 3,
              originalMarkdown: md.split("\n")[3],
              description: "Finished task 🎉",
              priority: "0",
              status: {
                symbol: "x",
                name: "Done",
                type: "DONE",
                nextStatusSymbol: " ",
              },
              done: "2026-12-25",
              cancelled: "2026-12-25",
              created: "2026-12-20",
            }),
            makeReadOnlyTask({
              path: dailyPath,
              lineNumber: 4,
              originalMarkdown: md.split("\n")[4],
              description: "",
              due: "2026-12-25",
              id: "meta-only",
            }),
          ],
        },
      },
    });
    await env.index.update(env.file);

    const host = new PersianTasksPlugin(env.app, {} as never);
    host.index = env.index;
    host.today = day;
    host.config.profiles = [testProfile];
    host.config.fa = false;
    host.applyLocale();

    const view = new SidebarView({} as WorkspaceLeaf, host);
    await view.onOpen();

    // Visible task titles exclude all metadata while preserving ordinary emojis.
    const titles = Array.from(
      view.contentEl.querySelectorAll(".pt-row__text"),
    ).map((el) => el.textContent);
    expect(titles).toEqual([
      "Parent task 🚀",
      "Nested task",
      "",
      "Finished task 🎉",
    ]);

    // Description preserves ordinary dates.
    expect(
      view.contentEl.querySelector(".pt-row__desc")?.textContent,
    ).toContain("Parent details with 2026-12-25");

    // Priority checkbox outlines remain active even though priority emojis are hidden.
    const rows = Array.from(view.contentEl.querySelectorAll(".pt-row"));
    expect(rows[0].getAttribute("data-priority")).toBe("high");
    expect(rows[1].getAttribute("data-priority")).toBe("medium");
    expect(rows[3].getAttribute("data-priority")).toBe("highest");

    // Metadata-only task aria-label falls back to path instead of leaking raw metadata.
    const checks = Array.from(
      view.contentEl.querySelectorAll<HTMLInputElement>(".pt-check__input"),
    );
    expect(checks[2].getAttribute("aria-label")).toBe(dailyPath);

    // Search matches visible titles and descriptions, never hidden metadata.
    const parsedRows = env.index.rows.get(dailyPath) ?? [];
    expect(matchesTaskContent(parsedRows[0], "Parent task")).toBe(true);
    expect(matchesTaskContent(parsedRows[0], "🚀")).toBe(true);
    expect(matchesTaskContent(parsedRows[0], "every week")).toBe(false);
    expect(matchesTaskContent(parsedRows[0], "p1")).toBe(false);
    expect(matchesTaskContent(parsedRows[0], "2026-12-25")).toBe(true); // present in description
    expect(matchesTaskContent(parsedRows[1], "2026-12-26")).toBe(false);
    expect(matchesTaskContent(parsedRows[1], "keep")).toBe(false);
    expect(matchesTaskContent(parsedRows[3], "meta-only")).toBe(false);

    // Original Markdown remains completely intact until toggled, and toggling delegates cleanly.
    expect(env.getContent()).toBe(md);
    await env.index.toggle(parsedRows[0]);
    expect(toggleFn).toHaveBeenCalledTimes(2);
    expect(env.getContent()).toContain(
      "- [x] Parent task 🚀 ⏫ 📅 2026-12-25 🔁 every week 🆔 p1 ✅ 2026-12-25",
    );
    expect(env.getContent()).toContain(
      "- [ ] Parent task 🚀 ⏫ 📅 2027-01-01 🔁 every week 🆔 p1",
    );

    await view.onClose();
  });

  it("search ignores hidden metadata in standalone mode too", () => {
    const standalone = parseTask(
      "- [ ] Prepare deck 🔺 📅 2026-12-30 🔁 every month 🆔 deck-99 ⛔ prep-1 🏁 delete #slides",
      0,
      day,
    );
    if (!standalone) throw new Error("Expected parsed task");
    expect(standalone.displayBody).toBe("Prepare deck #slides");
    expect(standalone.priority).toBe("highest");
    expect(matchesTaskContent(standalone, "Prepare deck")).toBe(true);
    expect(matchesTaskContent(standalone, "slides")).toBe(true);
    expect(matchesTaskContent(standalone, "2026-12-30")).toBe(false);
    expect(matchesTaskContent(standalone, "every month")).toBe(false);
    expect(matchesTaskContent(standalone, "deck-99")).toBe(false);
    expect(matchesTaskContent(standalone, "prep-1")).toBe(false);
    expect(matchesTaskContent(standalone, "delete")).toBe(false);
    expect(matchesTaskContent(standalone, "🔺")).toBe(false);
  });
});

describe("silent updates, Persian terminology, custom checkbox markup, and docs", () => {
  beforeEach(() => {
    installObsidianDomHelpers();
  });

  it("never renders indexing messages, spinners, or loading bars while pending", async () => {
    const env = createTestEnv({
      content: "- [ ] Visible task",
      listItems: [{ task: " ", parent: -1, position: { start: { line: 0 } } }],
    });
    await env.index.update(env.file);
    env.index.pending.set(dailyPath, Symbol("in-flight"));

    const host = new PersianTasksPlugin(env.app, {} as never);
    host.index = env.index;
    host.today = day;
    host.config.profiles = [testProfile];
    host.config.fa = true;
    host.applyLocale();

    const view = new SidebarView({} as WorkspaceLeaf, host);
    await view.onOpen();

    expect(view.contentEl.querySelector(".pt-loading-bar")).toBeNull();
    expect(view.contentEl.querySelector(".pt-empty__icon--spin")).toBeNull();
    expect(view.contentEl.textContent).not.toContain("در حال پروفایل‌سازی");
    expect(view.contentEl.textContent).not.toContain("Indexing");
    expect(view.contentEl.querySelector(".pt-row__text")?.textContent).toBe(
      "Visible task",
    );

    // Custom checkbox does not use Obsidian's default checkbox class.
    const input =
      view.contentEl.querySelector<HTMLInputElement>(".pt-check__input");
    expect(input).not.toBeNull();
    expect(input?.classList.contains("task-list-item-checkbox")).toBe(false);
    expect(view.contentEl.querySelector(".pt-check__mark")).not.toBeNull();

    await view.onClose();
  });

  it("uses consistent Persian task terminology while preserving 'کار' for Work", () => {
    const fa = JSON.parse(
      readFileSync(resolve("src/languages/local/fa.json"), "utf8"),
    ) as Record<string, Record<string, string>>;
    const en = JSON.parse(
      readFileSync(resolve("src/languages/local/en.json"), "utf8"),
    ) as Record<string, Record<string, string>>;

    expect(fa.empty.loading).toBeUndefined();
    expect(fa.plugin.name).toBe("تسک‌های فارسی");
    expect(fa.view.refresh).toBeUndefined();
    expect(en.nav.goToToday).toBe("Go to today");
    expect(fa.nav.goToToday).toBe("رفتن به امروز");
    expect(fa.toolbar.search).toBe("جستجوی تسک‌ها");
    expect(fa.task.collapseSubtasks).toBe("بستن زیرتسک‌ها");
    expect(fa.task.expandSubtasks).toBe("باز کردن زیرتسک‌ها");
    expect(fa.empty.noMatchesTitle).toBe("تسکی پیدا نشد");
    expect(fa.empty.noTasksDayTitle).toBe("تسکی برای این روز نیست");
    expect(fa.settings.namePlaceholder).toContain("کار");

    const checkNoTaskKar = (node: unknown, path: string) => {
      if (typeof node === "string") {
        if (
          path === "settings.namePlaceholder" ||
          path === "links.website" ||
          path === "links.channel"
        ) {
          return;
        }
        expect(node, path).not.toMatch(/کار/);
        return;
      }
      if (node && typeof node === "object") {
        for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
          checkNoTaskKar(v, path ? `${path}.${k}` : k);
        }
      }
    };
    checkNoTaskKar(fa, "");
  });

  it("keeps bilingual README files in sync with language switcher and key sections", () => {
    const enReadme = readFileSync(resolve("README.md"), "utf8");
    const faReadme = readFileSync(resolve("README.fa.md"), "utf8");
    const switcher = "[**English**](README.md) / [**فارسی**](README.fa.md)";

    expect(enReadme).toContain(switcher);
    expect(faReadme).toContain(switcher);
    expect(enReadme).toContain("7.2.0");
    expect(enReadme).toContain("8.7.0");
    expect(faReadme).toContain("7.2.0");
    expect(faReadme).toContain("8.7.0");
    expect(faReadme).toContain("تسک‌های فارسی");
  });
});
