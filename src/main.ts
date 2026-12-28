import { Notice, Plugin, TFile, setTooltip } from "obsidian";
import { confirmAction } from "./components";
import {
  DAY_CHECK_INTERVAL_MS,
  LEGACY_DASHBOARD_VIEW_TYPE,
  SIDEBAR_VIEW_TYPE,
  createDefaultConfig,
} from "./constants";
import { onLocaleChange, setLocale, t } from "./languages";
import {
  CommandRegistry,
  SettingsStore,
  TaskIndex,
  capabilitiesFingerprint,
  detectTasksApi,
  normalizeConfig,
  openDailyNoteForProfile,
  readCalendarProfiles,
} from "./services";
import { SettingsTab } from "./templates/SettingsTab";
import { SidebarView } from "./templates/SidebarView";
import type { CalendarProfileResult, PluginConfig } from "./types";
import { now } from "./utils/date";

export { SettingsTab, SidebarView };

export default class PersianTasksPlugin extends Plugin {
  config: PluginConfig = createDefaultConfig();
  index = new TaskIndex(
    this.app,
    () => this.renderViews(),
    () => this.syncProfiles(),
  );
  today = now();
  views = new Set<SidebarView>();
  calendar?: CalendarProfileResult;

  private calendarKey?: string;
  private tasksCapabilityKey?: string;
  private store = new SettingsStore((snapshot) => this.saveData(snapshot));
  private commands!: CommandRegistry;
  private ribbonEl?: HTMLElement;
  private cleanupLocale?: () => void;

  applyLocale(): void {
    setLocale(this.config.fa ? "fa" : "en");
  }

  activeProfileSource(): {
    profiles: PluginConfig["profiles"];
    active: number;
  } {
    return this.calendar ?? this.config;
  }

  selectProfile(index: number): void {
    const source = this.activeProfileSource();
    if (
      index < 0 ||
      index >= source.profiles.length ||
      source.active === index
    ) {
      return;
    }
    source.active = index;
    if (this.calendar) this.syncProfiles(true);
    else void this.save();
  }

  renderViews(): void {
    for (const view of this.views) view.draw();
  }

  refreshTasks(): void {
    this.syncProfiles();
    this.index.refresh();
  }

  syncProfiles(force = false): void {
    const data =
      this.config.followCalendar !== false
        ? readCalendarProfiles(this.app, this.today)
        : undefined;
    const key = JSON.stringify(data);
    const tasksKey = capabilitiesFingerprint(
      detectTasksApi(this.app).capabilities,
    );
    const calendarChanged = key !== this.calendarKey;
    const tasksChanged = tasksKey !== this.tasksCapabilityKey;
    if (calendarChanged) {
      this.calendarKey = key;
      this.calendar = data;
    }
    if (tasksChanged) {
      this.tasksCapabilityKey = tasksKey;
    }
    if (!force && !calendarChanged && !tasksChanged) {
      return;
    }
    const source = this.activeProfileSource();
    this.index.reset(source.profiles[source.active]);
    this.renderViews();
  }

  async save(): Promise<void> {
    this.applyLocale();
    this.syncProfiles(true);
    try {
      await this.store.save(this.config);
    } catch {
      new Notice(t("notice.saveError"));
    }
  }

  /**
   * Opens or reveals the sidebar-only view in Obsidian's right sidebar.
   * Mirrors Persian Calendar's activateView() pattern and prevents duplicates.
   */
  async activateSidebar(): Promise<void> {
    const workspace = this.app.workspace;
    const existing = workspace.getLeavesOfType(SIDEBAR_VIEW_TYPE);
    if (existing.length > 0) {
      await workspace.revealLeaf(existing[0]);
      workspace.setActiveLeaf?.(existing[0], { focus: true });
      return;
    }
    const rightLeaf = workspace.getRightLeaf(false);
    if (rightLeaf) {
      await rightLeaf.setViewState({ type: SIDEBAR_VIEW_TYPE, active: true });
      await workspace.revealLeaf(rightLeaf);
    }
  }

  async openDailyNote(day: string): Promise<void> {
    const profile = this.index.profile;
    if (!profile) return;
    await openDailyNoteForProfile(this.app, profile, day, {
      isStillCurrent: () => this.index.profile === profile,
      confirmCreate: (filePath) =>
        confirmAction(this.app, {
          title: t("modal.createNoteTitle"),
          message: t("modal.createNoteMessage", { path: filePath }),
          confirmLabel: t("modal.createNoteConfirm"),
        }),
    });
  }

  notifyConflict(): void {
    new Notice(t("notice.conflict"));
  }

  private detachLegacyViews(): void {
    this.app.workspace?.detachLeavesOfType?.(LEGACY_DASHBOARD_VIEW_TYPE);
  }

  async onload(): Promise<void> {
    this.config = normalizeConfig(await this.loadData());
    this.applyLocale();

    this.addSettingTab(new SettingsTab(this));

    this.registerView(SIDEBAR_VIEW_TYPE, (leaf) => new SidebarView(leaf, this));

    this.commands = new CommandRegistry(this, {
      openSidebar: () => this.activateSidebar(),
    });
    this.commands.init();

    this.ribbonEl = this.addRibbonIcon("calendar-check", t("view.day"), () => {
      void this.activateSidebar();
    });
    this.cleanupLocale = onLocaleChange(() => {
      if (this.ribbonEl && typeof setTooltip === "function") {
        setTooltip(this.ribbonEl, t("view.day"));
      }
      if (this.ribbonEl) {
        this.ribbonEl.setAttribute("aria-label", t("view.day"));
      }
    });

    const reset = () => {
      this.detachLegacyViews();
      this.syncProfiles(true);
    };
    this.app.workspace.onLayoutReady(reset);
    this.registerEvent(
      this.app.metadataCache.on(
        "changed",
        (file) => void this.index.update(file),
      ),
    );
    this.registerEvent(
      this.app.vault.on("rename", (file, oldPath) => {
        if (file instanceof TFile) {
          this.index.drop(oldPath);
          void this.index.update(file);
        } else {
          reset();
        }
      }),
    );
    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (file instanceof TFile) this.index.drop(file.path);
        else reset();
      }),
    );
    this.registerEvent(
      this.app.vault.on("create", (file) => {
        if (file instanceof TFile) void this.index.update(file);
        else if (file.path === this.index.profile?.folder) reset();
      }),
    );

    const tick = () => {
      this.syncProfiles();
      const current = now();
      if (current !== this.today) {
        this.today = current;
        this.renderViews();
      }
    };
    this.registerInterval(window.setInterval(tick, DAY_CHECK_INTERVAL_MS));
    this.registerDomEvent(activeDocument, "visibilitychange", tick);
  }

  onunload(): void {
    this.commands?.destroy();
    this.cleanupLocale?.();
    this.cleanupLocale = undefined;
    this.index.destroy();
    this.views.clear();
    this.detachLegacyViews();
  }
}
