/**
 * storage.js — Hybrid Storage: Memory Cache + Google Sheets (GAS) sync
 *
 * ทุก operation ทำงาน synchronous กับ memory cache ทันที
 * แล้ว sync ขึ้น Google Sheets ใน background
 * ถ้าไม่ได้ตั้งค่า GAS_URL → fallback ไปใช้ localStorage
 */

const KEYS = {
  TB:          'TB',
  COMMISSION:  'Commission',
  AR:          'AR',
  TRUST:       'Trust',
  VAT:         'VAT',
  WHT:         'WHT',
  EMPLOYEE:    'Employee',
  DOCS:        'Docs',
  MONTHEND:    'Monthend',
  INSURERS:    'Insurers',
  EMP_MASTER:  'EmpMaster',
};

// In-memory cache — สิ่งที่ UI อ่านตลอดเวลา
const _cache = {};

// ─── Initializer (เรียกตอน app เริ่ม) ────────────────────────────────────────
async function initStorage() {
  Object.values(KEYS).forEach(k => { _cache[k] = []; });

  if (!USE_CLOUD) {
    // Offline mode: load from localStorage
    Object.values(KEYS).forEach(k => {
      try {
        const raw = localStorage.getItem('asb_' + k);
        _cache[k] = raw ? JSON.parse(raw) : [];
      } catch { _cache[k] = []; }
    });
    return;
  }

  // Cloud mode: load from Google Sheets
  showLoading(true, 'กำลังโหลดข้อมูลจาก Google Sheets…');
  try {
    const resp = await fetch(`${GAS_URL}?action=getAll&t=${Date.now()}`);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const result = await resp.json();

    if (result.ok) {
      Object.values(KEYS).forEach(k => {
        _cache[k] = Array.isArray(result.data[k]) ? result.data[k] : [];
      });
      _saveLocalBackup();
    } else {
      throw new Error(result.error || 'GAS error');
    }
  } catch (e) {
    console.warn('Cloud load failed, falling back to localStorage:', e);
    Object.values(KEYS).forEach(k => {
      try {
        const raw = localStorage.getItem('asb_' + k);
        _cache[k] = raw ? JSON.parse(raw) : [];
      } catch { _cache[k] = []; }
    });
    showToast('ใช้ข้อมูลสำรองในเครื่อง — ตรวจสอบ GAS_URL ใน config.js', 'warning');
  } finally {
    showLoading(false);
  }
}

// ─── Read (synchronous) ───────────────────────────────────────────────────────
function storageGet(key) {
  return Array.isArray(_cache[key]) ? _cache[key] : [];
}

// ─── Write (sync cache → async GAS) ──────────────────────────────────────────
function storageSet(key, data) {
  _cache[key] = Array.isArray(data) ? data : [];
  _saveLocalBackup();
  if (USE_CLOUD) _gasPost({ action: 'setAll', sheet: key, rows: _cache[key] });
}

function storageAdd(key, item) {
  item.id = item.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  if (!_cache[key]) _cache[key] = [];
  _cache[key].push(item);
  _saveLocalBackup();
  if (USE_CLOUD) _gasPost({ action: 'add', sheet: key, data: item });
  return item;
}

function storageDelete(key, id) {
  _cache[key] = (_cache[key] || []).filter(i => i.id !== id);
  _saveLocalBackup();
  if (USE_CLOUD) _gasPost({ action: 'delete', sheet: key, id });
}

function storageUpdate(key, id, updates) {
  _cache[key] = (_cache[key] || []).map(i => i.id === id ? { ...i, ...updates } : i);
  _saveLocalBackup();
  if (USE_CLOUD) _gasPost({ action: 'update', sheet: key, id, data: updates });
}

function storageClear(key) {
  _cache[key] = [];
  _saveLocalBackup();
  if (USE_CLOUD) _gasPost({ action: 'setAll', sheet: key, rows: [] });
}

// ─── Export / Import all ─────────────────────────────────────────────────────
function exportAll() {
  const out = {};
  Object.values(KEYS).forEach(k => { out[k] = storageGet(k); });
  return out;
}

function importAll(obj) {
  if (!obj || typeof obj !== 'object') return false;
  Object.values(KEYS).forEach(k => {
    if (Array.isArray(obj[k])) storageSet(k, obj[k]);
    // Support old format with 'asb_' prefix
    else if (Array.isArray(obj['asb_' + k.toLowerCase()])) storageSet(k, obj['asb_' + k.toLowerCase()]);
  });
  return true;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────
function _saveLocalBackup() {
  try {
    Object.values(KEYS).forEach(k => {
      localStorage.setItem('asb_' + k, JSON.stringify(_cache[k] || []));
    });
  } catch { /* localStorage full — ignore */ }
}

async function _gasPost(payload) {
  try {
    const resp = await fetch(GAS_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const result = await resp.json();
    if (!result.ok) {
      console.warn('GAS sync error:', result.error, payload);
    }
  } catch (e) {
    console.warn('GAS network error:', e.message, payload);
  }
}

// ─── Sync status (force reload from cloud) ───────────────────────────────────
async function syncFromCloud() {
  if (!USE_CLOUD) { showToast('Offline mode — ไม่มี GAS_URL', 'warning'); return; }
  await initStorage();
  showToast('Sync จาก Google Sheets เสร็จแล้ว ✓');
}
