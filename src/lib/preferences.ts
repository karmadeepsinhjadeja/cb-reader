export type ReaderPreferences = {
  doublePage: boolean;
  fitMode: 'width' | 'page' | 'free';
  theme: 'dark' | 'sepia';
};

export const DEFAULT_READER_PREFERENCES: ReaderPreferences = { doublePage: false, fitMode: 'width', theme: 'dark' };
const STORAGE_KEY = 'panel.reader.preferences.v1';

export function loadReaderPreferences(): ReaderPreferences {
  if (typeof window === 'undefined') return DEFAULT_READER_PREFERENCES;
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<ReaderPreferences>;
    return {
      doublePage: typeof value.doublePage === 'boolean' ? value.doublePage : false,
      fitMode: value.fitMode === 'page' || value.fitMode === 'free' ? value.fitMode : 'width',
      theme: value.theme === 'sepia' ? 'sepia' : 'dark',
    };
  } catch { return DEFAULT_READER_PREFERENCES; }
}

export function saveReaderPreferences(preferences: ReaderPreferences): void {
  if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
}
