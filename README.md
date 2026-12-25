# Persian Tasks

[راهنمای فارسی](docs/fa.md) · [Test checklist](docs/smoke-test.md)

Plan work in Obsidian daily notes with a Jalali agenda. Tasks remain ordinary Markdown. Persian Tasks runs locally and works without Persian Calendar or Tasks.

## Install version 1.0.0

1. Use Obsidian 1.6 or newer. Back up your vault before enabling edits.
2. Extract the release ZIP into your vault’s `.obsidian/plugins/`. Check that `persian-tasks/main.js`, `manifest.json` and `styles.css` are together inside the plugin folder.
3. Reload Obsidian and enable **Persian Tasks** in Community plugins.
4. In **Settings → Persian Tasks**, select your language, name a profile, and enter the folder and filename patterns. Check today's preview and choose **Add and activate**. Use **Edit → Save changes** to update a profile in place. Changes apply to future captures and indexing. Existing files stay in place.

## Journal patterns

Use Persian Calendar's daily settings directly. Put tokens in brackets in folders. In filenames, brackets mark literal text. Omit the .md extension.

| Folder | Filename | Result for March 21, 2025 |
| --- | --- | --- |
| `Daily` | `jYYYY-jMM-jDD` | `Daily/1404-01-01.md` |
| `Journal/[jYYYY]/[jMMMM]` | `jDD` | `Journal/1404/Farvardin/01.md` |
| `Journal/[YYYY]/[MM]` | `[Day] DD` | `Journal/2025/03/Day 21.md` |
| `Notes/[jYYYY]` | `YYYY-MM-DD` | `Notes/1404/2025-03-21.md` |

Together the two patterns must identify a full Jalali or Gregorian date. Use four-digit years for archives. Two-digit years resolve to 1350–1449 or 1950–2049. Match Calendar's week calculation setting for w and ww. Paths use ASCII digits and Calendar's English names independently of the interface language. Only matching paths are indexed. Confirming creation of a missing note also creates its parent folders. Existing profiles keep their original filename convention.

## Try it

In `Daily/1404-01-01.md` with Jalali filenames enabled, write

```md
- [ ] Call the printer #work ⏳ 2025-03-21 📅 2025-03-23
- [x] تأیید طرح
```

Open **Day panel**, enter 1404-01-01 and leave the date field. The panel shows one of two tasks complete. The call also appears on 1404-01-03. Both scheduled and due dates use Gregorian ISO in Markdown. Undated tasks belong to their note day.

- **Tasks dashboard** opens with unfinished items. Filter by tag or status, switch to note grouping, expand a section or jump to its source line. Pages contain 50 items.
- **Today / ready** includes tasks due today, scheduled for today or earlier, and undated tasks in today's note. A past deadline takes precedence. Weeks run Saturday through Friday in Tehran.
- **Add task** targets today. The day panel's **+ Task** targets the displayed day. Check the path before creating a missing note. Tasks append at the end of the note without applying templates.
- Toggle ordinary checkboxes to complete or reopen. Use the source editor for recurrence, completion fields and ambiguous dates. Custom checkbox markers are excluded. If a note changes during editing, refresh and retry.
- The sidebar follows today until you choose another date. Select **Today** to resume following. Calendar plugin selections are independent.

## Develop

Use Node 24 and pnpm 11. Run `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test --run` and `pnpm build`. The build bundles the calendar library and leaves the Obsidian API external. Run `pnpm package` on a system with zip to generate the installable archive.

The domain rules live in src/domain.ts, note indexing and atomic edits in src/vault.ts, and settings, commands and views in src/main.ts. Tests use an Obsidian mock and jsdom. See [the release checklist](docs/smoke-test.md) for live checks.

Behavior inspired by Persian Calendar [#158](https://github.com/karfekr/obsidian-persian-calendar/pull/158) and [#160](https://github.com/karfekr/obsidian-persian-calendar/pull/160). Calendar arithmetic uses [@internationalized/date](https://github.com/adobe/react-spectrum) under the [Apache License 2.0](THIRD-PARTY.txt).


## License and shared engine

GPL-3.0-only. See [LICENSE](LICENSE). The shared @karfekr/date-engine package comes from Persian Calendar by Hossein Maleknejad and contributors. Its TypeScript source is included in the npm archive in vendor. To refresh, run npm pack in packages/date-engine in the Calendar repository, copy the new versioned archive into vendor and update the file dependency with pnpm.

## Optional Calendar integration

With a Persian Calendar build exposing `api.getNoteSettings()`, skip manual profile setup. Tasks reads the daily paths and naming rules of all compatible profiles and follows the current device selection. A selection made in Tasks lasts until Calendar settings or selection change, or Tasks reloads. Turn off **Use Persian Calendar profiles** to return to local profiles. Without a compatible API, local setup works as before.

Open **Day panel** and select **All dates** to see open tasks across the selected profile. Filter by status or tag, tick a checkbox to update Markdown, or click the source path to open the note.
