const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.BOT_DATA_DIR || path.join(__dirname, '..', 'data');
const FILE_PATH = path.join(DATA_DIR, 'customers.json');
const BAK_PATH = path.join(DATA_DIR, 'customers.backup.json');

function ensureDir() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function normalizeRow(row = {}) {
  return {
    id: String(row.id ?? row.user_id ?? ''),
    user_id: String(row.user_id ?? ''),
    tong_tien: Number(row.tong_tien ?? 0) || 0,
    lich_su_mua: String(row.lich_su_mua ?? ''),
    hang_vip: String(row.hang_vip ?? ''),
    so_don: Number(row.so_don ?? 0) || 0,
    lich_su_json: String(row.lich_su_json ?? row.dbcol_lich_su_json ?? ''),
    trang_xem: Number(row.trang_xem ?? 1) || 1,
    last_buy_unix: Number(row.last_buy_unix ?? 0) || 0,
    role_id_hien_tai: String(row.role_id_hien_tai ?? ''),
    da_nhac_30d: String(row.da_nhac_30d ?? 'false'),
    hang_cao_nhat: String(row.hang_cao_nhat ?? ''),
    updated_at: row.updated_at || new Date().toISOString(),
    created_at: row.created_at || new Date().toISOString(),
  };
}

function loadCustomers() {
  ensureDir();
  if (!fs.existsSync(FILE_PATH)) return {};
  try {
    const raw = JSON.parse(fs.readFileSync(FILE_PATH, 'utf8'));
    const out = {};
    for (const [k, v] of Object.entries(raw || {})) out[k] = normalizeRow(v);
    return out;
  } catch {
    if (fs.existsSync(BAK_PATH)) {
      return JSON.parse(fs.readFileSync(BAK_PATH, 'utf8'));
    }
    return {};
  }
}

function saveCustomers(map) {
  ensureDir();
  const payload = JSON.stringify(map, null, 2);
  if (fs.existsSync(FILE_PATH)) fs.copyFileSync(FILE_PATH, BAK_PATH);
  const tmp = `${FILE_PATH}.tmp`;
  fs.writeFileSync(tmp, payload, 'utf8');
  fs.renameSync(tmp, FILE_PATH);
}

// Import 1 lần từ file JSON export của Inventor (nếu có)
function importInventorRows(rows = []) {
  const map = loadCustomers();
  for (const r of rows) {
    const row = normalizeRow(r);
    if (row.user_id) map[row.user_id] = row;
  }
  saveCustomers(map);
  return Object.keys(map).length;
}

module.exports = { loadCustomers, saveCustomers, importInventorRows, normalizeRow, FILE_PATH };
