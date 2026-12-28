<div dir="ltr" align="center">

[**English**](README.md) / [**فارسی**](README.fa.md)

</div>

<p align="center">
  <img src="view.png" alt="Persian Tasks sidebar preview" />
</p>

# Persian Tasks for Obsidian

A lightweight, standalone, daily-note-oriented task companion for [Obsidian](https://obsidian.md/) with optional integration with [Obsidian Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) and [Persian Calendar](https://github.com/karfekr/obsidian-persian-calendar). Available in Persian (RTL) and English (LTR).

[Installation](#installation) · [Features](#features) · [Profiles](#daily-note-profiles) · [Integrations](#optional-integrations) · [Privacy & Safety](#privacy-and-vault-safety) · [Limitations](#known-limitations) · [Development](#development)

## Philosophy

Persian Tasks does not try to replace Obsidian Tasks or rebuild a full vault-wide query engine. Instead, it keeps daily task management focused and minimal inside a single sidebar view (`persian-tasks-day`):

- Your Markdown daily notes remain the single source of truth.
- The sidebar stays clean and distraction-free—no task dashboards, creation modals, query builders, or per-task context menus.
- Neither **Persian Calendar** nor **Obsidian Tasks** is a mandatory dependency. Persian Tasks works independently and delegates advanced task semantics to Obsidian Tasks whenever a compatible version is enabled.

## Features

- **Minimal sidebar experience:** Collapsible **Open** and **Completed** groups, day progress indicator, profile selector (when multiple profiles exist), content-only search, and responsive `@container` layouts for narrow sidebars.
- **Solar Hijri date header:** Always displays the Jalali date regardless of whether your underlying daily-note profile uses Jalali or Gregorian filenames. Digits follow the active UI language (`جمعه، ۴ دی ۱۴۰۵` in Persian, `Friday, 4 Dey 1405` in English). Clicking the header opens that day's note (prompting before creating a missing note).
- **Daily-note profiles:** Configure one or more Jalali or Gregorian daily-note folder and filename patterns with vault folder suggestions and live validation.
- **Nested tasks & multiline descriptions:** Preserves indented subtask hierarchies and multiline continuation descriptions beneath each task, keeping children attached to their parent inside Open or Completed groups.
- **Collapsible task hierarchies:** Expand or collapse subtasks per parent task with persistent view state.
- **Recursive task completion:** Completing a parent recursively completes its incomplete descendants. Unchecking a task only unchecks that task, and completing a child never modifies its parent or siblings.
- **Custom circular checkbox with integrated priority border:** Uses a semantic native checkbox input with a clean circular indicator. Priority colors appear directly in the checkbox border (no leading row borders, colored titles, background tints, badges, or extra emoji icons).
- **Clean presentation with hidden metadata:** Recognized Obsidian Tasks metadata is hidden from the rendered sidebar while remaining completely intact in your Markdown files.
- **Silent routine updates:** Background indexing and normal check/uncheck actions run silently without loading banners, spinners, or success notices. Meaningful errors are shown only when reading or saving fails.
- **Bilingual RTL/LTR interface:** Full Persian RTL and English LTR parity across labels, tooltips, accessibility descriptions, date digits, and search normalization.

## Installation

1. Use **Obsidian 1.13.0 or newer** (desktop or mobile).
2. Download `main.js`, `manifest.json`, and `styles.css` from the latest release of [obsidian-persian-tasks](https://github.com/HamidRezaAshkiyan/obsidian-persian-tasks/releases).
3. Place them inside `.obsidian/plugins/persian-tasks/` in your vault.
4. Reload Obsidian and enable **Persian Tasks** under **Settings → Community plugins**.
5. Open **Settings → Persian Tasks**, select your language, and configure a daily-note profile (or keep Persian Calendar synchronization enabled if you already use Persian Calendar).

Open the sidebar from the ribbon icon or the **Open Persian Tasks** command in the command palette.

> Note: Legacy dashboard views (`persian-tasks-agenda`) are automatically detached on load.

## Daily-note profiles

Each profile defines a **folder pattern** and a **filename pattern** (without `.md`). Put date tokens inside brackets `[...]` in folder paths; in filenames, brackets escape literal text. Paths always stay ASCII and independent of your UI language.

<div align="center">

| Folder pattern            | Filename pattern | Example for March 21, 2025     |
| ------------------------- | ---------------- | ------------------------------ |
| `Daily`                   | `jYYYY-jMM-jDD`  | `Daily/1404-01-01.md`          |
| `Journal/[jYYYY]/[jMMMM]` | `jDD`            | `Journal/1404/Farvardin/01.md` |
| `Journal/[YYYY]/[MM]`     | `[Day] DD`       | `Journal/2025/03/Day 21.md`    |
| `Notes/[jYYYY]`           | `YYYY-MM-DD`     | `Notes/1404/2025-03-21.md`     |

</div>

Together, the folder and filename patterns must identify a complete Jalali or Gregorian date. Time tokens (`HH`, `mm`, `ss`, `A`, etc.) are rejected. Only notes belonging to the active profile are indexed.

## Task authoring examples

### Nested tasks and multiline descriptions

```markdown
- [ ] Prepare quarterly review
      Collect metrics from Q3 and Q4 notes.
      Share the draft before Thursday.
  - [ ] Export usage summary
  - [x] Verify baseline numbers
```

### Priority markers and checkbox visualization

Priority recognition works in standalone mode as well as when integrated with Obsidian Tasks. Only the circular checkbox border changes color using Obsidian's native CSS variables (ensuring compatibility with light mode, dark mode, and community themes).

<div align="center">

| Priority | Markdown marker | Obsidian CSS variable   |
| -------- | :-------------: | ----------------------- |
| Highest  |      `🔺`       | `--color-red`           |
| High     |      `⏫`       | `--color-orange`        |
| Medium   |      `🔼`       | `--color-yellow`        |
| Low      |      `🔽`       | `--color-blue`          |
| Lowest   |      `⏬`       | `--color-cyan`          |
| Normal   |    _(none)_     | Neutral checkbox border |

</div>

```markdown
- [ ] Fix production login issue 🔺
- [ ] Review release checklist ⏫
- [ ] Update onboarding docs 🔼
- [ ] Tidy archive folder 🔽
- [ ] Explore optional refactor ⏬
- [ ] Standard daily task
```

Markers inside inline code, wikilinks, or Markdown links are treated as literal text and ignored. Original document order is always preserved within the **Open** and **Completed** groups—tasks are never reordered by priority.

### Hidden Obsidian Tasks metadata

When rendering task titles in the sidebar, recognized Obsidian Tasks metadata is hidden while the original Markdown source stays untouched:

- Completion dates (`✅ YYYY-MM-DD`)
- Due dates (`📅` / `📆` / `🗓 YYYY-MM-DD`)
- Scheduled dates (`⏳` / `⌛ YYYY-MM-DD`)
- Start dates (`🛫 YYYY-MM-DD`)
- Creation dates (`➕ YYYY-MM-DD`)
- Cancellation dates (`❌ YYYY-MM-DD`)
- Recurrence rules (`🔁 every ...`, `🔁 daily`, `🔁 weekly`, `🔁 monthly`, `🔁 yearly`)
- Task IDs (`🆔`), dependencies (`⛔`), and `onCompletion` instructions (`🏁 delete` / `🏁 keep`)
- Raw priority markers (`🔺`, `⏫`, `🔼`, `🔽`, `⏬`)

Ordinary emojis (such as `🚀`, `🎉`, or standalone `✅`/`📅`/`🔁`/`🏁` without Tasks values), ordinary dates in titles or descriptions, `#tags`, inline code, wikilinks, and Markdown links are preserved as written. Search matches only visible task titles and multiline descriptions—never hidden metadata.

For example, this Markdown line:

```markdown
- [ ] Launch beta 🚀 ⏫ 📅 2026-12-25 🔁 every week 🆔 beta-1 #release
      Coordinate final QA checklist for 2026-12-25.
```

displays cleanly in the sidebar as:

- **Title:** `Launch beta 🚀 #release` (with an orange high-priority circular checkbox)
- **Description:** `Coordinate final QA checklist for 2026-12-25.`

## Optional integrations

Neither external plugin is required. All four setups are supported:

1. **Persian Tasks alone** (standalone Markdown mode)
2. **Persian Tasks + Persian Calendar**
3. **Persian Tasks + Obsidian Tasks**
4. **Persian Tasks + both integrations**

### Persian Calendar integration

When [Persian Calendar](https://github.com/karfekr/obsidian-persian-calendar) is installed and exposes `api.getNoteSettings()`, enabling **Use Persian Calendar profiles** in settings automatically follows the active Calendar profile (folder pattern, filename format, and week calculation) without modifying or deleting your local profiles.

Turn off profile synchronization in settings to manage local profiles independently.

### Obsidian Tasks integration

Persian Tasks detects [Obsidian Tasks](https://github.com/obsidian-tasks-group/obsidian-tasks) at runtime using its documented public `apiV1` only (no private imports).

<div align="center">

| Public API method                      | Minimum Obsidian Tasks version | Delegated behavior                                                                                                                                                                                                          |
| -------------------------------------- | :----------------------------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apiV1.executeToggleTaskDoneCommand()` |            `7.2.0`             | Custom status transitions, completion/cancellation dates, `onCompletion`, and recurring task line generation                                                                                                                |
| `apiV1.queryTasks()`                   |            `8.7.0`             | Priority interpretation, custom statuses (`TODO`, `IN_PROGRESS`, `ON_HOLD`, `CANCELLED`, `DONE`, `NON_TASK`), structured task dates, recurrence/ID metadata, and clean single-line task titles (`ReadOnlyTask.description`) |

</div>

#### Standalone vs. integrated behavior

<div align="center">

| Capability                                              |       Standalone        | With Obsidian Tasks (`>= 7.2.0`) |      With Obsidian Tasks (`>= 8.7.0`)       |
| ------------------------------------------------------- | :---------------------: | :------------------------------: | :-----------------------------------------: |
| Daily-note Markdown discovery, hierarchy & descriptions |           Yes           |               Yes                |                     Yes                     |
| Collapsible groups & subtasks                           |           Yes           |               Yes                |                     Yes                     |
| Priority marker recognition & checkbox border           |           Yes           |               Yes                |      Yes (delegated via `queryTasks`)       |
| Hide recognized Tasks metadata                          |  Yes (grammar-scoped)   |       Yes (grammar-scoped)       | Yes (`ReadOnlyTask.description` + fallback) |
| Custom statuses (e.g. `[/]`, `[-]`)                     | No (`[ ]` / `[x]` only) |           Toggle only            |                     Yes                     |
| Completion / cancellation dates on toggle               |           No            |               Yes                |                     Yes                     |
| Recurring task line generation                          |           No            |               Yes                |                     Yes                     |
| Safe recursive completion skipping `DONE` / `CANCELLED` |       `DONE` only       |           `DONE` only            |            `DONE` & `CANCELLED`             |

</div>

#### Safe completion semantics

When Obsidian Tasks handles toggling:

- The target line is toggled logically first; descendants are only completed recursively if a non-terminal task actually transitioned to `DONE` (e.g., transitioning `TODO → IN_PROGRESS` leaves subtasks untouched).
- Already-completed (`DONE`) and cancelled (`CANCELLED`) descendants are never blindly toggled.
- Incomplete descendants are processed bottom-up so multi-line recurring task insertions never shift pending line indices.
- Newly generated recurring occurrences are placed before the completed parent (`recurrenceOnNextLine: false`) or after its entire description and subtask subtree (`recurrenceOnNextLine: true`), keeping descriptions and subtasks attached to the completed task.
- If `onCompletion: delete` returns an empty result on a leaf task, that line is removed cleanly; on a task with a description or subtasks, the operation aborts rather than orphaning children.
- Line endings (`CRLF` / `LF`) are preserved verbatim.

## Privacy and vault safety

- **Local-first & offline:** All processing stays strictly inside your Obsidian vault. No external network requests or telemetry.
- **Markdown as source of truth:** Persian Tasks stores no shadow task database. Unchecking or removing the plugin leaves your notes intact.
- **Atomic writes & conflict guards:** Every toggle executes inside `app.vault.process()`, verifying snapshot equality, per-line state, profile ownership, and integration capability consistency before writing. Concurrent edits abort safely with a notice instead of overwriting newer content.
- **Confirmation before note creation:** Clicking a missing day prompts for confirmation before creating folders or a new daily note.
- **No silent task hiding:** Discovery is anchored on native Markdown parsing and `queryTasks()` includes `ignore global query`, so Obsidian Tasks' Global Filter, Global Query, or cold startup cache cannot silently hide ordinary Markdown tasks from your daily note.

## Known limitations

- **Global Filter:** Obsidian Tasks does not index lines missing a configured Global Filter. Those lines remain visible in Persian Tasks via native Markdown discovery, though `executeToggleTaskDoneCommand()` falls back to basic `[ ]` / `[x]` toggling for unfiltered lines.
- **Cold cache at startup:** `queryTasks()` reads synchronously from Obsidian Tasks' in-memory cache and may return `[]` before initial vault scanning finishes. Tasks stay visible via native discovery and enrich on subsequent updates.
- **Hierarchy & multiline descriptions:** `ReadOnlyTask` does not expose parent pointers or indented continuation descriptions, so native Markdown parsing remains responsible for hierarchy and descriptions.
- **Multi-step custom status cycles:** For a descendant on a multi-step cycle (e.g., ` ` → `/` → `x`), completing a parent invokes `executeToggleTaskDoneCommand()` once per incomplete descendant rather than looping or bypassing Obsidian Tasks' status workflow.
- **No inline task creation/editing:** Tasks are authored and edited directly in Markdown notes by design.

## Development

Use Node.js and pnpm.

<div dir="ltr">

```bash
pnpm install --frozen-lockfile
pnpm run lint
pnpm run format:check
pnpm run typecheck
pnpm run test -- run
pnpm run build
```

</div>

### Publishing a new release

1. Merge the changes intended for release into the default branch.
2. Open **Actions → Publish new release → Run workflow** on the default branch.
3. Enter a strictly newer stable version, such as `1.0.2` (without a `v`).
4. The workflow updates the version metadata, validates the project and builds its output before atomically pushing the version commit and tag. It then dispatches the existing **Release plugin** workflow on that exact tag, waits for it, and verifies the three public assets.

The workflow does not change `minAppVersion`; review compatibility changes in a pull request first. No additional repository secret is required. If a branch protection rule prevents the version commit, use the existing manual tag workflow after reviewing and merging the version bump instead.

If the commit and tag were pushed but publication failed, inspect the release workflow first. To resume an unpublished tag without another version bump, dispatch the release workflow on the existing tag:

```bash
gh workflow run release.yml --ref 1.0.2
```

Once a release has published, use a new version for subsequent changes rather than replacing that tag.

### Project structure

- `src/constants/` — view IDs, plugin IDs, minimum compatible API versions, defaults, icons
- `src/types/` — shared TypeScript models and capability contracts
- `src/languages/` — bilingual localization (`en.json`, `fa.json`)
- `src/utils/` — Tehran/Jalali date formatting, search normalization, DOM/icon helpers
- `src/services/` — `taskDomain`, `tasksBridge`, `taskProvider`, `taskIndex`, `journalService`, `dailyNoteOpener`, `calendarBridge`, `settingsStore`, `commandRegistry`
- `src/components/` — `TaskCheckbox`, `TaskRow`, `EmptyState`, `ConfirmModal`, `FolderSuggest`
- `src/templates/` — `SidebarView` and single-page `SettingsTab`
- `src/styles/` — modular CSS bundled into `styles.css`
- `tests/` — Vitest regression tests covering domain logic, integrations, settings, and sidebar UI

See [docs/smoke-test.md](docs/smoke-test.md) for the manual verification checklist.

## Contributing and License

Licensed under **GPL-3.0-only** — see [LICENSE](LICENSE). Pattern formatting, parsing, and validation use [persian-date-engine](https://github.com/karfekr/persian-date-engine) (GPL-3.0-only), shared with Persian Calendar. Calendar arithmetic uses [@internationalized/date](https://github.com/adobe/react-spectrum) under the Apache License 2.0.

Bug reports, feature discussions, and pull requests are welcome on [GitHub](https://github.com/HamidRezaAshkiyan/obsidian-persian-tasks).

<div align="center">

[![Website](https://img.shields.io/badge/Website-karfekr.ir-orange)](https://karfekr.ir)
[![Telegram Channel](https://img.shields.io/endpoint?color=neon&label=Karfekr&style=flat-square&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2Fkarfekr)](https://t.me/karfekr)
[![Telegram Group](https://img.shields.io/endpoint?label=ObsidianFarsi&style=flat-square&url=https%3A%2F%2Ftg.sumanjay.workers.dev%2FObsidianFarsi&color=blue)](https://t.me/ObsidianFarsi)

</div>
