import { DEFAULT_ROSTER_CLASSES } from '../data/games2dCatalog';
import { ClassRoster, PickedRecord } from '../types/picker';

const PROFILES_LIST_KEY = 'c3mhgame_teacher_profiles_v1';
const ACTIVE_PROFILE_KEY = 'c3mhgame_active_profile_v1';
const SOUND_KEY = 'eduplay_studio_sound_v1';

export interface TeacherProfile {
  id: string;
  name: string;
}

export function slugifyProfileId(raw: string): string {
  const clean = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || `gv-${Date.now()}`;
}

export function getKeysForProfile(profileId: string) {
  if (!profileId || profileId === 'default') {
    return {
      rosters: 'eduplay_rosters_v2',
      activeClass: 'eduplay_active_class_v2',
      history: 'eduplay_pick_history_v2',
      noRepeat: 'eduplay_no_repeat_v2',
    };
  }
  return {
    rosters: `c3mhgame_rosters_${profileId}`,
    activeClass: `c3mhgame_active_class_${profileId}`,
    history: `c3mhgame_history_${profileId}`,
    noRepeat: `c3mhgame_norepeat_${profileId}`,
  };
}

export function loadProfiles(): TeacherProfile[] {
  const base: TeacherProfile[] = [{ id: 'default', name: 'Mặc định (Máy này)' }];
  try {
    const raw = localStorage.getItem(PROFILES_LIST_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as TeacherProfile[];
    if (!Array.isArray(parsed) || parsed.length === 0) return base;
    if (!parsed.some((p) => p.id === 'default')) return [...base, ...parsed];
    return parsed;
  } catch {
    return base;
  }
}

export function saveProfiles(profiles: TeacherProfile[]): void {
  try {
    localStorage.setItem(PROFILES_LIST_KEY, JSON.stringify(profiles));
  } catch {
    // ignore
  }
}

export function resolveInitialProfileId(profiles: TeacherProfile[]): {
  profileId: string;
  updatedProfiles: TeacherProfile[];
} {
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const urlGv = urlParams.get('gv')?.trim();
    if (urlGv) {
      const safeId = slugifyProfileId(urlGv);
      const exists = profiles.some((p) => p.id === safeId);
      if (!exists) {
        const nextProfiles = [...profiles, { id: safeId, name: urlGv }];
        saveProfiles(nextProfiles);
        return { profileId: safeId, updatedProfiles: nextProfiles };
      }
      return { profileId: safeId, updatedProfiles: profiles };
    }
    const saved = localStorage.getItem(ACTIVE_PROFILE_KEY);
    if (saved && profiles.some((p) => p.id === saved)) {
      return { profileId: saved, updatedProfiles: profiles };
    }
  } catch {
    // ignore
  }
  return { profileId: 'default', updatedProfiles: profiles };
}

export function saveActiveProfileId(profileId: string): void {
  try {
    localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
    const url = new URL(window.location.href);
    if (profileId === 'default') {
      url.searchParams.delete('gv');
    } else {
      url.searchParams.set('gv', profileId);
    }
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore
  }
}

export function loadRosters(profileId = 'default'): ClassRoster[] {
  const keys = getKeysForProfile(profileId);
  try {
    const raw = localStorage.getItem(keys.rosters);
    if (!raw) return DEFAULT_ROSTER_CLASSES;
    const parsed = JSON.parse(raw) as ClassRoster[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ROSTER_CLASSES;
  } catch {
    return DEFAULT_ROSTER_CLASSES;
  }
}

export function saveRosters(rosters: ClassRoster[], profileId = 'default'): void {
  const keys = getKeysForProfile(profileId);
  try {
    localStorage.setItem(keys.rosters, JSON.stringify(rosters));
  } catch {
    // ignore
  }
}

export function loadActiveClassId(rosters: ClassRoster[], profileId = 'default'): string {
  const keys = getKeysForProfile(profileId);
  try {
    const id = localStorage.getItem(keys.activeClass);
    if (id && rosters.some((r) => r.id === id)) return id;
  } catch {
    // ignore
  }
  return rosters[0]?.id ?? 'class-10a1';
}

export function saveActiveClassId(id: string, profileId = 'default'): void {
  const keys = getKeysForProfile(profileId);
  try {
    localStorage.setItem(keys.activeClass, id);
  } catch {
    // ignore
  }
}

export function loadHistory(profileId = 'default'): PickedRecord[] {
  const keys = getKeysForProfile(profileId);
  try {
    const raw = localStorage.getItem(keys.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PickedRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: PickedRecord[], profileId = 'default'): void {
  const keys = getKeysForProfile(profileId);
  try {
    localStorage.setItem(keys.history, JSON.stringify(records.slice(0, 60)));
  } catch {
    // ignore
  }
}

export function loadNoRepeat(profileId = 'default'): boolean {
  const keys = getKeysForProfile(profileId);
  try {
    const raw = localStorage.getItem(keys.noRepeat);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveNoRepeat(val: boolean, profileId = 'default'): void {
  const keys = getKeysForProfile(profileId);
  try {
    localStorage.setItem(keys.noRepeat, String(val));
  } catch {
    // ignore
  }
}

export function loadSoundPref(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundPref(val: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, String(val));
  } catch {
    // ignore
  }
}
