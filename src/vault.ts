import { TFile, type App } from "obsidian";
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
    const folder = this.app.vault.getFolderByPath(profile.folder);
    if (!folder) this.errors.add(profile.folder);
    for (const file of folder?.children ?? [])
      if (file instanceof TFile) void this.update(file);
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
      await this.app.vault.create(path, append("", text));
      return;
    }
    await this.app.vault.process(file, (s) => {
      this.guard(profile, path, file);
      return append(s, text);
    });
  }
}
