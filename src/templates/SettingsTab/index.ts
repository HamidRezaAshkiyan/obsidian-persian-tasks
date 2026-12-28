import { ButtonComponent, Notice, PluginSettingTab } from "obsidian";
import type {
  Setting,
  SettingDefinition,
  SettingDefinitionItem,
} from "obsidian";
import {
  FolderSuggest,
  confirmAction,
  renderSocialLinks,
} from "../../components";
import { DEFAULT_WEEK_CALCULATION, WEEK_CALCULATIONS } from "../../constants";
import { getDirection, t } from "../../languages";
import type PersianTasksPlugin from "../../main";
import {
  filenamePattern,
  isValidJournal,
  pathFor,
  readCalendarProfiles,
} from "../../services";
import type { Profile } from "../../types";
import { now } from "../../utils/date";
import { applyIcon } from "../../utils/ui";

export class SettingsTab extends PluginSettingTab {
  editing?: Profile;
  draft: Profile = { name: "", folder: "", fa: true };
  private suggest?: FolderSuggest;
  private cleanupBannerLinks?: () => void;

  constructor(public readonly host: PersianTasksPlugin) {
    super(host.app, host);
    this.host.register?.(() => this.cleanup());
  }

  private cleanup(): void {
    this.suggest?.close();
    this.suggest = undefined;
    this.cleanupBannerLinks?.();
    this.cleanupBannerLinks = undefined;
  }

  edit(profile?: Profile): void {
    this.editing = profile;
    this.draft = profile ? { ...profile } : { name: "", folder: "", fa: true };
    this.update();
  }

  hide(): void {
    this.cleanup();
    super.hide?.();
  }

  private save(): void {
    void this.host.save();
    this.update();
  }

  private prepareRow(setting: Setting, cls: string): HTMLElement {
    const row = setting.settingEl;
    row.empty();
    row.addClass(cls);
    return row;
  }

  // Called during settings registration as well as rendering: build definitions
  // without touching the DOM, so Obsidian can index every named control.
  getSettingDefinitions(): SettingDefinitionItem[] {
    const { host: plugin } = this;
    const { config: settings } = plugin;
    const calendarAvailable = Boolean(
      readCalendarProfiles(plugin.app, plugin.today),
    );
    const definitions: SettingDefinitionItem[] = [
      {
        name: t("settings.banner.title"),
        searchable: false,
        render: (setting) => {
          this.containerEl.addClass("pt-settings");
          this.containerEl.dir = getDirection();
          const container = this.prepareRow(setting, "pt-settings-custom-row");
          const contentEl = container.createDiv({ cls: "pt-help-banner" });
          contentEl.createDiv({
            cls: "pt-help-banner-title",
            text: t("settings.banner.title"),
          });
          this.cleanupBannerLinks?.();
          let cleanup: (() => void) | undefined;
          renderSocialLinks(contentEl, {
            registerCleanup: (callback) => {
              cleanup = callback;
              this.cleanupBannerLinks = callback;
            },
          });
          return () => {
            cleanup?.();
            if (this.cleanupBannerLinks === cleanup)
              this.cleanupBannerLinks = undefined;
          };
        },
      },
      {
        name: t("settings.language"),
        aliases: [
          t("settings.language", undefined, "en"),
          t("settings.language", undefined, "fa"),
        ],
        render: (row) => {
          this.containerEl.addClass("pt-settings");
          this.containerEl.dir = getDirection();
          row.addDropdown((control) =>
            control
              .addOptions({
                en: t("settings.english"),
                fa: t("settings.persian"),
              })
              .setValue(settings.fa ? "fa" : "en")
              .onChange((value) => {
                settings.fa = value === "fa";
                plugin.applyLocale();
                this.save();
              }),
          );
        },
      },
    ];
    if (calendarAvailable) {
      definitions.push({
        name: t("settings.followCalendar"),
        desc: t("settings.followCalendarDesc"),
        render: (row) => {
          row.addToggle((control) =>
            control
              .setValue(settings.followCalendar !== false)
              .onChange((value) => {
                settings.followCalendar = value;
                this.save();
              }),
          );
        },
      });
    }
    if (calendarAvailable && settings.followCalendar !== false) {
      definitions.push({
        name: t("settings.calendarManaged"),
        searchable: false,
        render: (setting) => {
          const container = this.prepareRow(setting, "pt-settings-custom-row");
          const notice = container.createDiv({ cls: "pt-settings-banner" });
          applyIcon(
            notice.createSpan({
              cls: "pt-settings-banner__icon",
              attr: { "aria-hidden": "true" },
            }),
            "calendar-check",
          );
          notice.createSpan({ text: t("settings.calendarManaged") });
        },
      });
    } else {
      definitions.push({
        type: "group",
        heading: t("settings.profilesTitle"),
        cls: "pt-profile-list",
        items: [
          { name: t("settings.profilesDesc"), searchable: false },
          ...this.profileDefinitions(),
        ],
      });
      definitions.push({
        type: "group",
        heading: this.editing
          ? t("settings.editProfile")
          : t("settings.newProfile"),
        cls: "pt-profile-editor",
        items: this.editorDefinitions(),
      });
    }
    return definitions;
  }

