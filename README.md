# Persian Tasks

[راهنمای فارسی](docs/fa.md) · [Test checklist](docs/smoke-test.md)

Plan work in Obsidian daily notes with a Jalali agenda. Tasks remain ordinary Markdown. Persian Tasks runs locally and works without Persian Calendar or Tasks.

## Install version 1.0.0

1. Use Obsidian 1.6 or newer. Back up your vault before enabling edits.
2. Extract the release ZIP into your vault’s `.obsidian/plugins/`. Check that `persian-tasks/main.js`, `manifest.json` and `styles.css` are together inside the plugin folder.
3. Reload Obsidian and enable **Persian Tasks** in Community plugins.
4. Under **Settings → Persian Tasks**, give a profile a name and enter an existing vault-relative folder such as `Daily`. Select Jalali or Gregorian filenames. Check the preview and choose **Add and activate**. Enable **Read only** to browse without editing.

Only direct children named YYYY-MM-DD.md with ASCII digits are scanned. Each profile needs a separate folder. To change the folder, remove the profile and add it again. Removing a profile leaves notes intact.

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
