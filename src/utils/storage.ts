import { EditorSettings, EditorTab, RecordedMacro } from '../types/editor';
import { DEFAULT_SETTINGS, INITIAL_TABS } from './sampleTabs';

const STORAGE_KEYS = {
  tabs: 'notepadlx_tabs_v1',
  activeTabId: 'notepadlx_active_tab_v1',
  settings: 'notepadlx_settings_v1',
  macro: 'notepadlx_macro_v1',
  recentNames: 'notepadlx_recent_v1',
};

export interface PersistedSession {
  tabs: EditorTab[];
  activeTabId: string;
  settings: EditorSettings;
  savedMacro: RecordedMacro | null;
  recentNames: string[];
}

export function loadSession(): PersistedSession {
  try {
    const rawTabs = localStorage.getItem(STORAGE_KEYS.tabs);
    const rawActive = localStorage.getItem(STORAGE_KEYS.activeTabId);
    const rawSettings = localStorage.getItem(STORAGE_KEYS.settings);
    const rawMacro = localStorage.getItem(STORAGE_KEYS.macro);
    const rawRecent = localStorage.getItem(STORAGE_KEYS.recentNames);

    const parsedTabs: EditorTab[] = rawTabs ? JSON.parse(rawTabs) : INITIAL_TABS;
    const rawList = Array.isArray(parsedTabs) && parsedTabs.length > 0 ? parsedTabs : INITIAL_TABS;
    const tabs: EditorTab[] = rawList.map((tab) => ({
      ...tab,
      bookmarks: Array.isArray(tab.bookmarks)
        ? tab.bookmarks.filter((l): l is number => typeof l === 'number' && Number.isInteger(l) && l >= 1)
        : [],
    }));

    const settings: EditorSettings = rawSettings
      ? { ...DEFAULT_SETTINGS, ...JSON.parse(rawSettings) }
      : DEFAULT_SETTINGS;

    const activeTabId =
      rawActive && tabs.some((t) => t.id === rawActive) ? rawActive : tabs[0].id;

    const savedMacro: RecordedMacro | null = rawMacro ? JSON.parse(rawMacro) : null;
    const recentNames: string[] = rawRecent ? JSON.parse(rawRecent) : [];

    return { tabs, activeTabId, settings, savedMacro, recentNames };
  } catch {
    return {
      tabs: INITIAL_TABS,
      activeTabId: INITIAL_TABS[0].id,
      settings: DEFAULT_SETTINGS,
      savedMacro: null,
      recentNames: [],
    };
  }
}

export function saveTabs(tabs: EditorTab[], activeTabId: string) {
  try {
    localStorage.setItem(STORAGE_KEYS.tabs, JSON.stringify(tabs));
    localStorage.setItem(STORAGE_KEYS.activeTabId, activeTabId);
  } catch {
    // Ignore quota overflow silently
  }
}

export function saveSettings(settings: EditorSettings) {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function saveMacro(macro: RecordedMacro | null) {
  try {
    if (macro) {
      localStorage.setItem(STORAGE_KEYS.macro, JSON.stringify(macro));
    } else {
      localStorage.removeItem(STORAGE_KEYS.macro);
    }
  } catch {
    // Ignore storage errors
  }
}

export function saveRecentNames(names: string[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.recentNames, JSON.stringify(names.slice(0, 12)));
  } catch {
    // Ignore storage errors
  }
}
