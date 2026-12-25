const {
  Events, MessageFlags, SlashCommandBuilder, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder,
  TextInputBuilder, TextInputStyle,
} = require('discord.js');
const baseCfg = require('./config/vip.json');
const { loadCustomers, saveCustomers } = require('./storage');
const { readJson, writeJson, patchKey } = require('./state-store');

const overrides = readJson('overrides', {});
const cfg = {
  ...baseCfg,
  ...overrides,
  channels: { ...baseCfg.channels, ...(overrides.channels || {}) },
  retention: { ...baseCfg.retention, ...(overrides.retention || {}) },
};

const EMPTY_BANGGIA = {
  header: {
    title: 'Bảng Giá Dịch Vụ',
    description: 'Chọn mục bên dưới.',
    color: '#EFCAD6',
    thumbnailUrl: '',
    tosChannelId: cfg.channels.tos,
  },
  items: {},
};

const ALL_VIP_ROLES = [
  ...cfg.tiers.map((t) => t.roleId),
  '1576307133270728745', '1576307404050792529', '1576307620233613524',
  '1576308735901704375', '1576308490736242819', '1576308561514860714',
  '1576307714353795294',
];

const isOwner = (id) => cfg.owners.includes(String(id));
const formatVnd = (n) => `${(Number(n) || 0).toLocaleString('vi-VN')}đ`;

function getCatalog() {
  return readJson('banggia', EMPTY_BANGGIA);
}

function upsertCatalogItem(key, itemPatch) {
  return patchKey('banggia', 'items', (items) => ({
    ...items,
    [key]: { ...(items[key] || {}), ...itemPatch, updatedAt: new Date().toISOString() },
  }), EMPTY_BANGGIA);
}

function deleteCatalogItem(key) {
  return patchKey('banggia', 'items', (items) => {
    const copy = { ...items };
    delete copy[key];
    return copy;
  }, EMPTY_BANGGIA);
}

function appendGiftLog(entry) {
  const log = readJson('gifts_log', { entries: [] });
  log.entries.unshift({ ...entry, savedAt: new Date().toISOString() });
  writeJson('gifts_log', log);
}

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
  if (isRefund && !existing) return { error: `Khách <@${userId}> chưa có dữ liệu để trừ/hoàn.` };

  const prevTotal = existing ? existing.tong_tien : 0;
  const newTotal = isRefund ? Math.max(0, prevTotal - parsed.abs) : prevTotal + parsed.abs;
  const newCount = isRefund ? Math.max(0, (existing?.so_don || 0) - 1) : (existing?.so_don || 0) + 1;
  const logIndex = (existing?.so_don || 0) + 1;

  const tier = newTotal > 0 ? resolveTier(newTotal) : null;
  const targetRoleId = tier ? tier.roleId : cfg.defaultRoleId;

  const prevMaxTier = existing?.hang_cao_nhat
    ? cfg.tiers.find((t) => `<@&${t.roleId}>` === existing.hang_cao_nhat)?.tier || 0
    : 0;
  const newMaxTier = isRefund ? (tier ? tier.tier : 0) : Math.max(prevMaxTier, tier ? tier.tier : 0);
  const maxRoleMention = newMaxTier > 0
    ? `<@&${cfg.tiers.find((t) => t.tier === newMaxTier)?.roleId || targetRoleId}>`
    : `<@&${cfg.defaultRoleId}>`;

  const entry = isRefund
    ? `🔄 ${code} • Hoàn tiền: ${title} — -${formatVnd(parsed.abs)} (#${nowUnix})`
    : `${code} • ${title} — ${formatVnd(parsed.abs)}${sourceLabel}`;

  const oldJson = existing?.lich_su_json ? existing.lich_su_json.replace(/^\{|\}$/g, '') : '';
  const newJsonEntry = `"d${logIndex}":${JSON.stringify(entry)}`;

  db[userId] = {
    id: existing?.id || userId,
    user_id: userId,
    tong_tien: newTotal,
    lich_su_mua: existing?.lich_su_mua ? `${entry} | ${existing.lich_su_mua}` : entry,
    hang_vip: `<@&${targetRoleId}>`,
    so_don: newCount,
    lich_su_json: `{${oldJson ? `${newJsonEntry},${oldJson}` : newJsonEntry}}`,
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

  const curRole = row?.hang_vip || `<@&${cfg.defaultRoleId}>`;
  const maxRole = row?.hang_cao_nhat || curRole;
  const total = row?.tong_tien || 0;
  const orders = row?.so_don || 0;

  const embed = new EmbedBuilder()
    .setTitle('THÔNG TIN KHÁCH HÀNG')
    .setColor('#fced77')
    .setThumbnail(user.displayAvatarURL())
    .setDescription(
      `<@${user.id}>\n\n` +
      `> Hạng hiện tại: ${curRole}\n` +
      `> Hạng cao nhất: ${maxRole}\n` +
      `> Tổng chi tiêu: **${formatVnd(total)}** • Số đơn: **${orders}**\n` +
      `> TOS: <#${cfg.channels.tos}>\n\n` +
      `**LỊCH SỬ MUA HÀNG**\n${slice.length ? slice.join('\n') : '*(Chưa có lịch sử)*'}`
    )
    .setFooter({ text: `Trang ${safePage}/${totalPages}` });

  const rowCmp = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`flex_p_${user.id}_${safePage - 1}`).setLabel('Trang trước').setStyle(ButtonStyle.Secondary).setDisabled(safePage <= 1),
    new ButtonBuilder().setCustomId(`flex_p_${user.id}_${safePage + 1}`).setLabel('Trang sau').setStyle(ButtonStyle.Primary).setDisabled(safePage >= totalPages)
  );
  return { embeds: [embed], components: [rowCmp] };
}

