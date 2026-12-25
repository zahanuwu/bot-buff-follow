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
  giftTemplates: { ...baseCfg.giftTemplates, ...(overrides.giftTemplates || {}) },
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

function resolveGiftByRole(roleId, slot = 1) {
  const tpl = cfg.giftTemplates?.[roleId];
  if (!tpl) return null;
  return slot === 2 && tpl.gift2 ? tpl.gift2 : tpl.gift1;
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

function buildFlexEmbed(user, row, page = 1, isAdminCheck = false) {
  const entries = getHistoryEntries(row);
  const perPage = 5;
  const totalPages = Math.max(1, Math.ceil(entries.length / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const slice = entries.slice((safePage - 1) * perPage, safePage * perPage);

  const curRole = row?.hang_vip || `<@&${cfg.defaultRoleId}>`;
  const maxRole = row?.hang_cao_nhat || curRole;
  const total = row?.tong_tien || 0;
  const orders = row?.so_don || 0;

  const desc = isAdminCheck
    ? `**<@${user.id}>**\n\n` +
      `**<a:emoji_41:1576468212051222718> HỒ SƠ THÀNH VIÊN**\n` +
      `> Cấp bậc hiện tại **:** ${curRole}\n` +
      `> Cấp cao nhất đã đạt **:** ${maxRole}\n` +
      `> Tổng chi tiêu **:** ***${formatVnd(total)}***\n` +
      `> Đơn hàng đã mua **:** ***${orders} đơn***\n\n` +
      `**<a:emoji_15:1576198539132928009> 5 ĐƠN GẦN NHẤT <a:emoji_15:1576198539132928009>**\n` +
      `${slice.length ? slice.join('\n') : '*(Chưa có lịch sử mua hàng)*'}`
    : `**<@${user.id}>**\n\n` +
      `**<a:kitty_birth:1584971989020319804> HỒ SƠ THÀNH VIÊN**\n` +
      `> Cấp bậc hiện tại **:** ${curRole}\n` +
      `> Cấp cao nhất đã đạt **:** ${maxRole}\n` +
      `> -# Quy tắc giữ hạng: Cần ít nhất 1 đơn hoàn tất trong 30 ngày. Quá 30 ngày không mua sẽ hạ 1 hạng và thu hồi mã ưu đãi của hạng đó.\n` +
      `> Tổng chi tiêu **:** ***${formatVnd(total)}***\n` +
      `> Đơn hàng đã mua **:** ***${orders} đơn***\n\n` +
      `**<a:heartpuffblue:1584953402851459113> LỊCH SỬ MUA HÀNG <a:heartpuffblue:1584953402851459113> **\n` +
      `${slice.length ? slice.join('\n') : '*(Chưa có lịch sử mua hàng)*'}`;

  const embed = new EmbedBuilder()
    .setTitle(isAdminCheck ? 'KIỂM TRA THÔNG TIN KHÁCH HÀNG' : 'THÔNG TIN KHÁCH HÀNG')
    .setColor('#fced77')
    .setThumbnail(user.displayAvatarURL())
    .setDescription(desc)
    .setFooter({ text: isAdminCheck ? 'Chế độ Admin • Gain & I' : `Trang ${safePage}/${totalPages} • Gain & I` });

  const rowCmp = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`flex_p_${user.id}_${safePage - 1}`).setLabel('Trang trước').setStyle(ButtonStyle.Secondary).setDisabled(safePage <= 1),
    new ButtonBuilder().setCustomId(`flex_p_${user.id}_${safePage + 1}`).setLabel('Trang sau').setStyle(ButtonStyle.Primary).setDisabled(safePage >= totalPages)
  );
  return { embeds: [embed], components: [rowCmp] };
}

function buildNetflixMessage({ sanPham, maDon, tenNv, taiKhoan, matKhau, soProf, soPin }) {
  return (
    `## ꒰ 🍓 ꒱ ₊˚ ${sanPham} - 𝐓𝐡𝐨̂𝐧𝐠 𝐓𝐢𝐧 𝐓𝐚̀𝐢 𝐊𝐡𝐨𝐚̉𝐧 🐰 ⸝⸝\n` +
    `Cảm ơn cậu đã ủng hộ shop nha! Thông tin tài khoản của cậu ở dưới đây nè:\n\n` +
    `<a:gi_athetics:1584972450607927379> **SẢN PHẨM:**\n${sanPham}\n\n` +
    `<a:gi_athetics:1584972450607927379> **MÃ ĐƠN HÀNG:**\n${maDon}\n\n` +
    `<:emoji_50:1576851958017560576> **NHÂN VIÊN BÀN GIAO:**\n${tenNv}\n\n` +
    `> 💌 **𝐄𝐦𝐚𝐢𝐥:** \`${taiKhoan}\`\n` +
    `> 🎀 **𝐌𝐚̣̂𝐭 𝐤𝐡𝐚̂̉𝐮:** \`${matKhau}\`\n` +
    `> 🧸 **𝐏𝐫𝐨𝐟𝐢𝐥𝐞:** \`${soProf}\`\n` +
    `> 🍭 **𝐌𝐚̃ 𝐏𝐈𝐍:** \`${soPin}\`\n\n` +
    `˚ ༘♡ ⋆｡˚ ❀ ˚ ༘♡ ⋆｡˚ ❀ ˚ ༘♡ ⋆｡˚\n` +
    `### 🌸 𝐋𝐮̛𝐮 𝐘́ 𝐗𝐢𝐧𝐡 𝐗𝐚̆́𝐧 𝐊𝐡𝐢 𝐒𝐮̛̉ 𝐃𝐮̣𝐧𝐠 ˚୨୧⋆｡\n` +
    `Để tài khoản luôn ổn định và được bảo hành xuyên suốt, cậu vui lòng **𝐊𝐇𝐎̂𝐍𝐆** làm các điều sau nha:\n\n` +
    `* 🌷 **𝐊𝐇𝐎̂𝐍𝐆** đổi tên, ngôn ngữ tài khoản/profile *(được đổi ngôn ngữ phụ đề nè)*.\n` +
    `* 🧁 **𝐊𝐇𝐎̂𝐍𝐆** đổi email, số điện thoại, thông tin đăng nhập và mật khẩu.\n` +
    `* 👛 **𝐊𝐇𝐎̂𝐍𝐆** thêm, sửa, xóa phương thức thanh toán.\n` +
    `* 🍰 **𝐊𝐇𝐎̂𝐍𝐆** thêm, sửa, xóa user hoặc profile của người khác.\n` +
    `* 🩰 **𝐊𝐇𝐎̂𝐍𝐆** bấm đăng xuất tất cả thiết bị.\n` +
    `* 🎁 **𝐊𝐇𝐎̂𝐍𝐆** chia sẻ hoặc bán lại tài khoản.\n` +
    `* 🍧 **𝐊𝐇𝐎̂𝐍𝐆** xem trên 2 thiết bị cùng một lúc.\n\n` +
    `₊˚⊹♡ *Shop luôn hỗ trợ bảo hành suốt thời gian sử dụng. Chúc cậu sử dụng vui vẻ nhé!* 🍿`
  );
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
    let title = 'Đơn Website Gain & I';
    let amount = '';
    if (p0 === 'ADD_POINTS') {
      userId = parts[1] || '';
      code = parts[3] || 'WEB';
      amount = Number(parts[4]) > 0 ? parts[4] : String((Number(parts[2]) || 0) * 1000);
    } else if (p0 === 'NEW_ORDER') {
      code = parts[1] || 'WEB';
      userId = parts[2] || '';
      title = parts[4] || 'Đơn Website Gain & I';
      amount = parts[5] || '';
    }
    if (!userId || userId === 'guest') return;
    const res = applyBillDelta(userId, amount, code, title, ' (Web)');
    if (res.error) return;
    await syncVipRole(message.guild, userId, res.targetRoleId);
    await message.channel.send(
      `✅ [AUTO WEB] Đã tích lũy ${res.isRefund ? '-' : '+'}${formatVnd(res.abs)} cho <@${userId}> (Đơn ${code}) • Tổng chi tiêu: ${formatVnd(res.newTotal)} | Hạng: <@&${res.targetRoleId}>`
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
      return interaction.update(buildFlexEmbed(user, row, Number(pageStr) || 1, false));
    }

    if (interaction.isButton() && interaction.customId.startsWith('gift_')) {
      if (!isOwner(interaction.user.id)) return;
      const [, slot, buyerId, roleId] = interaction.customId.split('_');
      const modal = new ModalBuilder().setCustomId(`gift_sub_${slot}_${buyerId}_${roleId}`).setTitle('Nhập Thông Tin Quà Tặng Buyer');
      modal.addComponents(
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('acc').setLabel('Gmail / Tài khoản & Mật khẩu').setStyle(TextInputStyle.Paragraph).setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('pin').setLabel('PIN / Profile (nếu có)').setStyle(TextInputStyle.Short).setRequired(false)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('otp').setLabel('OTP / Link đăng nhập (nếu có)').setStyle(TextInputStyle.Paragraph).setRequired(false)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('exp').setLabel('Thời hạn sử dụng').setStyle(TextInputStyle.Short).setRequired(true)),
        new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('note').setLabel('Ghi chú thêm cho Buyer').setStyle(TextInputStyle.Paragraph).setRequired(false))
      );
      return interaction.showModal(modal);
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('gift_sub_')) {
      const [, , slot, buyerId, roleId] = interaction.customId.split('_');
      const tier = cfg.tiers.find((t) => t.roleId === roleId);
      const giftMeta = resolveGiftByRole(roleId, Number(slot)) || { product: 'Quà VIP', label: 'Quà tặng Gain & I' };
      const acc = interaction.fields.getTextInputValue('acc');
      const pin = interaction.fields.getTextInputValue('pin');
      const otp = interaction.fields.getTextInputValue('otp');
      const exp = interaction.fields.getTextInputValue('exp');
      const note = interaction.fields.getTextInputValue('note');

      const pinLine = pin ? `\n<a:mochi:1584958514869313566> **PIN / Profile:** \`${pin}\`` : '';
      const otpLine = otp ? `\n<a:mochi:1584958514869313566> **OTP / Link đăng nhập:** \`${otp}\`` : '';
      const noteLine = note ? `\n<a:mochi:1584958514869313566> **Ghi chú:** ${note}` : '';

      const u = await client.users.fetch(buyerId).catch(() => null);
      if (u) {
        await u.send(
          `<a:emoji_15:1576198539132928009> **QUÀ TẶNG TRI ÂN BUYER TỪ GAIN & I** <a:emoji_15:1576198539132928009>\n` +
          `<a:emoji_9:1576198341069377576> Cảm ơn <@${buyerId}> đã đạt cấp bậc **${tier?.name || 'VIP'}**! Gain & I xin gửi tặng bạn phần quà đặc quyền sau:\n\n` +
          `|| **Phần quà:** ${giftMeta.label}\n **Dịch vụ:** ${giftMeta.product}\n\n` +
          `**THÔNG TIN ĐĂNG NHẬP**\n` +
          `<a:mochi:1584958514869313566> **Tài khoản & Mật khẩu:** \`${acc}\`${pinLine}${otpLine}\n` +
          `<a:mochi:1584958514869313566> **Thời hạn sử dụng:** ${exp}${noteLine}||\n\n` +
          `Chúc bạn có những trải nghiệm thật tuyệt vời tại **Gain & I** nhé! <a:emoji_44:1576468292829450443>`
        ).catch(() => {});
      }
      appendGiftLog({ buyerId, roleId, slot, tier: tier?.name || roleId, product: giftMeta.product, label: giftMeta.label, exp, note, sentBy: interaction.user.id });
      return interaction.reply({ content: `✅ Đã gửi hộp quà **${giftMeta.label}** vào DM cho <@${buyerId}> thành công!`, flags: MessageFlags.Ephemeral });
    }

    if (!interaction.isChatInputCommand()) return;
    const { commandName } = interaction;
    if (['bill', 'hoantien', 'xoadulieu', 'checkhang', 'giaoacc', 'test_vip'].includes(commandName) && !isOwner(interaction.user.id)) {
      return interaction.reply({ content: '⛔ Chỉ chủ shop mới có quyền sử dụng lệnh này!', flags: MessageFlags.Ephemeral });
    }

    if (commandName === 'flex' || commandName === 'checkhang') {
      const isAdminCheck = commandName === 'checkhang';
      const user = isAdminCheck ? interaction.options.getUser('khach_hang', true) : interaction.user;
      const row = loadCustomers()[user.id];
      const payload = buildFlexEmbed(user, row, 1, isAdminCheck);
      return interaction.reply({ ...payload, flags: isAdminCheck ? MessageFlags.Ephemeral : undefined });
    }

    if (commandName === 'xoadulieu') {
      const user = interaction.options.getUser('khach', true);
      const db = loadCustomers();
      const existed = Boolean(db[user.id]);
      delete db[user.id];
      saveCustomers(db);
      await syncVipRole(interaction.guild, user.id, cfg.defaultRoleId);
      return interaction.reply({
        content: existed
          ? `🧹 Đã **xóa sạch toàn bộ dữ liệu** và **reset role** của <@${user.id}>!`
          : `ℹ️ Khách hàng <@${user.id}> không có dữ liệu trong hệ thống.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (commandName === 'giaoacc') {
      const user = interaction.options.getUser('khach', true);
      const sanPham = interaction.options.getString('san_pham', true);
      const maDon = interaction.options.getString('ma_don', true);
      const taiKhoan = interaction.options.getString('tai_khoan', true);
      const matKhau = interaction.options.getString('mat_khau', true);
      const mau = (interaction.options.getString('mau_giao') || '').toLowerCase();
      const extra = interaction.options.getString('ma_2fa_hoac_pin') || 'Không có';
      const soProf = interaction.options.getString('profile') || 'Dùng chung / Theo gói';
      const tenNv = interaction.options.getString('nhan_vien') || 'Gain & I';

      const msg = mau === 'netflix'
        ? buildNetflixMessage({ sanPham, maDon, tenNv, taiKhoan, matKhau, soProf, soPin: extra })
        : `### ⁺ ˖ ࣪ 🍓 GIAO HÀNG THÀNH CÔNG 🐰 ‧₊˚\nChào bạn, cảm ơn bạn đã tin tưởng và ủng hộ shop nhé! 🌸\n` +
          `Dưới đây là thông tin tài khoản của bạn (chạm nhẹ vào khung mã để sao chép nhanh):\n` +
          `> <a:emoji_11:1576198401958092801> **GMAIL / TÀI KHOẢN**\n> \`${taiKhoan}\`\n` +
          `> <a:emoji_11:1576198401958092801> **MẬT KHẨU (PASSWORD)**\n> \`${matKhau}\`\n` +
          `> <a:emoji_11:1576198401958092801> **MÃ 2FA / CHUỖI HASH**\n> \`${extra}\`\n\n` +
          `**HƯỚNG DẪN & LƯU Ý QUAN TRỌNG** 🐾\n` +
          `**Lấy mã 2FA:** Truy cập \`2fa.live\` <a:emoji_35:1576406332825931947> dán chuỗi 2FA <a:emoji_35:1576406332825931947> bấm *Submit* để lấy 6 số đăng nhập.\n` +
          `• **Cách log, nuôi mail & bảo hành:** Đọc kỹ tại <#${cfg.channels.mailGuide}>, <#${cfg.channels.nitroMailGuide}> và TOS <#${cfg.channels.tos}> nhé!\n` +
          `*Chúc bạn sử dụng vui vẻ — Cần hỗ trợ cứ ới shop bất cứ lúc nào ạ!* 🧸`;

      await user.send(msg).catch(() => null);
      return interaction.reply({ content: `✅ Đã giao đơn **${maDon}** (${sanPham}) vào DM riêng cho <@${user.id}> thành công!`, flags: MessageFlags.Ephemeral });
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
          content: `🔄 Đã hoàn tiền -${formatVnd(res.abs)} cho <@${user.id}>! Tổng chi tiêu còn lại: ${formatVnd(res.newTotal)} | Hạng hiện tại: <@&${res.targetRoleId}>`,
          flags: MessageFlags.Ephemeral,
        });
      }

      if (res.upgraded && res.tier) {
        const buyer = await client.users.fetch(user.id).catch(() => null);
        if (buyer) {
          await buyer.send(
            `<a:emoji_15:1576198539132928009> CHÚC MỪNG BUYER LÊN HẠNG! <a:emoji_15:1576198539132928009>\n\n` +
            `Chúc mừng <@${user.id}> đã chính thức đạt cấp bậc ${res.tier.name} tại Gain & I! ♡\n\n` +
            `Cảm ơn bạn đã tin tưởng và đồng hành cùng Gain & I. Chúc bạn có thật nhiều trải nghiệm vui vẻ tại nhà chúng tớ nhé! <a:emoji_43:1576468265751027894>`
          ).catch(() => {});
        }
        const tpl = cfg.giftTemplates?.[res.targetRoleId];
        if (tpl) {
          const btns = [new ButtonBuilder().setCustomId(`gift_1_${user.id}_${res.targetRoleId}`).setLabel('Nhập quà 1').setStyle(ButtonStyle.Primary)];
          if (tpl.count === 2 && tpl.gift2) {
            btns.push(new ButtonBuilder().setCustomId(`gift_2_${user.id}_${res.targetRoleId}`).setLabel('Nhập quà 2').setStyle(ButtonStyle.Success));
          }
          const giftText = tpl.count === 2 && tpl.gift2 ? `${tpl.gift1.label} & ${tpl.gift2.label}` : tpl.gift1.label;
          for (const ownerId of cfg.owners) {
            const owner = await client.users.fetch(ownerId).catch(() => null);
            if (owner) {
              await owner.send({
                content:
                  `<a:emoji_15:1576198539132928009> THÔNG TIN QUÀ TẶNG BUYER <a:emoji_15:1576198539132928009>\n` +
                  `<a:gi_buom_xanh:1584972645659578532> Để bé chuẩn bị và gửi quà cho Buyer, vui lòng điền đầy đủ thông tin sau:\n\n` +
                  `<a:gi_tim:1584972416067829820> Buyer: <@${user.id}>\n` +
                  `<a:gi_tim:1584972416067829820> Role: ${res.tier.name}\n` +
                  `<a:gi_tim:1584972416067829820> Tên phần quà: ${giftText}\n` +
                  `<a:gi_tim:1584972416067829820> Dịch vụ: ${res.tier.gift?.service || tpl.gift1.product}`,
                components: [new ActionRowBuilder().addComponents(btns)],
              }).catch(() => {});
            }
          }
        }
      }
      return interaction.reply({
        content: `✅ Đã cộng +${formatVnd(res.abs)} cho <@${user.id}>! Tổng chi tiêu: ${formatVnd(res.newTotal)} | Hạng hiện tại: <@&${res.targetRoleId}>`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (commandName === 'test_vip') {
      const mode = interaction.options.getString('che_do', true);
      const u = await client.users.fetch(interaction.user.id).catch(() => null);
      if (u) {
        const embed = new EmbedBuilder()
          .setColor('#bbf3fc')
          .setTitle(mode === 'nhac25' ? 'Nhắc nhở giữ hạng VIP' : 'Thông báo cập nhật hạng VIP')
          .setDescription(
            mode === 'nhac25'
              ? `Hi baby **<@${interaction.user.id}>**,\nĐã __**25 ngày**__ kể từ đơn hàng gần nhất của bạn tại shop, chỉ còn **5 ngày nữa** hệ thống sẽ tự động hạ 1 bậc hạng thành viên theo quy định giữ hạng.`
              : `Hi baby **<@${interaction.user.id}>**,\nDo đã gần __**30 ngày**__ kể từ đơn hàng gần nhất, hệ thống vừa điều chỉnh hạng thành viên của bạn theo quy định giữ hạng.`
          )
          .setFooter({ text: 'Gain & I • Hẹn sớm gặp lại bạn!' });
        await u.send({ embeds: [embed] }).catch(() => {});
      }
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
        if (u) {
          const embed = new EmbedBuilder()
            .setColor('#bbf3fc')
            .setTitle('Nhắc nhở giữ hạng VIP')
            .setDescription(`Hi baby **<@${row.user_id}>**,\nĐã __**25 ngày**__ kể từ đơn hàng gần nhất của bạn tại shop, chỉ còn **5 ngày nữa** hệ thống sẽ tự động hạ 1 bậc hạng thành viên theo quy định giữ hạng.`)
            .setFooter({ text: 'Gain & I • Hẹn sớm gặp lại bạn!' });
          await u.send({ embeds: [embed] }).catch(() => {});
        }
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
