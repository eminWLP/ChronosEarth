const DB_NAME = 'terra-intel-3d-db';
const STORE_NAME = 'intel-cache';
const DB_VERSION = 2;

export interface CacheRecord<T> {
  key: string;
  savedAt: number;
  payload: T;
}

let dbPromise: Promise<IDBDatabase | null> | null = null;
let dbFactoryRef: IDBFactory | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window) || !window.indexedDB) {
    return Promise.resolve(null);
  }
  if (dbFactoryRef !== window.indexedDB) {
    dbFactoryRef = window.indexedDB;
    dbPromise = null;
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };
      req.onblocked = () => {
        console.warn('IndexedDB açılışı başka bir sekme tarafından engellendi.');
        dbPromise = null;
        resolve(null);
      };
      req.onerror = () => {
        console.warn('IndexedDB açılamadı:', req.error);
        dbPromise = null;
        resolve(null);
      };
    } catch (err) {
      console.warn('IndexedDB başlatma hatası:', err);
      dbPromise = null;
      resolve(null);
    }
  });
  return dbPromise;
}

export async function idbGet<T>(key: string): Promise<CacheRecord<T> | null> {
  const db = await openDatabase();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as CacheRecord<T>) || null);
      req.onerror = () => {
        console.warn('IndexedDB okuma hatası:', key, req.error);
        resolve(null);
      };
      tx.onabort = () => {
        console.warn('IndexedDB okuma işlemi iptal edildi:', key);
        resolve(null);
      };
    } catch (err) {
      console.warn('IndexedDB okuma istisnası:', key, err);
      resolve(null);
    }
  });
}

export async function idbSet<T>(key: string, payload: T): Promise<void> {
  const db = await openDatabase();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ key, savedAt: Date.now(), payload } satisfies CacheRecord<T>);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        console.warn('IndexedDB yazma hatası:', key, tx.error);
        resolve();
      };
      tx.onabort = () => {
        console.warn('IndexedDB yazma işlemi iptal edildi:', key);
        resolve();
      };
    } catch (err) {
      console.warn('IndexedDB yazma istisnası:', key, err);
      resolve();
    }
  });
}