const botKhachCommands = [
  new SlashCommandBuilder()
    .setName('bill')
    .setDescription('Cộng (+) hoặc trừ/hoàn tiền (-) tích lũy & hạng VIP')
    .addUserOption((o) => o.setName('khach').setDescription('Khách hàng').setRequired(true))
    .addStringOption((o) => o.setName('tien').setDescription('VD: +150000, 150000 hoặc -150000').setRequired(true))
    .addStringOption((o) => o.setName('don').setDescription('Tên đơn hoặc lý do').setRequired(true))
    .addStringOption((o) => o.setName('ma_don').setDescription('Mã đơn (VD: SC001)').setRequired(true)),
  new SlashCommandBuilder()
    .setName('hoantien')
    .setDescription('Alias trừ/hoàn tiền tích lũy')
    .addUserOption((o) => o.setName('khach').setDescription('Khách hàng').setRequired(true))
    .addStringOption((o) => o.setName('tien').setDescription('Số tiền hoàn (VD: 150000 hoặc -150000)').setRequired(true))
    .addStringOption((o) => o.setName('don').setDescription('Tên đơn / lý do').setRequired(true))
    .addStringOption((o) => o.setName('ma_don').setDescription('Mã đơn').setRequired(true)),
  new SlashCommandBuilder()
    .setName('xoadulieu')
    .setDescription('Xóa dữ liệu & reset role của khách')
    .addUserOption((o) => o.setName('khach').setDescription('Khách hàng').setRequired(true)),
  new SlashCommandBuilder()
    .setName('checkhang')
    .setDescription('Kiểm tra hồ sơ khách (chỉ chủ shop)')
    .addUserOption((o) => o.setName('khach_hang').setDescription('Khách hàng').setRequired(true)),
  new SlashCommandBuilder().setName('flex').setDescription('Xem hạng & lịch sử mua hàng của bạn'),
  new SlashCommandBuilder()
    .setName('giaoacc')
    .setDescription('Giao tài khoản vào DM khách')
    .addUserOption((o) => o.setName('khach').setDescription('Khách hàng').setRequired(true))
    .addStringOption((o) => o.setName('san_pham').setDescription('Sản phẩm').setRequired(true))
    .addStringOption((o) => o.setName('ma_don').setDescription('Mã đơn').setRequired(true))
    .addStringOption((o) => o.setName('tai_khoan').setDescription('Tài khoản / Gmail').setRequired(true))
    .addStringOption((o) => o.setName('mat_khau').setDescription('Mật khẩu').setRequired(true))
    .addStringOption((o) => o.setName('mau_giao').setDescription('netflix hoặc để trống').setRequired(false))
    .addStringOption((o) => o.setName('ma_2fa_hoac_pin').setDescription('2FA hoặc PIN').setRequired(false))
    .addStringOption((o) => o.setName('profile').setDescription('Profile Netflix').setRequired(false))
    .addStringOption((o) => o.setName('nhan_vien').setDescription('Nhân viên bàn giao').setRequired(false)),
  new SlashCommandBuilder()
    .setName('test_vip')
    .setDescription('Test DM nhắc 25d hoặc hạ 30d')
    .addStringOption((o) =>
      o.setName('che_do').setDescription('Chế độ').setRequired(true)
        .addChoices({ name: 'nhac25', value: 'nhac25' }, { name: 'ha30', value: 'ha30' })
    ),
];

