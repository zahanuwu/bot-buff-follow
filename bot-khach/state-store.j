const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.BOT_DATA_DIR || path.join(__dirname, '..', 'data');

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function filePath(name) {
  return path.join(DATA_DIR, `${name}.json`);
}

function readJson(name, fallback = {}) {
  ensureDir();
  const fp = filePath(name);
  const bak = `${fp}.bak`;
  if (!fs.existsSync(fp)) return structuredClone(fallback);
  try {
    return JSON.parse(fs.readFileSync(fp, 'utf8'));
  } catch {
    if (fs.existsSync(bak)) return JSON.parse(fs.readFileSync(bak, 'utf8'));
    return structuredClone(fallback);
  }
}

function writeJson(name, data) {
  ensureDir();
  const fp = filePath(name);
  const bak = `${fp}.bak`;
  const tmp = `${fp}.tmp`;
  const payload = JSON.stringify(data, null, 2);
  if (fs.existsSync(fp)) fs.copyFileSync(fp, bak);
  fs.writeFileSync(tmp, payload, 'utf8');
  fs.renameSync(tmp, fp);
}

// Chỉ cập nhật/merge đúng 1 key trong file (không đụng các key khác)
function patchKey(name, key, patchFnOrObj, fallback = {}) {
  const doc = readJson(name, fallback);
  const prev = doc[key] ?? {};
  const next = typeof patchFnOrObj === 'function'
    ? patchFnOrObj(prev)
    : { ...prev, ...patchFnOrObj };
  doc[key] = next;
  writeJson(name, doc);
  return next;
}

function deleteKey(name, key, fallback = {}) {
  const doc = readJson(name, fallback);
  delete doc[key];
  writeJson(name, doc);
}

module.exports = { DATA_DIR, readJson, writeJson, patchKey, deleteKey };