  private profileDefinitions(): SettingDefinition[] {
    const { host: plugin } = this;
    const { config: settings } = plugin;
    if (!settings.profiles.length) {
      return [
        {
          name: t("settings.noProfiles"),
          searchable: false,
          render: (setting) => {
            const container = this.prepareRow(
              setting,
              "pt-settings-custom-row",
            );
            container.createDiv({
              cls: "pt-settings-empty",
              text: t("settings.noProfiles"),
            });
          },
        },
      ];
    }
    return settings.profiles.map((profile) => ({
      name: profile.name,
      desc: `\u2066${pathFor(profile, now())}\u2069`,
      render: (row) => {
        const isActive = settings.profiles[settings.active] === profile;
        row.setClass(
          isActive
            ? "pt-profile-card pt-profile-card--active"
            : "pt-profile-card",
        );
        row.addButton((b) =>
          b
            .setButtonText(
              isActive ? t("settings.active") : t("settings.select"),
            )
            .setDisabled(isActive)
            .onClick(() => {
              const index = settings.profiles.indexOf(profile);
              if (index < 0) return;
              settings.active = index;
              this.save();
            }),
        );
        row.addExtraButton((b) =>
          b
            .setIcon("pencil")
            .setTooltip(t("settings.edit"))
            .onClick(() => this.edit(profile)),
        );
        row.addExtraButton((b) =>
          b
            .setIcon("trash")
            .setTooltip(t("settings.remove"))
            .onClick(async () => {
              const confirmed = await confirmAction(plugin.app, {
                title: t("modal.removeProfileTitle"),
                message: t("modal.removeProfileMessage", {
                  name: profile.name,
                }),
                confirmLabel: t("modal.removeProfileConfirm"),
                danger: true,
              });
              const index = settings.profiles.indexOf(profile);
              if (!confirmed || index < 0) return;
              const active = settings.profiles[settings.active];
              settings.profiles.splice(index, 1);
              if (this.editing === profile) {
                this.editing = undefined;
                this.draft = { name: "", folder: "", fa: true };
              }
              settings.active = Math.max(0, settings.profiles.indexOf(active));
              this.save();
            }),
        );
      },
    }));
  }