function registerBotKhach(client) {
  client.on(Events.MessageCreate, async (message) => {
    if (message.channelId !== cfg.autoPointChannelId) return;
    if (!message.author?.bot && !isOwner(message.author?.id)) return;
    const parts = message.content.split('|');
    const p0 = parts[0] || '';
    let userId = '';
    let code = 'WEB';
    let title = 'Đơn Website';
    let amount = '';
    if (p0 === 'ADD_POINTS') {
      userId = parts[1] || '';
      code = parts[3] || 'WEB';
      amount = Number(parts[4]) > 0 ? parts[4] : String((Number(parts[2]) || 0) * 1000);
    } else if (p0 === 'NEW_ORDER') {
      code = parts[1] || 'WEB';
      userId = parts[2] || '';
      title = parts[4] || 'Đơn Website';
      amount = parts[5] || '';
    }
    if (!userId || userId === 'guest') return;
    const res = applyBillDelta(userId, amount, code, title, ' (Web)');
    if (res.error) return;
    await syncVipRole(message.guild, userId, res.targetRoleId);
    await message.channel.send(
      `✅ [AUTO WEB] ${res.isRefund ? '-' : '+'}${formatVnd(res.abs)} cho <@${userId}> (${code}) • Tổng: ${formatVnd(res.newTotal)} | <@&${res.targetRoleId}>`
    );
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (interaction.isButton() && interaction.customId.startsWith('flex_p_')) {
      const [, , targetId, pageStr] = interaction.customId.split('_');
      if (interaction.user.id !== targetId) {
        return interaction.reply({ content: 'Không phải bảng của bạn.', flags: MessageFlags.Ephemeral });
      }
      const user = await client.users.fetch(targetId).catch(() => interaction.user);
      const row = loadCustomers()[targetId];
      return interaction.update(buildFlexEmbed(user, row, Number(pageStr) || 1));
    }

    if (interaction.isButton() && interaction.customId.startsWith('gift_')) {
      if (!isOwner(interaction.user.id)) return;
      const [, slot, buyerId, tierNum] = interaction.customId.split('_');
      const modal = new ModalBuilder().setCustomId(`gift_sub_${slot}_${buyerId}_${tierNum}`).setTitle('Nhập Quà Buyer');
      modal.addComponents(
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('acc').setLabel('TK & MK').setStyle(TextInputStyle.Paragraph).setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('exp').setLabel('Thời hạn').setStyle(TextInputStyle.Short).setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('note').setLabel('PIN / OTP / Ghi chú').setStyle(TextInputStyle.Paragraph).setRequired(false))
      );
      return interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('gift_sub_')) {
      const [, , slot, buyerId, tierNum] = interaction.customId.split('_');
      const tier = cfg.tiers.find((t) => String(t.tier) === tierNum);
      const acc = interaction.fields.getTextInputValue('acc');
      const exp = interaction.fields.getTextInputValue('exp');
      const note = interaction.fields.getTextInputValue('note') || 'Không có';
      const u = await client.users.fetch(buyerId).catch(() => null);
      if (u) {
        await u.send(
          `🎁 Quà **${tier?.name || 'VIP'}** (Gói ${slot})\n` +
          `TK/MK: \`${acc}\`\nHạn: ${exp}\nGhi chú: ${note}`
        ).catch(() => {});
      }
      appendGiftLog({ buyerId, slot, tier: tier?.name || tierNum, exp, note, sentBy: interaction.user.id });
      return interaction.reply({ content: `✅ Đã gửi & lưu log quà cho <@${buyerId}>.`, flags: MessageFlags.Ephemeral });
    }

    if (!interaction.isChatInputCommand()) return;
    const { commandName } = interaction;
    if (['bill', 'hoantien', 'xoadulieu', 'checkhang', 'giaoacc', 'test_vip'].includes(commandName) && !isOwner(interaction.user.id)) {
      return interaction.reply({ content: '⛔ Chỉ chủ shop mới dùng được lệnh này!', flags: MessageFlags.Ephemeral });
    }

    if (commandName === 'flex' || commandName === 'checkhang') {
      const user = commandName === 'checkhang' ? interaction.options.getUser('khach_hang', true) : interaction.user;
      const row = loadCustomers()[user.id];
      const payload = buildFlexEmbed(user, row, 1);
      return interaction.reply({ ...payload, flags: commandName === 'checkhang' ? MessageFlags.Ephemeral : undefined });
    }

    if (commandName === 'xoadulieu') {
      const user = interaction.options.getUser('khach', true);
      const db = loadCustomers();
      const existed = Boolean(db[user.id]);
      delete db[user.id];
      saveCustomers(db);
      await syncVipRole(interaction.guild, user.id, cfg.defaultRoleId);
      return interaction.reply({
        content: existed ? `🧹 Đã xóa dữ liệu <@${user.id}>.` : `ℹ️ Chưa có dữ liệu <@${user.id}>.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (commandName === 'giaoacc') {
      const user = interaction.options.getUser('khach', true);
      const sp = interaction.options.getString('san_pham', true);
      const maDon = interaction.options.getString('ma_don', true);
      const tk = interaction.options.getString('tai_khoan', true);
      const mk = interaction.options.getString('mat_khau', true);
      const mau = (interaction.options.getString('mau_giao') || '').toLowerCase();
      const extra = interaction.options.getString('ma_2fa_hoac_pin') || 'Không có';
      const prof = interaction.options.getString('profile') || 'Theo gói';
      const nv = interaction.options.getString('nhan_vien') || 'Sachi Service';
      const guide = mau === 'netflix'
        ? `Log Netflix: <#${cfg.channels.netflixGuide[0]}> & <#${cfg.channels.netflixGuide[1]}> • Profile: \`${prof}\` • PIN: \`${extra}\``
        : `Log mail: <#${cfg.channels.mailGuide}> • Nuôi mail/Nitro: <#${cfg.channels.nitroMailGuide}> • 2FA: \`${extra}\``;
      await user.send(`📦 **${maDon}** — **${sp}** (NV: ${nv})\nTK: \`${tk}\` | MK: \`${mk}\`\n${guide}\nTOS: <#${cfg.channels.tos}>`).catch(() => null);
      return interaction.reply({ content: `✅ Đã giao DM cho <@${user.id}>.`, flags: MessageFlags.Ephemeral });
    }

    if (commandName === 'bill' || commandName === 'hoantien') {
      const user = interaction.options.getUser('khach', true);
      const rawTien = interaction.options.getString('tien', true);
      const don = interaction.options.getString('don', true);
      const maDon = interaction.options.getString('ma_don', true);
      const input = commandName === 'hoantien' && !rawTien.trim().startsWith('-') ? `-${rawTien}` : rawTien;

      const res = applyBillDelta(user.id, input, maDon, don, '');
      if (res.error) return interaction.reply({ content: `❌ ${res.error}`, flags: MessageFlags.Ephemeral });
      await syncVipRole(interaction.guild, user.id, res.targetRoleId);

      if (res.isRefund) {
        return interaction.reply({
          content: `🔄 Đã trừ -${formatVnd(res.abs)} cho <@${user.id}> • Còn: ${formatVnd(res.newTotal)} | <@&${res.targetRoleId}>`,
          flags: MessageFlags.Ephemeral,
        });
      }

      if (res.upgraded && res.tier) {
        const buyer = await client.users.fetch(user.id).catch(() => null);
        if (buyer) await buyer.send(`🎉 Chúc mừng <@${user.id}> đạt **${res.tier.name}**!`).catch(() => {});
        if (res.tier.gift) {
          const btns = [new ButtonBuilder().setCustomId(`gift_1_${user.id}_${res.tier.tier}`).setLabel('Nhập quà 1').setStyle(ButtonStyle.Primary)];
          if (res.tier.gift.count === 2) btns.push(new ButtonBuilder().setCustomId(`gift_2_${user.id}_${res.tier.tier}`).setLabel('Nhập quà 2').setStyle(ButtonStyle.Success));
          for (const ownerId of cfg.owners) {
            const owner = await client.users.fetch(ownerId).catch(() => null);
            if (owner) {
              await owner.send({
                content: `🎁 Buyer <@${user.id}> lên **${res.tier.name}** (${res.tier.gift.service})`,
                components: [new ActionRowBuilder().addComponents(btns)],
              }).catch(() => {});
            }
          }
        }
      }
      return interaction.reply({
        content: `✅ Đã cộng +${formatVnd(res.abs)} cho <@${user.id}> • Tổng: ${formatVnd(res.newTotal)} | <@&${res.targetRoleId}>`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (commandName === 'test_vip') {
      const mode = interaction.options.getString('che_do', true);
      const u = await client.users.fetch(interaction.user.id).catch(() => null);
      if (u) await u.send(mode === 'nhac25' ? '⏰ Test nhắc 25 ngày giữ hạng.' : '📉 Test hạ 1 bậc hạng 30 ngày.').catch(() => {});
      return interaction.reply({ content: `✅ Đã gửi test ${mode}.`, flags: MessageFlags.Ephemeral });
    }
  });

  setInterval(async () => {
    const db = loadCustomers();
    const nowUnix = Math.floor(Date.now() / 1000);
    let changed = false;
    for (const row of Object.values(db)) {
      if (!row.last_buy_unix || !row.role_id_hien_tai) continue;
      const elapsed = nowUnix - row.last_buy_unix;
      if (elapsed >= cfg.retention.downgradeSeconds) {
        const idx = cfg.tiers.findIndex((t) => t.roleId === row.role_id_hien_tai);
        const nextRole = idx > 0 ? cfg.tiers[idx - 1].roleId : cfg.defaultRoleId;
        for (const [, guild] of client.guilds.cache) await syncVipRole(guild, row.user_id, nextRole);
        row.role_id_hien_tai = nextRole;
        row.hang_vip = `<@&${nextRole}>`;
        row.last_buy_unix = nowUnix;
        row.da_nhac_30d = 'false';
        changed = true;
      } else if (elapsed >= cfg.retention.remindSeconds && row.da_nhac_30d !== 'true') {
        const u = await client.users.fetch(row.user_id).catch(() => null);
        if (u) await u.send('⏰ Còn 5 ngày nữa sẽ hạ 1 bậc hạng VIP nếu không có đơn mới.').catch(() => {});
        row.da_nhac_30d = 'true';
        changed = true;
      }
    }
    if (changed) saveCustomers(db);
  }, cfg.retention.intervalMs);
}

module.exports = {
  registerBotKhach,
  botKhachCommands,
  getCatalog,
  upsertCatalogItem,
  deleteCatalogItem,
  appendGiftLog,
};
