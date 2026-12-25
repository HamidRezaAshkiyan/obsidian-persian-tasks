import { compilePattern } from "@karfekr/date-engine";
import { TFile, TFolder, type App } from "obsidian";
import {
  append,
  owned,
  parse,
  pathFor,
  toggle,
  type Profile,
  type Task,
} from "./domain";

export type Row = Task & {
  file: TFile;
  path: string;
  snapshot: string;
  profile: Profile;
};

export class Index {
  rows = new Map<string, Row[]>();
  pending = new Map<string, symbol>();
  errors = new Set<string>();
  profile?: Profile;
  readonlyMode = false;
  timer?: number;

  constructor(
    public app: App,
    public render: () => void,
    private beforeWrite?: () => void,
  ) {}

  refresh() {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(this.render, 80);
  }

  reset(profile?: Profile) {
    this.rows.clear();
    this.pending.clear();
    this.errors.clear();
    this.profile = profile;
    window.clearTimeout(this.timer);
    if (!profile) return;
    // Descend only through the exact folder segments accepted by the shared engine.
    let parents = [this.app.vault.getRoot()];
    for (const segment of profile.folder.split("/")) {
      const { regex } = compilePattern(segment, "bracketed");
      parents = parents.flatMap((parent) =>
        parent.children.filter(
          (child): child is TFolder =>
            child instanceof TFolder && regex.test(child.name),
        ),
      );
    }
    for (const parent of parents)
      for (const child of parent.children)
        if (child instanceof TFile) void this.update(child);
    this.render();
  }

  drop(path: string) {
    this.pending.delete(path);
    this.errors.delete(path);
    this.rows.delete(path);
    this.refresh();
  }

  async update(file: TFile) {
    const profile = this.profile,
      path = file.path,
      note = profile && owned(profile, path);
    if (!profile || !note) return;
    const key = Symbol();
    this.pending.set(path, key);
    try {
      const items = this.app.metadataCache.getFileCache(file)?.listItems ?? [];
      const candidates = new Set(
        items
          .filter((item) => item.task !== undefined)
          .map((item) => item.position.start.line),
      );
      const snapshot = candidates.size ? await this.app.vault.read(file) : "";
      if (this.pending.get(path) !== key || file.path !== path) return;
      const lines = snapshot.split(/\r?\n/);
      const rows: Row[] = [];
      for (const line of candidates) {
        const task = parse(lines[line] ?? "", line, note);
        if (task) rows.push({ ...task, profile, path, file, snapshot });
      }
      this.rows.set(path, rows);
      this.errors.delete(path);
    } catch {
      if (this.pending.get(path) === key) {
        this.rows.delete(path);
        this.errors.add(path);
      }
    } finally {
      if (this.pending.get(path) === key) {
        this.pending.delete(path);
        this.refresh();
      }
    }
  }

  guard(profile: Profile, path: string, file: TFile | null) {
    this.beforeWrite?.();
    if (
      this.readonlyMode ||
      profile !== this.profile ||
      !owned(profile, path) ||
      this.app.vault.getAbstractFileByPath(path) !== file ||
      (file && file.path !== path)
    )
      throw Error("Conflict");
  }

  async change(row: Row) {
    const { file, path, profile } = row;
    this.guard(profile, path, file);
    await this.app.vault.process(file, (s) => {
      this.guard(profile, path, file);
      return toggle(s, row.snapshot, row);
    });
    await this.update(file);
  }

  async add(profile: Profile, day: string, text: string, file: TFile | null) {
    const path = pathFor(profile, day);
    this.guard(profile, path, file);
    if (!file) {
      const contents = append("", text);
      const folder = path.slice(0, path.lastIndexOf("/"));
      if (!this.app.vault.getFolderByPath(folder)) {
        await this.app.vault.createFolder(folder);
        this.guard(profile, path, null);
      }
      await this.app.vault.create(path, contents);
      return;
    }
    await this.app.vault.process(file, (s) => {
      this.guard(profile, path, file);
      return append(s, text);
    });
  }
}
