// @vitest-environment jsdom
import { it, expect, vi } from "vitest";
import { TFile, TFolder, type App, type WorkspaceLeaf } from "obsidian";
import { Index } from "../src/vault";
import Tasks, { Agenda } from "../src/main";
vi.mock("obsidian", () => ({
  TFile: class {},
  TFolder: class {},
  Plugin: class {},
  PluginSettingTab: class {},
  ItemView: class {
    contentEl = document.createElement("div");
  },
}));
const day = "2025-03-21",
  path = "Daily/" + day + ".md",
  p = { folder: "Daily", name: "Daily", fa: false };
function setup() {
  const file = Object.assign(new TFile(), { path });
  const lines = Array.from({ length: 51 }, (_, i) => "- [ ] Task " + i);
  const content = lines.join("\n");
  const item = (line: number) => ({ task: " ", position: { start: { line } } });
  const vault = {
    getAbstractFileByPath: () => file,
    read: vi.fn(async () => content),
    process: vi.fn(async (_: TFile, cb: (s: string) => string) => cb(content)),
    create: vi.fn(),
  };
  const app = {
    vault,
    metadataCache: {
      getFileCache: () => ({
        listItems: [item(0), ...lines.map((_, n) => item(n))],
      }),
    },
  } as unknown as App;
  const index = new Index(app, () => {});
  index.profile = p;
  return { index, file, vault, content, app };
}
it("drops in-flight reads on profile switch and rename", async () => {
  const { index, file } = setup();
  const first = index.update(file);
  index.reset();
  await first;
  expect(index.rows.size).toBe(0);
  index.profile = p;
  const second = index.update(file);
  index.drop(path);
  await second;
  expect(index.rows.size).toBe(0);
});
it("checks permissions again inside process and refuses creation races", async () => {
  const { index, file, vault, content } = setup();
  await index.update(file);
  const row = index.rows.get(path)?.[0];
  if (!row) throw Error();
  vault.process.mockImplementationOnce(async (_, cb) => {
    index.readonlyMode = true;
    return cb(content);
  });
  await expect(index.change(row)).rejects.toThrow();
  index.readonlyMode = false;
  await expect(index.add(p, day, "x", null)).rejects.toThrow();
  expect(vault.create).not.toHaveBeenCalled();
  await index.add(p, day, "ok", file);
  expect(await vault.process.mock.results[1].value).toBe(
    content + "\n- [ ] ok\n",
  );
});
it("renders two pages, RTL, and the day progress", async () => {
  function create(
    this: HTMLElement,
    tag: string,
    opts: {
      text?: string;
      cls?: string;
      attr?: Record<string, string>;
      type?: string;
    } = {},
  ) {
    const el = document.createElement(tag);
    el.textContent = opts.text ?? "";
    el.className = opts.cls ?? "";
    for (const [k, v] of Object.entries(opts.attr ?? {})) el.setAttribute(k, v);
    if (opts.type) el.setAttribute("type", opts.type);
    this.append(el);
    return el;
  }
  Object.assign(HTMLElement.prototype, {
    createEl: create,
    createSpan: function (this: HTMLElement, o: object) {
      return create.call(this, "span", o);
    },
    createDiv: function (this: HTMLElement, cls: string) {
      return create.call(this, "div", { cls });
    },
    empty: function (this: HTMLElement) {
      this.replaceChildren();
    },
    addClass: function (this: HTMLElement, c: string) {
      this.classList.add(c);
    },
  });
  const { app, index, file, vault } = setup();
  await index.update(file);
  const host = new Tasks(app, {} as never);
  host.index = index;
  host.today = day;
  host.config.fa = false;
  host.config.profiles = [p];
  const view = new Agenda({} as WorkspaceLeaf, host, false);
  view.draw();
  const r = view.contentEl;
  expect(r.querySelectorAll(".pt-row")).toHaveLength(50);
  Array.from(r.querySelectorAll("button"))
    .find((b) => b.textContent === "Next")
    ?.click();
  expect(r.querySelectorAll(".pt-row")).toHaveLength(1);
  vault.read.mockResolvedValueOnce("- [ ] a\n- [x] b");
  await index.update(file);
  host.config.fa = true;
  const sidebar = new Agenda({} as WorkspaceLeaf, host, true);
  document.body.append(sidebar.contentEl);
  vault.process.mockImplementationOnce(async (_, cb) => cb("- [ ] a\n- [x] b"));
  sidebar.draw();
  expect(sidebar.contentEl.dir).toBe("rtl");
  expect(sidebar.contentEl.querySelector("progress")?.position).toBe(0.5);
  host.config.fa = false;
  sidebar.selected = "2024-01-01";
  sidebar.draw();
  expect(sidebar.contentEl.querySelector(".pt-row")).toBeNull();
  Array.from(sidebar.contentEl.querySelectorAll("button"))
    .find((b) => b.textContent === "All dates")
    ?.click();
  expect(sidebar.contentEl.querySelectorAll(".pt-row")).toHaveLength(1);
  sidebar.contentEl
    .querySelector<HTMLInputElement>("input[type=checkbox]")
    ?.click();
  await vi.waitFor(() => expect(vault.process).toHaveBeenCalledOnce());
  expect(await vault.process.mock.results[0].value).toContain("- [x] a");
  sidebar.contentEl.remove();
});

it("indexes only matching nested folders and creates a missing month on capture", async () => {
  const { index, file, vault } = setup();
  const profile = { ...p, folder: "Daily/[YYYY]/[MM]", format: "DD" };
  file.path = "Daily/2025/03/21.md";
  const folder = (name: string, children: unknown[]) =>
    Object.assign(new TFolder(), { name, children });
  const year = folder("2025", [folder("03", [file])]);
  const createFolder = vi.fn(async () => {});
  Object.assign(vault, {
    getRoot: () =>
      folder("", [folder("Daily", [year]), folder("Other", [year])]),
    getFolderByPath: () => null,
    createFolder,
    getAbstractFileByPath: () => null,
  });
  index.reset(profile);
  await vi.waitFor(() => expect(index.rows.has(file.path)).toBe(true));
  expect(vault.read).toHaveBeenCalledTimes(1);
  await index.add(profile, "2025-04-01", "New", null);
  expect(createFolder).toHaveBeenCalledWith("Daily/2025/04");
  expect(vault.create).toHaveBeenCalledWith(
    "Daily/2025/04/01.md",
    "- [ ] New\n",
  );
});

it("follows Calendar without persisting profiles and rejects stale writes", async () => {
  const { app, file, vault } = setup();
  Object.assign(vault, { getRoot: () => ({ children: [] }) });
  const host = new Tasks(app, {} as never);
  Object.assign(host, { app });
  host.index = new Index(
    app,
    () => {},
    () => host.syncProfiles(),
  );
  host.config.profiles = [p];
  host.syncProfiles(true);
  expect(host.index.profile).toBe(p);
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
  const row = host.index.rows.get(path)?.[0];
  if (!row) throw Error();
  vault.process.mockImplementationOnce(async (_, cb) => {
    data.activeProfile.id = "1";
    return cb(row.snapshot);
  });
  await expect(host.index.change(row)).rejects.toThrow("Conflict");
  expect(host.index.profile?.folder).toBe("Home");
  host.config.followCalendar = false;
  host.syncProfiles();
  expect(host.index.profile).toBe(p);
  expect(host.config.profiles).toEqual([p]);
});
