const { readJson, writeJson, DATA_DIR } = require('./state-store');
const path = require('path');

const FILE_PATH = path.join(DATA_DIR, 'customers.json');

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
  const raw = readJson('customers', {});
  const out = {};
  for (const [k, v] of Object.entries(raw || {})) out[k] = normalizeRow(v);
  return out;
}

function saveCustomers(map) {
  writeJson('customers', map);
}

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
