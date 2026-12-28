# Release checks

Automated tests cover domain logic, the mocked vault and jsdom views. Live Obsidian checks below remain unverified. Run in a disposable vault on Obsidian 1.13.0 or newer, on desktop and mobile, first alone and then with Persian Calendar and Tasks enabled.

- [ ] Install the release assets and reload. Open the sidebar before setup and verify the empty-state prompt.
- [ ] Open settings search and find Language, Daily folder pattern, Filename pattern, and Week numbering. Verify the native group headings and controls.
- [ ] Create two journal profiles with matching filenames. Edit a folder pattern, check the live preview, switch the language without losing the draft, save and reload.
- [ ] Switch Calendar synchronization on and off; verify the local profiles are preserved and the editor becomes available again.
- [ ] Switch profiles during indexing. Rename and delete notes and verify counts and source lines.
- [ ] Check progress, nested tasks, priority markers, search, day navigation, and Go to today.
- [ ] Check Persian digits, RTL and English in light and dark themes. Tab through controls at mobile width and in a desktop popout.
- [ ] Compare file contents before and after toggling a nested task. Verify recurring tasks, concurrent edits and creation conflicts.
- [ ] Resume after Tehran midnight. Disable and reload. Verify a single instance of each command.