  private editorDefinitions(): SettingDefinition[] {
    const { host: plugin } = this;
    const { config: settings } = plugin;
    const profile = this.draft;
    let updatePreview = () => {};
    const weekOptions: Record<string, string> = {};
    for (const mode of WEEK_CALCULATIONS)
      weekOptions[mode] = t(`settings.weekOptions.${mode}`);
    const saveLabel = this.editing
      ? t("settings.saveChanges")
      : t("settings.addAndActivate");
    return [
      {
        name: t("settings.name"),
        render: (row) => {
          row.addText((control) =>
            control
              .setValue(profile.name)
              .setPlaceholder(t("settings.namePlaceholder"))
              .onChange((value) => {
                profile.name = value.trim();
              }),
          );
        },
      },
      {
        name: t("settings.folder"),
        desc: t("settings.folderDesc"),
        render: (row) => {
          let currentSuggest: FolderSuggest | undefined;
          row.addText((control) => {
            control.inputEl.dir = "ltr";
            control
              .setValue(profile.folder)
              .setPlaceholder("Journal/[jYYYY]/[jMM]")
              .onChange((value) => {
                profile.folder = value.trim().replace(/^\/+|\/+$/g, "");
                updatePreview();
              });
            this.suggest?.close();
            this.suggest = undefined;
            try {
              const suggest = new FolderSuggest(plugin.app, control.inputEl);
              suggest.onSelect((folder) => {
                control.setValue(folder.path);
                profile.folder = folder.path;
                updatePreview();
                suggest.close();
              });
              currentSuggest = suggest;
              this.suggest = suggest;
            } catch {
              // Folder suggestions must not prevent manual entry.
            }
          });
          return () => {
            currentSuggest?.close();
            if (this.suggest === currentSuggest) this.suggest = undefined;
          };
        },
      },
      {
        name: t("settings.format"),
        desc: t("settings.formatDesc"),
        render: (row) => {
          row.addText((control) => {
            control.inputEl.dir = "ltr";
            control
              .setValue(filenamePattern(profile))
              .setPlaceholder("jYYYY-jMM-jDD")
              .onChange((value) => {
                profile.format = value.trim();
                updatePreview();
              });
          });
        },
      },
      {
        name: t("settings.weekCalculation"),
        render: (row) => {
          row.addDropdown((control) =>
            control
              .addOptions(weekOptions)
              .setValue(profile.weekCalculation ?? DEFAULT_WEEK_CALCULATION)
              .onChange((value) => {
                profile.weekCalculation = value;
                updatePreview();
              }),
          );
        },
      },
      {
        name: t("settings.previewInvalid"),
        searchable: false,
        render: (setting) => {
          const container = this.prepareRow(setting, "pt-settings-custom-row");
          const previewBox = container.createDiv({ cls: "pt-preview-box" });
          const previewIcon = previewBox.createSpan({
            cls: "pt-preview-box__icon",
            attr: { "aria-hidden": "true" },
          });
          const previewText = previewBox.createSpan({
            cls: "pt-preview-box__text",
          });
          updatePreview = () => {
            const valid = isValidJournal(profile, now());
            previewBox.toggleClass("is-valid", valid);
            previewBox.toggleClass("is-invalid", !valid);
            previewIcon.empty();
            applyIcon(previewIcon, valid ? "check-circle-2" : "alert-circle");
            previewText.dir = valid ? "ltr" : getDirection();
            previewText.textContent = valid
              ? pathFor(profile, now())
              : t("settings.previewInvalid");
          };
          updatePreview();
          return () => {
            updatePreview = () => {};
          };
        },
      },
      {
        name: saveLabel,
        render: (setting) => {
          const container = this.prepareRow(setting, "pt-settings-custom-row");
          const actions = container.createDiv({
            cls: "pt-profile-editor__actions",
          });
          if (this.editing) {
            new ButtonComponent(actions)
              .setButtonText(t("settings.cancel"))
              .onClick(() => this.edit());
          }
          new ButtonComponent(actions)
            .setButtonText(saveLabel)
            .setCta()
            .onClick(() => {
              if (profile !== this.draft) return;
              if (
                !profile.name ||
                !isValidJournal(profile, now()) ||
                settings.profiles.some(
                  (existing) =>
                    existing !== this.editing &&
                    (existing.name === profile.name ||
                      existing.folder.toLowerCase() ===
                        profile.folder.toLowerCase()),
                )
              ) {
                new Notice(t("notice.invalidProfile"));
                return;
              }
              const index = this.editing
                ? settings.profiles.indexOf(this.editing)
                : -1;
              if (index >= 0) settings.profiles[index] = { ...profile };
              else settings.active = settings.profiles.push({ ...profile }) - 1;
              this.editing = undefined;
              this.draft = { name: "", folder: "", fa: true };
              this.save();
            });
        },
      },
    ];
  }
}
