import { t } from './i18n.js';

const DB_NAME = 'profesor-outbox';
const DB_VERSION = 1;
const STORE = 'queue';
const SYNC_TAG = 'profesor-outbox';

let dbPromise = null;
let flushing = false;
let badge = null;
let notify = null;
let afterFlush = null;

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB yok'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

export async function enqueue(entry) {
  const db = await openDb();
  const id = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const req = tx.objectStore(STORE).add({
      url: entry.url,
      payload: entry.payload,
      headers: entry.headers || {},
      label: entry.label || '',
      createdAt: Date.now()
    });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  requestBackgroundSync();
  await refreshBadge();
  return id;
}

export async function pendingCount() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).count();
    req.onsuccess = () => resolve(req.result || 0);
    req.onerror = () => reject(req.error);
  });
}

async function entries() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

async function removeEntry(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function offline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function networkError(err) {
  return Boolean(
    err &&
      (err.name === 'TypeError' ||
        /Failed to fetch|NetworkError|Load failed|fetch failed/i.test(
          err.message || ''
        ))
  );
}

export async function postOrQueue(url, payload, options = {}) {
  const request = {
    url,
    payload,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    label: options.label || ''
  };
  if (offline()) {
    await enqueue(request);
    return { queued: true };
  }
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: request.headers,
      body: JSON.stringify(payload)
    });
  } catch (err) {
    if (networkError(err)) {
      await enqueue(request);
      return { queued: true };
    }
    throw err;
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    const err = new Error(data.error || t('app.work.failed'));
    err.status = res.status;
    err.code = data.code || '';
    err.data = data;
    throw err;
  }
  return { ...data, queued: false };
}

export async function flushQueue() {
  if (flushing || offline()) return { sent: 0, dropped: 0, remaining: await safePending() };
  flushing = true;
  let sent = 0;
  let dropped = 0;
  let remaining = 0;
  const refs = [];
  try {
    const list = await entries();
    for (const entry of list) {
      let res;
      try {
        res = await fetch(entry.url, {
          method: 'POST',
          credentials: 'same-origin',
          headers: entry.headers || { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry.payload)
        });
      } catch {
        break;
      }
      if (res.ok) {
        let data = {};
        try {
          data = await res.json();
        } catch {}
        if (data.refNo) refs.push(data.refNo);
        await removeEntry(entry.id);
        sent += 1;
        continue;
      }
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        await removeEntry(entry.id);
        dropped += 1;
        continue;
      }
      break;
    }
    remaining = await safePending();
    if (notify) {
      if (sent) {
        notify(
          t('app.queue.sent', undefined, {
            count: sent,
            refs: refs.length ? ` · ${refs.join(', ')}` : ''
          }),
          'good'
        );
      }
      if (dropped) notify(t('app.queue.dropped', undefined, { count: dropped }), 'bad');
    }
    if (sent && typeof afterFlush === 'function') afterFlush(refs);
  } finally {
    flushing = false;
    await refreshBadge();
  }
  return { sent, dropped, remaining };
}

async function safePending() {
  try {
    return await pendingCount();
  } catch {
    return 0;
  }
}

function requestBackgroundSync() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready
    .then((reg) => {
      if (reg.sync && reg.sync.register) reg.sync.register(SYNC_TAG).catch(() => {});
    })
    .catch(() => {});
}

function ensureBadge() {
  if (badge || typeof document === 'undefined') return badge;
  badge = document.createElement('div');
  badge.className = 'offline-queue';
  badge.setAttribute('role', 'status');
  badge.setAttribute('aria-live', 'polite');
  badge.hidden = true;
  document.body.appendChild(badge);
  return badge;
}

async function refreshBadge() {
  const el = ensureBadge();
  if (!el) return;
  let count = 0;
  try {
    count = await pendingCount();
  } catch {
    count = 0;
  }
  const disconnected = offline();
  el.hidden = !disconnected && !count;
  if (el.hidden) {
    el.textContent = '';
    return;
  }
  const parts = [];
  if (disconnected) parts.push(t('app.queue.offline'));
  if (count) parts.push(t('app.queue.pending', undefined, { count }));
  el.textContent = parts.join(' · ');
  el.dataset.count = String(count);
}

export function initOfflineQueue(options = {}) {
  notify = typeof options.notify === 'function' ? options.notify : null;
  afterFlush = typeof options.onFlush === 'function' ? options.onFlush : null;
  ensureBadge();
  window.addEventListener('online', () => {
    refreshBadge();
    flushQueue();
  });
  window.addEventListener('offline', refreshBadge);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data && event.data.type === 'profesor-flush-queue') {
        refreshBadge();
        flushQueue();
      }
    });
  }
  refreshBadge().then(() => {
    if (!offline()) flushQueue();
  });
}
