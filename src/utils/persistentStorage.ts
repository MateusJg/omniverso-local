import { ChatMessage } from '../types/models';

const DB_NAME = 'OmniVerso_DB_v2';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';

const STORAGE_KEY_MESSAGES = 'omnimatrix_chat_messages_v1';
const STORAGE_KEY_ACTIVE_MODEL = 'omnimatrix_active_model_v1';

// Singleton IDBDatabase connection pool to avoid opening dangling connections on every read/write
let dbInstance: IDBDatabase | null = null;
let dbOpenPromise: Promise<IDBDatabase> | null = null;

function getDatabase(): Promise<IDBDatabase> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.reject(new Error('IndexedDB no soportado en este entorno'));
  }

  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }

  if (dbOpenPromise) {
    return dbOpenPromise;
  }

  dbOpenPromise = new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => {
      dbInstance = request.result;
      dbInstance.onversionchange = () => {
        dbInstance?.close();
        dbInstance = null;
        dbOpenPromise = null;
      };
      dbInstance.onerror = () => {
        dbInstance = null;
        dbOpenPromise = null;
      };
      resolve(dbInstance);
    };

    request.onerror = () => {
      dbOpenPromise = null;
      reject(request.error);
    };
  });

  return dbOpenPromise;
}

// Get item from IndexedDB using singleton connection
async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await getDatabase();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(key);

      request.onsuccess = () => {
        resolve((request.result as T) ?? null);
      };

      request.onerror = () => {
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

// Set item in IndexedDB using singleton connection
async function idbSet<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = await getDatabase();
    return new Promise((resolve) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(value, key);

      request.onsuccess = () => {
        resolve(true);
      };

      request.onerror = () => {
        resolve(false);
      };
    });
  } catch {
    return false;
  }
}

/**
 * Persists chat messages with high quota capacity in IndexedDB,
 * while maintaining an up-to-date localStorage mirror of recent turns.
 */
export async function persistMessages(messages: ChatMessage[]): Promise<void> {
  // 1. Persist full messages with raw attachments in IndexedDB (>100MB capacity)
  await fetch(`/api/state/${STORAGE_KEY_MESSAGES}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({value:messages})}).catch(console.error);
  await idbSet(STORAGE_KEY_MESSAGES, messages);

  // 2. Synchronize up-to-date mirror in LocalStorage without arbitrary count freezes
  try {
    // Keep up to 30 most recent messages in localStorage mirror to prevent exceeding browser quota
    const recentMessages = messages.slice(-30);
    const lightweightCopy = recentMessages.map((m) => {
      if (!m.attachments || m.attachments.length === 0) return m;
      return {
        ...m,
        attachments: m.attachments.map((a) => ({
          name: a.name,
          type: a.type,
          size: a.size,
          category: a.category,
          // Only preserve compact base64; omit giant data URLs to prevent quota crashes
          base64Data: a.base64Data && a.base64Data.length < 8000 ? a.base64Data : '',
        })),
      };
    });
    localStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(lightweightCopy));
  } catch (err) {
    console.warn('[Storage] LocalStorage mirror quota reached, persisted securely in IndexedDB:', err);
  }
}

/**
 * Loads messages prioritizing IndexedDB, falling back seamlessly to LocalStorage.
 */
export async function loadPersistedMessages(): Promise<ChatMessage[]> {
  try {
    const r=await fetch(`/api/state/${STORAGE_KEY_MESSAGES}`);if(r.ok){const d=await r.json();if(Array.isArray(d.value))return d.value;}
    // 1. Try IndexedDB first
    const fromIdb = await idbGet<ChatMessage[]>(STORAGE_KEY_MESSAGES);
    if (fromIdb && Array.isArray(fromIdb) && fromIdb.length > 0) {
      return fromIdb;
    }
  } catch (err) {
    console.warn('[Storage] IndexedDB read error, falling back to localStorage:', err);
  }

  // 2. Fallback to LocalStorage
  try {
    const saved = localStorage.getItem(STORAGE_KEY_MESSAGES);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('[Storage] Error loading from localStorage', e);
  }

  return [];
}

/**
 * Persists active model preference.
 */
export async function persistActiveModel(modelId: string): Promise<void> {
  await fetch(`/api/state/${STORAGE_KEY_ACTIVE_MODEL}`,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({value:modelId})}).catch(console.error);
  await idbSet(STORAGE_KEY_ACTIVE_MODEL, modelId);
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVE_MODEL, modelId);
  } catch {
    // ignore
  }
}

/**
 * Loads active model preference.
 */
export async function loadPersistedActiveModel(): Promise<string | null> {
  const r=await fetch(`/api/state/${STORAGE_KEY_ACTIVE_MODEL}`).catch(()=>null);if(r?.ok){const d=await r.json();if(typeof d.value==="string")return d.value;}
  const fromIdb = await idbGet<string>(STORAGE_KEY_ACTIVE_MODEL);
  if (fromIdb) return fromIdb;
  try {
    return localStorage.getItem(STORAGE_KEY_ACTIVE_MODEL);
  } catch {
    return null;
  }
}
