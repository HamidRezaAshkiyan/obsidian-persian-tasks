# Release checks

Automated tests cover domain logic, the mocked vault and jsdom views. Live Obsidian checks below remain unverified. Run in a disposable vault on desktop and mobile, first alone and then with Persian Calendar and Tasks enabled.

- [ ] Install the ZIP and reload. Open dashboard before setup. Verify the prompt.
- [ ] Create two folders with matching filenames. Switch profiles during indexing. Rename and delete notes and verify counts and source lines.
- [ ] Use the README example. Check 1/2 progress, both dates, tag filtering, note grouping and previous/next navigation.
- [ ] Check Persian digits, RTL and English in light and dark themes. Tab through controls at mobile width.
- [ ] Test quick-add for existing and missing notes. Compare file contents before and after toggling a nested task. Verify read-only mode, recurring tasks, concurrent edits and creation conflicts.
- [ ] Resume after Tehran midnight. Disable and reload. Check the console and verify a single instance of each command.
