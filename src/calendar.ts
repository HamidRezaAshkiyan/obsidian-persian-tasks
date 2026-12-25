import { validJournal, type Profile } from "./journal";

type Snapshot = {
  dailyNoteFormat: string;
  weekCalculation: string;
  activeProfile: { id: string };
  profiles: { id: string; name: string; notes: { dailyNotesPath: string } }[];
};

type Host = {
  plugins?: {
    getPlugin?(id: string): { api?: { getNoteSettings?(): Snapshot } } | null;
  };
};

export function calendarProfiles(app: unknown, day: string) {
  try {
    const data = (app as Host)?.plugins
      ?.getPlugin?.("persian-calendar")
      ?.api?.getNoteSettings?.();
    if (!data) return;
    const profiles = data.profiles.map(
      ({ id, name, notes }) =>
        ({
          id,
          name,
          folder: notes.dailyNotesPath,
          format: data.dailyNoteFormat,
          weekCalculation: data.weekCalculation,
          fa: false,
        }) satisfies Profile & { id: string },
    );
    const active = profiles.findIndex((p) => p.id === data.activeProfile.id);
    if (
      active < 0 ||
      !profiles.every(
        (p) => typeof p.format === "string" && validJournal(p, day),
      )
    )
      return;
    return { profiles, active };
  } catch {
    // Older or incompatible Calendar versions leave local settings in effect.
    return;
  }
}
