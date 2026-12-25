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
    if (fs.existsSync(BAK_PATH)) return JSON.parse(fs.readFileSync(BAK_PATH, 'utf8'));
    return {};
  }
}

function saveCustomers(map) {
  ensureDir();
  const payload = JSON.stringify(map, null, 2);
  if (fs.existsSync(FILE_PATH)) fs.copyFileSync(FILE_PATH, BAK_PATH);
  const tmp = `${FILE_PATH}.tmp`; fs.writeFileSync(tmp, payload, 'utf8'); fs.renameSync(tmp, FILE_PATH); }  function importInventorRows(rows = []) { const map = loadCustomers(); for (const r of rows) { const row = normalizeRow(r); if (row.user_id) map[row.user_id] = row; } saveCustomers(map); return Object.keys(map).length; }  module.exports = { loadCustomers, saveCustomers, importInventorRows, normalizeRow, FILE_PATH }; ```  ### 4. `bot-khach/index.js` (gộp `/bill` `+`/`-`, `/hoantien` alias, `/xoadulieu`, `/checkhang`, `/flex` phân trang, `/giaoacc`, `/test_vip`, web auto point, DM quà + cron đa server)  ```js const { Events, MessageFlags, SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle, } = require('discord.js'); const cfg = require('./config/vip.json'); const { loadCustomers, saveCustomers } = require('./storage');  const ALL_VIP_ROLES = [ ...cfg.tiers.map((t) => t.roleId), '1576307133270728745', '1576307404050792529', '1576307620233613524', '1576308735901704375', '1576308490736242819', '1576308561514860714', '1576307714353795294', ];  const isOwner = (id) => cfg.owners.includes(String(id)); const formatVnd = (n) => `${(Number(n) || 0).toLocaleString('vi-VN')}đ`;

function parseSignedAmount(raw) {
  const cleaned = String(raw || '').replace(/[\s_,đĐ]/g, '');
  const m = cleaned.match(/^([+-]?)(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const sign = m[1] === '-' ? -1 : 1;
  const abs = Math.round(Number(m[2]));
  if (!Number.isFinite(abs) || abs <= 0) return null;
  return { sign, abs };
}

function resolveTier(total) {
  let current = cfg.tiers[0];
  for (const t of cfg.tiers) {
    if (total >= t.min) current = t;
  }
  return current;
}

async function syncVipRole(guild, userId, roleId) {
  if (!guild) return;
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return;
  const removeIds = ALL_VIP_ROLES.filter((id) => id !== roleId && member.roles.cache.has(id));
  if (removeIds.length) await member.roles.remove(removeIds).catch(() => {});
  if (roleId && !member.roles.cache.has(roleId)) await member.roles.add(roleId).catch(() => {});
}

function applyBillDelta(userId, rawAmount, code, title, sourceLabel = '') {
  const parsed = parseSignedAmount(rawAmount);
  if (!parsed) return { error: 'Số tiền không hợp lệ (VD: 150000, +150000, -150000).' };

  const db = loadCustomers();
  const nowUnix = Math.floor(Date.now() / 1000);
  const existing = db[userId];
  const isRefund = parsed.sign < 0;
  if (isRefund && !existing) return { error: `Khách <@${userId}> chưa có dữ liệu để trừ/hoàn.` };  const prevTotal = existing ? existing.tong_tien : 0; const newTotal = isRefund ? Math.max(0, prevTotal - parsed.abs) : prevTotal + parsed.abs; const newCount = isRefund ? Math.max(0, (existing?.so_don \vert{}\vert{} 0) - 1) : (existing?.so_don \vert{}\vert{} 0) + 1; const logIndex = (existing?.so_don \vert{}\vert{} 0) + 1;  const tier = newTotal > 0 ? resolveTier(newTotal) : null; const targetRoleId = tier ? tier.roleId : cfg.defaultRoleId;  const prevMaxTier = existing?.hang_cao_nhat ? cfg.tiers.find((t) => `<@&${t.roleId}>` === existing.hang_cao_nhat)?.tier || 0
    : 0;
  const newMaxTier = isRefund ? (tier ? tier.tier : 0) : Math.max(prevMaxTier, tier ? tier.tier : 0);
  const maxRoleMention = newMaxTier > 0
    ? `<@&${cfg.tiers.find((t) => t.tier === newMaxTier)?.roleId \vert{}\vert{} targetRoleId}>` : `<@&${cfg.defaultRoleId}>`;

  const entry = isRefund
    ? `🔄 ${code} • Hoàn tiền: ${title} — -${formatVnd(parsed.abs)} (#${nowUnix})`
    : `${code} •${title} — ${formatVnd(parsed.abs)}${sourceLabel}`;

  const oldJson = existing?.lich_su_json ? existing.lich_su_json.replace(/^\{|\}$/g, '') : '';
  const newJsonEntry = `"d${logIndex}":${JSON.stringify(entry)}`;

  db[userId] = {
    id: existing?.id || userId,
    user_id: userId,
    tong_tien: newTotal,
    lich_su_mua: existing?.lich_su_mua ? `${entry} \vert{}${existing.lich_su_mua}` : entry,
    hang_vip: `<@&${targetRoleId}>`, so_don: newCount, lich_su_json: `{${oldJson ? `${newJsonEntry},${oldJson}` : newJsonEntry}}`,
    trang_xem: 1,
    last_buy_unix: isRefund ? (existing?.last_buy_unix || nowUnix) : nowUnix,
    role_id_hien_tai: tier ? tier.roleId : '',
    da_nhac_30d: 'false',
    hang_cao_nhat: maxRoleMention,
    updated_at: new Date().toISOString(),
    created_at: existing?.created_at || new Date().toISOString(),
  };
  saveCustomers(db);

  return {
    isRefund,
    abs: parsed.abs,
    newTotal,
    newCount,
    tier,
    targetRoleId,
    upgraded: !isRefund && tier && tier.tier > prevMaxTier,
  };
}

function getHistoryEntries(row) {
  if (!row?.lich_su_json) return [];
  try {
    const obj = JSON.parse(row.lich_su_json);
    return Object.keys(obj)
      .map((k) => ({ n: Number(k.replace('d', '')) || 0, text: obj[k] }))
      .sort((a, b) => b.n - a.n)
      .map((x) => x.text);
  } catch {
    return row.lich_su_mua ? row.lich_su_mua.split(' | ') : [];
  }
}

function buildFlexEmbed(user, row, page = 1) {
  const entries = getHistoryEntries(row);
  const perPage = 5;
  const totalPages = Math.max(1, Math.ceil(entries.length / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const slice = entries.slice((safePage - 1) * perPage, safePage * perPage);

  const curRole = row?.hang_vip || `<@&${cfg.defaultRoleId}>`; const maxRole = row?.hang_cao_nhat \vert{}\vert{} curRole; const total = row?.tong_tien \vert{}\vert{} 0; const orders = row?.so_don \vert{}\vert{} 0;  const embed = new EmbedBuilder() .setTitle('THÔNG TIN KHÁCH HÀNG') .setColor('#fced77') .setThumbnail(user.displayAvatarURL()) .setDescription( `<@${user.id}>\
