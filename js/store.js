// Browser storage: one IndexedDB key-value store. Falls back to memory if IndexedDB is blocked.
(function () {
  const DB = 'wot-tool', STORE = 'kv';
  let dbp = null;
  const mem = {};
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (e) { resolve(null); }
    });
    return dbp;
  }
  async function get(key, fallback) {
    const db = await open();
    if (!db) return key in mem ? mem[key] : fallback;
    return new Promise((resolve) => {
      const r = db.transaction(STORE).objectStore(STORE).get(key);
      r.onsuccess = () => resolve(r.result === undefined ? fallback : r.result);
      r.onerror = () => resolve(fallback);
    });
  }
  async function set(key, value) {
    const db = await open();
    if (!db) { mem[key] = value; return; }
    return new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  }
  window.Store = { get, set };
})();
