const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.BOT_DATA_DIR || path.join(__dirname, '..', 'data');
const GIST_ID = process.env.GIST_ID || '';
const GIST_TOKEN = process.env.GITHUB_GIST_TOKEN || '';

const memCache = new Map();
let flushTimer = null;
const dirtyFiles = new Set();

function useGist() {
  return Boolean(GIST_ID && GIST_TOKEN && typeof fetch === 'function');
}

function fileName(name) {
  return `${name}.json`;
}

function filePath(name) {
  return path.join(DATA_DIR, fileName(name));
}

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function readJson(name, fallback = {}) {
  const fn = fileName(name);
  if (memCache.has(fn)) return structuredClone(memCache.get(fn));

  ensureDir();
  const fp = filePath(name);
  const bak = `${fp}.bak`;
  let data = structuredClone(fallback);
  if (fs.existsSync(fp)) {
    try {
      data = JSON.parse(fs.readFileSync(fp, 'utf8'));
    } catch {
      if (fs.existsSync(bak)) data = JSON.parse(fs.readFileSync(bak, 'utf8'));
    }
  }
  memCache.set(fn, data);
  return structuredClone(data);
}

async function flushGist() {
  if (!useGist() || !dirtyFiles.size) return;
  const batch = Array.from(dirtyFiles);
  const files = {};
  for (const fn of batch) {
    const val = memCache.get(fn);
    if (val !== undefined) files[fn] = { content: JSON.stringify(val, null, 2) };
  }
  dirtyFiles.clear();

  try {
    const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${GIST_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'GainAndIBot',
      },
      body: JSON.stringify({ files }),
    });
    if (!res.ok) {
      for (const fn of batch) dirtyFiles.add(fn);
    }
  } catch {
    for (const fn of batch) dirtyFiles.add(fn);
  }
}

function scheduleGistFlush() {
  if (!useGist()) return;
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flushGist, 2500);
}

function writeJson(name, data) {
  const fn = fileName(name);
  memCache.set(fn, structuredClone(data));

  ensureDir();
  const fp = filePath(name);
  const bak = `${fp}.bak`;
  const tmp = `${fp}.tmp`;
  const payload = JSON.stringify(data, null, 2);
  if (fs.existsSync(fp)) fs.copyFileSync(fp, bak);
  fs.writeFileSync(tmp, payload, 'utf8');
  fs.renameSync(tmp, fp);

  dirtyFiles.add(fn);
  scheduleGistFlush();
}

function patchKey(name, key, patchFnOrObj, fallback = {}) {
  const doc = readJson(name, fallback);
  const prev = doc[key] ?? {};
  const next = typeof patchFnOrObj === 'function' ? patchFnOrObj(prev) : { ...prev, ...patchFnOrObj };
  doc[key] = next;
  writeJson(name, doc);
  return next;
}

async function hydrateFromGist(names = ['customers', 'banggia', 'gifts_log', 'overrides']) {
  if (!useGist()) return;
  const res = await fetch(`https://api.github.com/gists/${GIST_ID}`, {
    headers: {
      Authorization: `Bearer ${GIST_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'GainAndIBot',
    },
  }).catch(() => null);
  if (!res || !res.ok) return;
  const json = await res.json().catch(() => null);
  if (!json?.files) return;

  ensureDir();
  for (const name of names) {
    const fn = fileName(name);
    const content = json.files[fn]?.content;
    if (!content) continue;
    try {
      const parsed = JSON.parse(content);
      memCache.set(fn, parsed);
      fs.writeFileSync(filePath(name), JSON.stringify(parsed, null, 2), 'utf8');
    } catch {}
  }
}

module.exports = { DATA_DIR, readJson, writeJson, patchKey, hydrateFromGist, flushGist };
