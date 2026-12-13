import type {
  AudioCueKey,
  CustomAudioClipMeta,
  CustomAudioClipRecord,
} from '../types/game';

const DB_NAME = 'classroom_feud_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'clips';

export interface AudioCueDefinition {
  key: AudioCueKey;
  label: string;
  description: string;
  matchPatterns: RegExp[];
}

export const AUDIO_CUE_DEFINITIONS: AudioCueDefinition[] = [
  {
    key: 'ding',
    label: 'Correct Answer (Ding)',
    description: 'Plays when an answer card flips or Fast Money points reveal.',
    matchPatterns: [/ding/i, /bell/i, /correct/i, /chime/i, /clang/i, /right/i],
  },
  {
    key: 'buzzer',
    label: 'Strike Buzzer (X)',
    description: 'Plays on wrong answers and red X strikes.',
    matchPatterns: [/buzz/i, /strike/i, /wrong/i, /\bx\b/i, /error/i],
  },
  {
    key: 'repeat',
    label: 'Fast Money Repeat',
    description: 'Double-buzz when Player 2 repeats Player 1’s answer.',
    matchPatterns: [/repeat/i, /dup/i, /same/i, /double/i],
  },
  {
    key: 'zero',
    label: 'Zero Points',
    description: 'Plays when a Fast Money answer scores 0 points.',
    matchPatterns: [/zero/i, /0/i, /nope/i, /thud/i, /miss/i],
  },
  {
    key: 'faceoff',
    label: 'Face-Off Fanfare',
    description: 'Short cue to call students up to the podium.',
    matchPatterns: [/face/i, /intro/i, /round/i, /start/i, /podium/i],
  },
  {
    key: 'timesUp',
    label: "Time's Up Horn",
    description: 'Plays when the Fast Money countdown hits 0.',
    matchPatterns: [/time/i, /horn/i, /end/i, /alarm/i, /clock/i],
  },
  {
    key: 'win',
    label: 'Round / Game Win',
    description: 'Celebratory fanfare for awarding a pot or hitting 200+ pts.',
    matchPatterns: [/win/i, /fanfare/i, /applause/i, /cheer/i, /victory/i],
  },
  {
    key: 'theme',
    label: 'Theme Music (Loop)',
    description: 'Background game show theme loop for transitions.',
    matchPatterns: [/theme/i, /music/i, /loop/i, /song/i, /groove/i],
  },
];

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

class CustomAudioStore {
  private memoryCache = new Map<AudioCueKey, CustomAudioClipRecord>();
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const records = await new Promise<CustomAudioClipRecord[]>(
        (resolve, reject) => {
          const req = store.getAll();
          req.onsuccess = () =>
            resolve((req.result as CustomAudioClipRecord[]) || []);
          req.onerror = () => reject(req.error);
        }
      );
      this.memoryCache.clear();
      for (const rec of records) {
        this.memoryCache.set(rec.key, rec);
      }
      this.initialized = true;
    } catch {
      // Fallback to in-memory cache if IndexedDB is unavailable
      this.initialized = true;
    }
  }

  async reloadFromDb(): Promise<void> {
    this.initialized = false;
    await this.init();
  }

  getClip(key: AudioCueKey): CustomAudioClipRecord | undefined {
    return this.memoryCache.get(key);
  }

  getAllClips(): CustomAudioClipRecord[] {
    return Array.from(this.memoryCache.values());
  }

  getAllMeta(): Record<AudioCueKey, CustomAudioClipMeta | null> {
    const result = {} as Record<AudioCueKey, CustomAudioClipMeta | null>;
    for (const def of AUDIO_CUE_DEFINITIONS) {
      const clip = this.memoryCache.get(def.key);
      result[def.key] = clip
        ? {
            key: clip.key,
            fileName: clip.fileName,
            mimeType: clip.mimeType,
            size: clip.size,
            updatedAt: clip.updatedAt,
          }
        : null;
    }
    return result;
  }

  async saveClip(key: AudioCueKey, file: File): Promise<CustomAudioClipRecord> {
    const dataUrl = await readFileAsDataUrl(file);
    const record: CustomAudioClipRecord = {
      key,
      fileName: file.name,
      mimeType: file.type || 'audio/mpeg',
      size: file.size,
      dataUrl,
      updatedAt: Date.now(),
    };
    this.memoryCache.set(key, record);
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Keep memory cache even if IDB fails
    }
    return record;
  }

  async importSyncedClips(clips: CustomAudioClipRecord[]): Promise<void> {
    this.memoryCache.clear();
    for (const clip of clips) {
      this.memoryCache.set(clip.key, clip);
    }
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      for (const clip of clips) {
        store.put(clip);
      }
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore IDB errors in isolated popup windows
    }
  }

  async removeClip(key: AudioCueKey): Promise<void> {
    this.memoryCache.delete(key);
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(key);
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore
    }
  }

  async clearAll(): Promise<void> {
    this.memoryCache.clear();
    try {
      const db = await openDb();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // Ignore
    }
  }

  async bulkImportAudioFiles(
    files: FileList | File[]
  ): Promise<{ matched: AudioCueKey[]; unmatched: string[] }> {
    const matched: AudioCueKey[] = [];
    const unmatched: string[] = [];
    const fileArray = Array.from(files);

    for (const file of fileArray) {
      const lowerName = file.name.toLowerCase();
      let foundKey: AudioCueKey | null = null;

      for (const def of AUDIO_CUE_DEFINITIONS) {
        if (def.matchPatterns.some((rx) => rx.test(lowerName))) {
          foundKey = def.key;
          break;
        }
      }

      if (foundKey) {
        await this.saveClip(foundKey, file);
        matched.push(foundKey);
      } else {
        unmatched.push(file.name);
      }
    }

    return { matched, unmatched };
  }
}

export const customAudioStore = new CustomAudioStore();
