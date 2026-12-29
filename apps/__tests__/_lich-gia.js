/* Chạy apps/Code.gs THẬT trên Google giả, đủ cho kho lịch (53-teaching-store.gs). Dùng chung: teaching-store.test.js và
   tests/e2e/suites/lich-google-sheet.mjs. Không phải file test. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

module.exports = function taoAppsScript(users) {
  const dem = { xacThuc: 0, moSheet: 0, docO: 0 };
  const tabs = {};
  const doi = (v) => (typeof v === 'string' && v[0] === "'" ? v.slice(1) : v); // Sheet bỏ dấu ' đầu ô
  function mkTab(name) {
    const t = { name, rows: [], maxRows: 5, maxCols: 26 };
    t.getRange = (r, c, nr = 1, nc = 1) => {
      if (r + nr - 1 > t.maxRows || c + nc - 1 > t.maxCols) throw new Error('Vùng ngoài trang tính');
      const doc = () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => { const v = (t.rows[r + i - 1] || [])[c + j - 1]; return v === undefined ? '' : v; }));
      const R = {
        setValues: (v) => {
          if (v.length !== nr || v.some((x) => x.length !== nc)) throw new Error('setValues sai cỡ');
          v.forEach((x, i) => x.forEach((y, j) => { if (typeof y === 'string' && y.length > 50000) throw new Error('Ô quá 50.000 ký tự'); (t.rows[r + i - 1] = t.rows[r + i - 1] || [])[c + j - 1] = doi(y); }));
          return R;
        },
        setFontWeight: () => R,
        getValues: () => { dem.docO += nr * nc; return doc(); },
        getDisplayValues: () => { dem.docO += nr * nc; return doc().map((x) => x.map((v) => (v instanceof Date ? 'DATE' : String(v)))); },
      };
      return R;
    };
    Object.assign(t, { getLastRow: () => t.rows.length, getMaxRows: () => t.maxRows, getMaxColumns: () => t.maxCols, setFrozenRows() {},
      deleteColumns: (a, n) => { t.maxCols -= n; }, insertRowsAfter: (a, n) => { t.maxRows += n; }, getName: () => name, getParent: () => file, appendRow: (v) => t.rows.push(v.map(doi)) });
    return t;
  }
  const file = { getId: () => 'MAIN', getSheetByName: (n) => tabs[n] || null, insertSheet: (n) => (tabs[n] = mkTab(n)), getSheets: () => Object.values(tabs) };
  const cache = new Map();
  const giu = (k, v) => { if (Buffer.byteLength(String(v)) > 100000) throw new Error('Argument too large'); cache.set(k, String(v)); };
  let khoa = false;
  const lock = { waitLock() { if (khoa) throw new Error('khoá lồng nhau'); khoa = true; }, releaseLock() { khoa = false; } };
  const ctx = {
    console: { log() {}, warn() {}, error() {} }, Date, JSON, Math, Set, Map, String, Number, Array, Object, Error, encodeURIComponent,
    SpreadsheetApp: { openById: () => { dem.moSheet++; return file; }, flush() {} },
    CacheService: { getScriptCache: () => ({ get: (k) => (cache.has(k) ? cache.get(k) : null), put: giu, remove: (k) => cache.delete(k),
      getAll: (ks) => Object.fromEntries(ks.filter((k) => cache.has(k)).map((k) => [k, cache.get(k)])), putAll: (o) => Object.entries(o).forEach(([k, v]) => giu(k, v)) }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty() {} }) },
    LockService: { getScriptLock: () => lock, getUserLock: () => lock },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType: () => ({ text: t }) }) },
    Utilities: { DigestAlgorithm: { SHA_256: 1 }, computeDigest: (a, s) => [...crypto.createHash('sha256').update(s).digest()], base64EncodeWebSafe: (b) => Buffer.from(b).toString('base64url'),
      base64DecodeWebSafe: (s) => [...Buffer.from(s, 'base64url')], newBlob: (b) => ({ getDataAsString: () => Buffer.from(b).toString('utf8') }), formatDate: () => '20261229', getUuid: () => crypto.randomUUID() },
    UrlFetchApp: { fetch: (url) => {
      dem.xacThuc++;
      const u = users[decodeURIComponent(url.split('/users/')[1])];
      const f = {};
      Object.entries(u || {}).forEach(([k, v]) => { f[k] = typeof v === 'boolean' ? { booleanValue: v } : { stringValue: v }; });
      return { getResponseCode: () => (u ? 200 : 403), getContentText: () => JSON.stringify({ fields: f }) };
    } },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8') + '\n;this.__h = handleRequest_; this.__tiet = teachingPeriods_; this.__khongDay = TEACHING_NO_CLASS;', ctx);
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = (uid) => 'h.' + Buffer.from(JSON.stringify({ user_id: uid, aud: 'data-ic3', exp })).toString('base64url') + '.s';
  return { dem, tabs, cache, token, ctx, goi: (p) => JSON.parse(JSON.stringify(ctx.__h(JSON.parse(JSON.stringify(p))))) };
};
