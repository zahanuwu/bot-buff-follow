const { 
  Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, 
  StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, 
  ModalBuilder, TextInputBuilder, TextInputStyle, ChannelType, 
  PermissionsBitField, SlashCommandBuilder
} = require('discord.js');
const discordTranscripts = require('discord-html-transcripts');
const express = require('express');
const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

const CONFIG = {
  TOKEN: process.env.DISCORD_TOKEN,
  TIMO_STK: '9021825033984',
  BANK_BIN: '963388',
  BANNER_URL: 'https://i.postimg.cc/LsDh1rbG/IMG-3555.jpg',
  BANK_IMAGE_URL: 'https://i.postimg.cc/nzLrY0yy/IMG-7659.png',
  RULE_CHANNEL_ID: '1563961920204046526',
  CATEGORY_ID: '1565577575454081034',
  LOG_BANK_ID: '1577715423808589945',
  TRANSCRIPT_CHANNEL_ID: '1565577581775032341',
  ADMIN_ROLE_ID: '1562861570793541772',
  SUPPORT_ROLE_ID: '1565263618961055775'
};

const DEFAULT_PRICES = {
  fb_main:
    '╭━━━ ୨♡୧ ━━━╮\n𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 𝐏𝐑𝐈𝐂𝐄𝐋𝐈𝐒𝐓\n╰━━━ ୨♡୧ ━━━╯\n\n' +
    '**୨୧ 01 — TĂNG LƯỢT THEO DÕI**\n' +
    '♡ **Theo dõi Facebook (Page Data):** 8.000đ / 1K *(Max 100K • Ít tụt)*\n' +
    '♡ **Theo dõi Việt Nam:** 20.000đ / 1K *(Max 1M • Ít tụt)*\n' +
    '♡ **Theo dõi nước ngoài (Via Global):** 10.000đ / 1K *(Max 100K)*\n\n' +
    '**୨୧ 02 — TĂNG CẢM XÚC** 👍❤️🥰😆😮😢😡\n' +
    '♡ **Cảm xúc giá rẻ:** 22.000đ / 1K *(Max 200K)*\n' +
    '♡ **Cảm xúc ẩn:** 15.000đ / 1K *(Max 10K)*\n' +
    '♡ **Cảm xúc lên từ từ:** 22.000đ / 1K\n' +
    '♡ **Cảm xúc ít tụt:** 15.000đ / 1K *(Max 100K)*\n' +
    '♡ **Cảm xúc nước ngoài (HQ):** 7.000đ / 1K *(Max 10M)*\n' +
    '♡ **Cảm xúc Việt Nam + nước ngoài:** 15.000đ / 1K *(Max 50K)*\n\n' +
    '**୨୧ 03 — TĂNG LƯỢT THÍCH TRANG**\n' +
    '📄 **Lượt thích + theo dõi trang:** 12.000đ / 1K *(Max 1M • 20K/ngày)*\n\n' +
    '**୨୧ 04 — TĂNG THÀNH VIÊN NHÓM**\n' +
    '👥 **Thành viên nhóm quốc tế:** 12.000đ / 1K *(Max 100K)*\n' +
    '🇻🇳 **Thành viên nhóm Việt Nam:** 28.000đ / 1K *(Max 50K • Ít tụt)*\n\n' +
    '**୨୧ 05 — CHIA SẺ & LƯỢT XEM**\n' +
    '↗️ **Chia sẻ bài viết / ảnh:** 15.000đ / 1K *(Không giới hạn)*\n' +
    '▶️ **Lượt xem video / Reels:** 18.000đ / 1K *(Video dài từ 6s)*\n\n' +
    '━━━━━━━━━━━━━━━━━━\n**୨୧ LƯU Ý CHUNG**\n' +
    '♡ Các dịch vụ không ghi rõ ít tụt hoặc có cam kết giữ lượt đều có khả năng tụt.\n' +
    '♡ “Không bù lượt” / “Không bảo hành”: Không hỗ trợ bù khi số lượng giảm.\n' +
    '♡ Hỗ trợ tài khoản Facebook chưa được xác nhận; khách vui lòng hỏi trước khi đặt.\n' +
    '♡ Giá tính trên 1.000 lượt (K = 1.000đ).',

  fb_friend:
    '╭━━━ ୨୧ ━━━╮\n𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 𝐀𝐃𝐃 𝐅𝐑𝐈𝐄𝐍𝐃𝐒\n╰━━━ ୨୧ ━━━╯\n\n' +
    '**୨୧・𝐒𝐄𝐑𝐕𝐈𝐂𝐄 𝟏 ꒰ 🇻🇳 ꒱ TĂNG KẾT BẠN VIỆT NAM**\n' +
    '✦ **Giá:** 500đ\n' +
    '✦ **Tốc độ:** Lên ngay sau khi cài • **Bảo hành:** 30 ngày\n' +
    '✦ **Hủy đơn / hoàn tiền:** Có • **Hỗ trợ đè đơn:** Có\n' +
    '✦ **Định dạng:** Link • **Có thể lên thiếu:** 5–7%\n' +
    '✦ **Điều kiện:** Tắt nút theo dõi, mở nút kết bạn và tắt chế độ chuyên nghiệp trước khi cài.\n\n' +
    '**୨୧・𝐒𝐄𝐑𝐕𝐈𝐂𝐄 𝟐 — 𝐒𝐈𝐄̂𝐔 𝐍𝐇𝐀𝐍𝐇 ꒰ ⚡ ꒱ TĂNG LỜI MỜI KẾT BẠN**\n' +
    '✦ **Giá:** 1.000đ\n' +
    '✦ **Giới hạn:** Tối đa 20K/user/ngày • **Bảo hành:** Có\n' +
    '✦ **Hủy đơn / hoàn tiền:** Có • **Đặc điểm:** Cài là chạy (Đề xuất sử dụng)\n\n' +
    '━━━━━━━━━━━━━━━━━━\n**୨୧・𝐋𝐔̛𝐔 𝐘́ 𝐊𝐇𝐈 𝐋𝐄̂𝐍 𝐃𝐎̛𝐍**\n' +
    '♡ Đơn từ **3.000.000đ**: Inbox Admin để nhận ưu đãi **giảm 10%**.\n' +
    '♡ Đọc kỹ điều kiện trước khi đặt đơn tại <#' + CONFIG.RULE_CHANNEL_ID + '> để tránh lỗi.',
  tiktok:
    '╭━━━ ୨୧ ━━━╮\n𝐓𝐈𝐊𝐓𝐎𝐊 𝐏𝐑𝐈𝐂𝐄𝐋𝐈𝐒𝐓\n╰━━━ ୨୧ ━━━╯\n\n' +
    '**୨୧ 01. ▶️ TĂNG VIEW**\n' +
    '♡ **View không tụt (book > 5k lượt):** 8.000đ / 1K *(Real Monetizable • Non Drop)*\n' +
    '♡ **View ít tụt:** 10.000đ / 1K *(Tăng đề xuất, có thể lên dư)*\n\n' +
    '**୨୧ 02. TĂNG ❤️ VIDEO**\n' +
    '♡ **Tim nước ngoài — Giá rẻ:** 15.000đ / 1K *(HQ • Max 100K)*\n' +
    '♡ **Tim Việt Nam — Ít tụt:** 18.000đ / 1K *(Max 100K)*\n' +
    '♡ **Tim Việt Nam — Gói chậm:** 12.000đ / 1K *(Max 100K)*\n' +
    '♡ **Tim Việt Nam — Nhanh:** 15.000đ / 1K *(Max 100K)*\n\n' +
    '**୨୧ 03. ♡ TĂNG LƯỢT THEO DÕI**\n' +
    '♡ **Theo dõi nước ngoài — Ít tụt:** 95.000đ / 1K *(Max 2K • Almost No Drop)*\n' +
    '♡ **Theo dõi người dùng thật:** 98.000đ / 1K *(Max 2K • Real Users)*\n' +
    '♡ **Theo dõi người dùng thật — Ít tụt:** 120.000đ / 1K *(Max 100K • Low Drop)*\n' +
    '♡ **Theo dõi tài khoản nước ngoài:** 40.000đ / 1K *(Max 1M • Real Accounts)*\n\n' +
    '**୨୧ 04. 🔖 TĂNG LƯỢT LƯU VIDEO**\n' +
    '♡ **Lượt lưu video:** 8.000đ / 1K • **Lượt lưu video HQ:** 8.000đ / 1K *(Siêu nhanh)*\n\n' +
    '**୨୧ 05. ↗️ TĂNG LƯỢT CHIA SẺ & 💗 TIM STORY & ⚔️ ĐIỂM PK**\n' +
    '♡ **Chia sẻ video (HQ):** 12.000đ / 1K\n' +
    '♡ **Tim Story (Brazil HQ):** 20.000đ / 1K *(Max 50K)*\n' +
    '♡ **Điểm PK Livestream:** 12.000đ / 1K *(Không hỗ trợ hủy/hoàn)*\n\n' +
    '**୨୧ 08. 👁️ MẮT XEM LIVE TOÀN CẦU (Max 5K mắt)**\n' +
    '• 15p: **50.000đ** | 30p: **92.000đ** | 45p: **145.000đ** | 60p: **190.000đ** | 120p: **355.000đ**\n\n' +
    '**୨୧ 09. 🇻🇳 MẮT XEM LIVE VIỆT NAM (Max 5K mắt)**\n' +
    '• 15p: **60.000đ** | 30p: **85.000đ** | 60p: **170.000đ** | 90p: **255.000đ** | 120p: **330.000đ** | 180p: **490.000đ**\n\n' +
    '━━━━━━━━━━━━━━━━━━\n**୨୧ LƯU Ý:** Các gói không ghi rõ bảo hành đều có khả năng tụt và không bù lượt. Các gói mắt Live tính theo gói thời lượng (không hủy/hoàn).',

  instagram:
    '╭━━━ ୨♡୧ ━━━╮\n𝐈𝐍𝐒𝐓𝐀𝐆𝐑𝐀𝐌 𝐏𝐑𝐈𝐂𝐄𝐋𝐈𝐒𝐓\n╰━━━ ୨♡୧ ━━━╯\n\n' +
    '**୨୧ 01. ❤️ TĂNG TIM BÀI VIẾT**\n' +
    '♡ **Tim giá rẻ — Ít tụt:** 8.000đ / 1K *(Real Mixed • Max 1M)*\n' +
    '♡ **Tim Việt Nam:** 33.000đ / 1K *(Max 50K • 10K/ngày)*\n\n' +
    '**୨୧ 02. ♡ TĂNG LƯỢT THEO DÕI**\n' +
    '♡ **Theo dõi Việt Nam — Tài khoản cũ (2020–2023):** 80.000đ / 1K *(Ít tụt)*\n' +
    '♡ **Theo dõi ít tụt — Tài khoản cũ (2013–2026):** 90.000đ / 1K *(Tắt gắn cờ)*\n' +
    '♡ **Theo dõi nước ngoài — Gói mới (HQ + Bot):** 12.000đ / 1K *(Tắt gắn cờ)*\n' +
    '♡ **Theo dõi nước ngoài — Apps Data:** 20.000đ / 1K *(Tắt gắn cờ)*\n\n' +
    '**୨୧ 03. ▶️ TĂNG LƯỢT XEM VIDEO**\n' +
    '♡ **View giá rẻ:** 5.000đ / 1K • **View tốc độ khá:** 8.000đ / 1K • **View siêu nhanh:** 10.000đ / 1K\n\n' +
    '**୨୧ 04 & 05 & 06. 🔖 LƯU • 🔁 ĐĂNG LẠI • 💗 TIM BÌNH LUẬN**\n' +
    '♡ **Lưu bài viết (HQ):** 8.000đ / 1K\n' +
    '♡ **Đăng lại (HQ):** 15.000đ / 1K | **Đăng lại + tiếp cận:** 25.000đ / 1K | **Tài khoản thật:** 80.000đ / 1K\n' +
    '♡ **Tim bình luận:** 45.000đ / 1K *(Max 1K • Cài link bình luận)*\n\n' +
    '━━━━━━━━━━━━━━━━━━\n**୨୧ LƯU Ý:** Một số gói yêu cầu **tắt gắn cờ** trước khi đặt. Giá tính trên 1.000 lượt (K = 1.000đ).',

  youtube:
    '╭━━━ ୨♡୧ ━━━╮\n𝐘𝐎𝐔𝐓𝐔𝐁𝐄 𝐏𝐑𝐈𝐂𝐄𝐋𝐈𝐒𝐓\n╰━━━ ୨♡୧ ━━━╯\n\n' +
    '**୨୧ 01. 👍 TĂNG LƯỢT THÍCH**\n' +
    '♡ **Like ít tụt:** 15.000đ / 1K | **Like video / Shorts:** 20.000đ / 1K\n\n' +
    '**୨୧ 02. 🔔 TĂNG SUBSCRIBE**\n' +
    '♡ **Người đăng ký — Gói 1:** 810.000đ / 1K *(50–100/ngày)*\n' +
    '♡ **Người đăng ký — Gói 2:** 1.300.000đ / 1K *(500–1K/ngày)*\n' +
    '♡ **Người đăng ký kiếm tiền (#6422):** 450.000đ / 1K *(Monetizable)*\n' +
    '♡ **Người đăng ký — Gói 4 (#6421):** 450.000đ / 1K *(Max 100K)*\n' +
    '♡ **Người đăng ký mọi kênh (#6423):** 450.000đ / 1K *(Max 5K)*\n\n' +
    '**୨୧ 03 & 04. ▶️ VIEW VIDEO & 📱 VIEW SHORTS**\n' +
    '♡ **View thường:** 48.000đ / 1K | **View ít tụt (#6425):** 50.000đ / 1K\n' +
    '♡ **View tốc độ cao (#6427):** 50.000đ / 1K | **View gói 10K/ngày (#6428):** 58.000đ / 1K\n' +
    '♡ **View Shorts:** 15.000đ / 1K | **PMV (#6429):** 55.000đ / 1K | **PMVT (#6430):** 85.000đ / 1K\n\n' +
    '**୨୧ 05 & 06 & 07. 📢 ADS • ⏱️ GIỜ XEM • 💬 LIKE COMMENT**\n' +
    '♡ **View Native Social Ads:** 45.000đ / 1K *(Min 1K)*\n' +
    '♡ **Giờ xem YouTube:** 995.000đ / 1K giờ *(Video dài > 60 phút)*\n' +
    '♡ **Thích bình luận video / Shorts:** 38.000đ / 1K\n\n' +
    '━━━━━━━━━━━━━━━━━━\n**୨୧ LƯU Ý:** Các gói không ghi rõ bảo hành đều không hỗ trợ bù lượt khi tụt. Giá tính trên 1.000 lượt (K = 1.000đ).'
};

const STORE_FILE = path.join(__dirname, 'sachi_store.json');
function loadStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      const items = Array.isArray(parsed.customItems)
        ? parsed.customItems.map(i => Object.assign({ position: 'top' }, i))
        : [];
      return {
        prices: Object.assign({}, DEFAULT_PRICES, parsed.prices || {}),
        customItems: items
      };
    }
  } catch (e) {}
  return {
    prices: Object.assign({}, DEFAULT_PRICES),
    customItems: []
  };
}
function saveStore(data) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), 'utf8');
}
let STORE = loadStore();

const ORDERS_FILE = path.join(__dirname, 'sachi_orders.json');
const pendingOrders = new Map();
function loadOrders() {
  try {
    if (fs.existsSync(ORDERS_FILE)) {
      const obj = JSON.parse(fs.readFileSync(ORDERS_FILE, 'utf8'));
      for (const [k, v] of Object.entries(obj)) pendingOrders.set(k, v);
    }
  } catch (e) {}
}
function saveOrders() {
  try {
    const obj = Object.fromEntries(pendingOrders);
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(obj, null, 2), 'utf8');
  } catch (e) {}
}
loadOrders();

function buildShopComponents() {
  const rows = [];
  const topItems = STORE.customItems.filter(i => i.position === 'top');
  const bottomCustomItems = STORE.customItems.filter(i => i.position === 'bottom');

  if (topItems.length > 0) {
    const topOptions = topItems.slice(0, 25).map(item => ({
      label: item.label.slice(0, 100),
      description: (item.description || 'Bấm để xem bảng giá & đặt đơn').slice(0, 100),
      value: item.id,
      emoji: item.emoji || '🎀'
    }));

    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('sachi_menu_top')
          .setPlaceholder('Bấm vào để xem bảng giá buff')
          .addOptions(topOptions)
      )
    );
  }

  const baseOptions = [
    { label: 'Facebook Pricelist', description: 'Follow, Cảm xúc, Like Page, Member Group, View...', value: 'fb_main', emoji: '📘' },
    { label: 'Facebook Add Friends', description: 'Tăng kết bạn Việt Nam & Siêu nhanh có bảo hành', value: 'fb_friend', emoji: '🤝' },
    { label: 'TikTok Pricelist', description: 'View, Tim, Follow, Lưu, Share, Điểm PK, Mắt Live...', value: 'tiktok', emoji: '🎵' },
    { label: 'Instagram Pricelist', description: 'Tim, Follow tài khoản cũ, View, Lưu, Đăng lại...', value: 'instagram', emoji: '📸' },
    { label: 'YouTube Pricelist', description: 'Like, Subscribe, View, Shorts, Giờ xem bật kiếm tiền...', value: 'youtube', emoji: '▶️' }
  ];

  const extraBottomOptions = bottomCustomItems.map(item => ({
    label: item.label.slice(0, 100),
    description: (item.description || 'Bấm để xem bảng giá & đặt đơn').slice(0, 100),
    value: item.id,
    emoji: item.emoji || '🎀'
  }));

  rows.push(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('sachi_menu_main')
        .setPlaceholder('Bấm vào để xem bảng giá buff')
        .addOptions([...baseOptions, ...extraBottomOptions].slice(0, 25))
    )
  );

  return rows;
}

function splitEmbedSmart(text, maxLen = 3900) {
  if (text.length <= maxLen) return [text];
  const lines = text.split('\n');
  const chunks = [];
  let current = '';
  for (const line of lines) {
    if ((current + '\n' + line).length > maxLen) {
      if (current) chunks.push(current);
      current = line;
    } else {
      current = current ? current + '\n' + line : line;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

const app = express();
const TRANSCRIPT_DIR = path.join(__dirname, 'transcripts');
if (!fs.existsSync(TRANSCRIPT_DIR)) fs.mkdirSync(TRANSCRIPT_DIR);

app.use('/view', express.static(TRANSCRIPT_DIR));
app.get('/', (req, res) => res.send('Sachi Service Bot V21 dang hoat dong!'));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log('Web Server V21 da mo tai cong ' + PORT));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

function checkStaff(member) {
  if (!member) return false;
  return (
    member.roles.cache.has(CONFIG.ADMIN_ROLE_ID) ||
    member.roles.cache.has(CONFIG.SUPPORT_ROLE_ID) ||
    member.permissions.has(PermissionsBitField.Flags.Administrator)
  );
}

async function sendMainBanggia(channel) {
  const mainEmbed = new EmbedBuilder()
    .setTitle('・୨୧・SACHI BUFF SERVICE・୨୧・')
    .setDescription(
      '🎀 Baby cần buff acc thì bấm vào đây để được hỗ trợ nha!\n\n' +
      '**୨ৎ LƯU Ý TRƯỚC KHI BOOK**\n\n' +
      '♡ Các dịch vụ có bảo hành sẽ được ghi rõ trong mô tả dịch vụ.\n' +
      '♡ Dịch vụ không ghi rõ bảo hành mặc định là không bảo hành.\n' +
      '♡ Các dịch vụ không ghi rõ tình trạng tuột buff mặc định là không hỗ trợ xử lý khi tuột.\n\n' +
      'Baby vui lòng đọc kỹ thông tin dịch vụ trước khi đặt đơn để tránh hiểu lầm trong quá trình sử dụng nha.'
    )
    .setImage(CONFIG.BANNER_URL)
    .setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' })
    .setColor(0xf8c8dc);

  await channel.send({ embeds: [mainEmbed], components: buildShopComponents() });
}
function buildThemMucPayload() {
  const addBtns = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('open_add_top').setLabel('⬆️ Thêm Vào Thanh Trên').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('open_add_bottom').setLabel('⬇️ Thêm Vào Thanh Dưới').setStyle(ButtonStyle.Success)
  );
  return {
    content: '🎀 **TẠO MỤC MỚI & BẢNG GIÁ SACHI SERVICE**\nChọn vị trí muốn thêm mục mới bên dưới (gõ lại `/banggia` sau khi tạo xong để cập nhật):',
    components: [addBtns]
  };
}

function buildSuaGiaPayload() {
  const baseOptions = [
    { label: '[Mặc định] Facebook Pricelist', value: 'fb_main', emoji: '📘' },
    { label: '[Mặc định] Facebook Add Friends', value: 'fb_friend', emoji: '🤝' },
    { label: '[Mặc định] TikTok Pricelist', value: 'tiktok', emoji: '🎵' },
    { label: '[Mặc định] Instagram Pricelist', value: 'instagram', emoji: '📸' },
    { label: '[Mặc định] YouTube Pricelist', value: 'youtube', emoji: '▶️' }
  ];
  const customOptions = STORE.customItems.map(item => ({
    label: ('[' + (item.position === 'bottom' ? 'Thanh Dưới' : 'Thanh Trên') + '] ' + item.label).slice(0, 100),
    value: item.id,
    emoji: item.emoji || '🎀'
  }));
  const editMenu = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('admin_edit_price')
      .setPlaceholder('👇 Chọn danh mục muốn chỉnh sửa giá...')
      .addOptions([...customOptions, ...baseOptions].slice(0, 25))
  );
  return {
    content: '🛠️ **TRÌNH CẬP NHẬT BẢNG GIÁ NHANH SACHI SERVICE**\nChọn danh mục bên dưới để dán nội dung bảng giá mới:',
    components: [editMenu]
  };
}

function buildXoaMucPayload() {
  if (STORE.customItems.length === 0) return { content: '⚠️ Hiện chưa có mục tự tạo nào để xóa.' };
  const delMenu = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('admin_delete_custom')
      .setPlaceholder('🗑️ Chọn mục muốn xóa...')
      .addOptions(
        STORE.customItems.slice(0, 25).map(item => ({
          label: ('[' + (item.position === 'bottom' ? 'Thanh Dưới' : 'Thanh Trên') + '] ' + item.label).slice(0, 100),
          value: item.id,
          emoji: '🗑️'
        }))
      )
  );
  return { content: '🗑️ **XÓA MỤC TỰ TẠO**\nChọn mục cần xóa:', components: [delMenu] };
}

// Hàm xử lý duyệt thanh toán chung (dùng cho cả Bank thật, /testbank và Duyệt thủ công)
async function processOrderPaid(order, maGD, receivedAmount, methodLabel) {
  const ticketChannel = await client.channels.fetch(order.channelId).catch(() => null);
  const logChannel = await client.channels.fetch(CONFIG.LOG_BANK_ID).catch(() => null);

  if (ticketChannel) {
    const successEmbed = new EmbedBuilder()
      .setTitle('✅ ĐÃ NHẬN ĐƯỢC THANH TOÁN!')
      .setDescription(
        'Hệ thống đã xác nhận `' + receivedAmount.toLocaleString('vi-VN') + 'đ` cho mã `BUFF' + maGD + '` *(' + methodLabel + ')*.\n\n' +
        '📦 **Dịch vụ:** ' + order.serviceName + '\n' +
        '🔗 **Link nhận buff:** `' + order.link + '`\n\n' +
        '🚀 *Đơn hàng của bạn đang được Chủ Shop / Support xử lý!*'
      )
      .setColor(0x00ff00);

    const closeBtn = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('dong_kenh').setLabel('🔒 Hoàn Thành & Đóng Kênh').setStyle(ButtonStyle.Danger)
    );

    await ticketChannel.send({
      content: '<@&' + CONFIG.ADMIN_ROLE_ID + '> <@&' + CONFIG.SUPPORT_ROLE_ID + '>',
      embeds: [successEmbed],
      components: [closeBtn]
    });
  }

  // Gửi phiếu Log Doanh Thu vào kênh LOG_BANK_ID
  if (logChannel) {
    const revenueEmbed = new EmbedBuilder()
      .setTitle('💰 ĐƠN HÀNG MỚI ĐÃ THANH TOÁN')
      .addFields(
        { name: '🔖 Mã GD', value: '`BUFF' + maGD + '`', inline: true },
        { name: '💵 Số tiền', value: '`' + receivedAmount.toLocaleString('vi-VN') + 'đ`', inline: true },
        { name: '👤 Khách hàng', value: order.userId ? '<@' + order.userId + '>' : 'Khách hàng', inline: true },
        { name: '📦 Gói dịch vụ', value: order.serviceName, inline: false },
        { name: '🔗 Link nhận buff', value: '`' + order.link + '`', inline: false },
        { name: '📂 Kênh xử lý', value: '<#' + order.channelId + '>', inline: true },
        { name: '⚙️ Hình thức', value: methodLabel, inline: true }
      )
      .setColor(0xf8c8dc)
      .setTimestamp();
    await logChannel.send({ embeds: [revenueEmbed] }).catch(() => {});
  }

  pendingOrders.delete(maGD);
  saveOrders();
}

client.once('ready', async () => {
  console.log('Bot ' + client.user.tag + ' SACHI SERVICE V21 da online!');
  const slashCommands = [
    new SlashCommandBuilder().setName('banggia').setDescription('[Quản lý] Gửi bảng giá chính Sachi Service ra kênh'),
    new SlashCommandBuilder().setName('themmuc').setDescription('[Quản lý] Tạo mục dịch vụ mới & bảng giá vào thanh trên hoặc thanh dưới'),
    new SlashCommandBuilder().setName('suagia').setDescription('[Quản lý] Chỉnh sửa nội dung bảng giá nhanh của các danh mục'),
    new SlashCommandBuilder().setName('xoamuc').setDescription('[Quản lý] Xóa bớt mục dịch vụ tự tạo khỏi bảng giá'),
    new SlashCommandBuilder()
      .setName('testbank')
      .setDescription('[Quản lý] Giả lập biến động số dư để test duyệt đơn tự động')
      .addStringOption(opt => opt.setName('magd').setDescription('Nhập mã giao dịch (VD: BUFF12345 hoặc 12345)').setRequired(true))
      .addIntegerOption(opt => opt.setName('sotien').setDescription('Số tiền giả lập nhận được (VD: 20000)').setRequired(true))
  ].map(cmd => cmd.toJSON());

  try {
    await client.application.commands.set(slashCommands);
    console.log('Da dang ky Slash Commands V21 thanh cong!');
  } catch (e) {
    console.error('Loi dang ky Slash Commands:', e);
  }

  // Tự động dọn kênh đơn hàng chưa thanh toán sau 24 giờ
  setInterval(async () => {
    const now = Date.now();
    for (const [maGD, order] of pendingOrders.entries()) {
      if (order.createdAt && now - order.createdAt > 24 * 60 * 60 * 1000) {
        const ch = await client.channels.fetch(order.channelId).catch(() => null);
        if (ch) await ch.delete().catch(() => {});
        pendingOrders.delete(maGD);
        saveOrders();
      }
    }
  }, 30 * 60 * 1000);
});

client.on('messageCreate', async (message) => {
  try {
    if (message.author.bot && message.channel.id !== CONFIG.LOG_BANK_ID) return;

    if (checkStaff(message.member)) {
      if (message.content === '!banggia') await sendMainBanggia(message.channel);
      if (message.content === '!themmuc') await message.reply(buildThemMucPayload());
      if (message.content === '!suagia') await message.reply(buildSuaGiaPayload());
      if (message.content === '!xoamuc') await message.reply(buildXoaMucPayload());
    }

    if (message.channel.id === CONFIG.LOG_BANK_ID && message.content.includes('BUFF')) {
      const match = message.content.match(/BUFF(\d{5})/);
      if (match) {
        const maGD = match[1];
        const order = pendingOrders.get(maGD);
        if (order) {
          const moneyMatch = message.content.match(/([0-9.,]{4,})\s*(VND|VNĐ|đ|d)/i);
          let receivedAmount = order.total;
          if (moneyMatch) {
            const parsed = parseInt(moneyMatch[1].replace(/[.,]/g, ''));
            if (!isNaN(parsed) && parsed > 0) receivedAmount = parsed;
          }
          if (receivedAmount < order.total) {
            const ticketChannel = await client.channels.fetch(order.channelId).catch(() => null);
            if (ticketChannel) {
              const thieu = order.total - receivedAmount;
              const warnEmbed = new EmbedBuilder()
                .setTitle('⚠️ PHÁT HIỆN CHUYỂN KHOẢN THIẾU TIỀN!')
                .setDescription(
                  'Hệ thống ghi nhận giao dịch cho mã `BUFF' + maGD + '` nhưng số tiền chưa đủ:\n\n' +
                  '• **Giá trị đơn hàng:** `' + order.total + '` VNĐ\n' +
                  '• **Thực nhận từ Timo:** `' + receivedAmount + '` VNĐ\n' +
                  '• **Còn thiếu:** `' + thieu + '` VNĐ\n\n' +
                  '👉 *Khách vui lòng chuyển bổ sung đúng số tiền còn thiếu kèm nội dung* `BUFF' + maGD + '` *hoặc chờ Admin hỗ trợ!*'
                )
                .setColor(0xe67e22);
              await ticketChannel.send({ content: '<@&' + CONFIG.ADMIN_ROLE_ID + '> <@&' + CONFIG.SUPPORT_ROLE_ID + '>', embeds: [warnEmbed] });
            }
          } else {
            await processOrderPaid(order, maGD, receivedAmount, 'Tự động qua Timo');
          }
        }
      }
    }
  } catch (err) {
    console.error('Loi tin nhan:', err);
  }
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isChatInputCommand()) {
      if (!checkStaff(interaction.member)) return interaction.reply({ content: '❌ Chỉ Chủ Shop hoặc Support mới có quyền dùng lệnh này!', ephemeral: true });
      if (interaction.commandName === 'banggia') {
        await interaction.reply({ content: '✅ Đã gửi bảng giá Sachi Service!', ephemeral: true });
        await sendMainBanggia(interaction.channel);
      }
      if (interaction.commandName === 'themmuc') await interaction.reply(Object.assign({ ephemeral: true }, buildThemMucPayload()));
      if (interaction.commandName === 'suagia') await interaction.reply(Object.assign({ ephemeral: true }, buildSuaGiaPayload()));
      if (interaction.commandName === 'xoamuc') await interaction.reply(Object.assign({ ephemeral: true }, buildXoaMucPayload()));
      if (interaction.commandName === 'testbank') {
        const rawCode = interaction.options.getString('magd').toUpperCase().replace('BUFF', '').trim();
        const amount = interaction.options.getInteger('sotien');
        const order = pendingOrders.get(rawCode);
        if (!order) return interaction.reply({ content: '❌ Không tìm thấy đơn hàng chờ thanh toán nào có mã `BUFF' + rawCode + '`!', ephemeral: true });
        if (amount < order.total) {
const ticketChannel = await client.channels.fetch(order.channelId).catch(() => null);
if (ticketChannel) {
const warnEmbed = new EmbedBuilder()
.setTitle('⚠️ [TEST] PHÁT HIỆN CHUYỂN KHOẢN THIẾU TIỀN!')
.setDescription('• Giá đơn: ' + order.total + ' VNĐ\n• Test nhận: ' + amount + ' VNĐ\n• Còn thiếu: ' + (order.total - amount) + ' VNĐ')
.setColor(0xe67e22);
await ticketChannel.send({ embeds: [warnEmbed] });
}
return interaction.reply({ content: '⚠️ Đã gửi cảnh báo thiếu tiền vào kênh <#' + order.channelId + '>!', ephemeral: true });
}
await interaction.reply({ content: '✅ Đã giả lập nhận ' + amount.toLocaleString('vi-VN') + 'đ cho mã BUFF' + rawCode + '!', ephemeral: true });
await processOrderPaid(order, rawCode, amount, 'Test Bank Admin');
}
return;
}
if (interaction.isButton() && (interaction.customId === 'open_add_top' || interaction.customId === 'open_add_bottom')) {
const pos = interaction.customId === 'open_add_bottom' ? 'bottom' : 'top';
const modal = new ModalBuilder().setCustomId('submit_add_' + pos).setTitle(pos === 'bottom' ? 'THÊM MỤC VÀO THANH DƯỚI' : 'THÊM MỤC VÀO THANH TRÊN');
modal.addComponents(
new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('custom_name').setLabel('Tên mục hiển thị trên thanh chọn').setPlaceholder('VD: Telegram • Threads • Shopee').setStyle(TextInputStyle.Short).setRequired(true)),
new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('custom_desc').setLabel('Mô tả ngắn bên dưới tên mục').setPlaceholder('VD: Tăng member, view, like siêu rẻ...').setStyle(TextInputStyle.Short).setRequired(false)),
new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('custom_emoji').setLabel('Icon / Emoji đại diện (1 ký tự)').setPlaceholder('VD: 🎀 hoặc 💎').setStyle(TextInputStyle.Short).setRequired(false)),
new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('custom_content').setLabel('Nội dung bảng giá hiển thị trong Embed hồng').setPlaceholder('Dán toàn bộ bảng giá của mục này vào đây...').setStyle(TextInputStyle.Paragraph).setRequired(true))
);
await interaction.showModal(modal);
}
if (interaction.isModalSubmit() && (interaction.customId === 'submit_add_top' || interaction.customId === 'submit_add_bottom')) {
const position = interaction.customId === 'submit_add_bottom' ? 'bottom' : 'top';
const label = interaction.fields.getTextInputValue('custom_name').trim();
const description = interaction.fields.getTextInputValue('custom_desc').trim() || 'Bấm để xem chi tiết bảng giá';
const emoji = interaction.fields.getTextInputValue('custom_emoji').trim() || '🎀';
const content = interaction.fields.getTextInputValue('custom_content');
const id = 'custom_' + Date.now();
STORE.customItems.push({ id, label, description, emoji, position });
STORE.prices[id] = content;
saveStore(STORE);
await interaction.reply({ content: '✅ Đã tạo mục ' + label + ' vào ' + (position === 'bottom' ? 'Thanh Dưới' : 'Thanh Trên') + ' thành công!\nGõ lại /banggia tại kênh bán hàng để cập nhật.', ephemeral: true });
}
if (interaction.isStringSelectMenu() && interaction.customId === 'admin_delete_custom') {
const id = interaction.values[0];
STORE.customItems = STORE.customItems.filter(item => item.id !== id);
delete STORE.prices[id];
saveStore(STORE);
await interaction.reply({ content: '✅ Đã xóa mục thành công! Gõ lại /banggia để cập nhật.', ephemeral: true });
}
if (interaction.isStringSelectMenu() && interaction.customId === 'admin_edit_price') {
const key = interaction.values[0];
const modal = new ModalBuilder().setCustomId('save_price_' + key).setTitle('CẬP NHẬT BẢNG GIÁ');
modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('new_price_content').setLabel('Dán toàn bộ nội dung bảng giá mới vào đây').setStyle(TextInputStyle.Paragraph).setValue((STORE.prices[key] || '').slice(0, 4000)).setRequired(true)));
await interaction.showModal(modal);
}
if (interaction.isModalSubmit() && interaction.customId.startsWith('save_price_')) {
const key = interaction.customId.replace('save_price_', '');
STORE.prices[key] = interaction.fields.getTextInputValue('new_price_content');
saveStore(STORE);
await interaction.reply({ content: '✅ Đã cập nhật thành công bảng giá!', ephemeral: true });
}
if (interaction.isStringSelectMenu() && interaction.customId.startsWith('sachi_menu_')) {
const key = interaction.values[0];
const rawText = STORE.prices[key];
if (!rawText) return;
const pages = splitEmbedSmart(rawText, 3900);
const labels = { fb_main: 'Đặt Dịch Vụ Facebook', fb_friend: 'Đặt Kết Bạn Facebook', tiktok: 'Đặt Dịch Vụ TikTok', instagram: 'Đặt Dịch Vụ Instagram', youtube: 'Đặt Dịch Vụ YouTube' };
const customObj = STORE.customItems.find(i => i.id === key);
const btnLabel = labels[key] || (customObj ? 'Đặt ' + customObj.label : 'Đặt Dịch Vụ');
const orderBtn = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('dat_don_' + key).setLabel('🛒 ' + btnLabel.slice(0, 75)).setStyle(ButtonStyle.Success));
const firstEmbed = new EmbedBuilder().setDescription(pages[0]).setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' }).setColor(0xf8c8dc);
await interaction.reply({ embeds: [firstEmbed], components: pages.length === 1 ? [orderBtn] : [], ephemeral: true });
for (let i = 1; i < pages.length; i++) {
await interaction.followUp({ embeds: [new EmbedBuilder().setDescription(pages[i]).setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' }).setColor(0xf8c8dc)], components: i === pages.length - 1 ? [orderBtn] : [], ephemeral: true });
}
}
if (interaction.isButton()) {
const platformNames = { fb_main: 'Dịch vụ Facebook', fb_friend: 'Facebook Add Friends', tiktok: 'Dịch vụ TikTok', instagram: 'Dịch vụ Instagram', youtube: 'Dịch vụ YouTube' };
if (interaction.customId.startsWith('dat_don_')) {
const key = interaction.customId.replace('dat_don_', '');
const customObj = STORE.customItems.find(i => i.id === key);
const pName = platformNames[key] || (customObj ? customObj.label : 'Dịch vụ MXH');
const channel = await interaction.guild.channels.create({
name: 'don-' + interaction.user.username,
type: ChannelType.GuildText,
parent: CONFIG.CATEGORY_ID,
permissionOverwrites: [
{ id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
{ id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
{ id: CONFIG.ADMIN_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
{ id: CONFIG.SUPPORT_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
]
});
await interaction.reply({ content: '✅ Sachi đã mở phòng giao dịch riêng cho bạn tại: ' + channel.toString(), ephemeral: true });
const formBtn = new ActionRowBuilder().addComponents(
new ButtonBuilder().setCustomId('open_form_' + key).setLabel('📝 Nhập Gói, Link & Thanh Toán QR').setStyle(ButtonStyle.Primary),
new ButtonBuilder().setCustomId('khach_huy_don').setLabel('❌ Hủy Đơn').setStyle(ButtonStyle.Secondary),
new ButtonBuilder().setCustomId('dong_kenh').setLabel('🔒 Đóng Đơn (Staff)').setStyle(ButtonStyle.Danger)
);
await channel.send({ content: 'Chào ' + interaction.user.toString() + ' ˚₊· ͟͟͞͞➳❥ Bạn đang đặt ' + pName + '.\nBấm nút bên dưới để nhập thông tin gói cần buff và nhận mã QR thanh toán tự động nhé!', components: [formBtn] });
}
if (interaction.customId === 'khach_huy_don') {
await interaction.reply('🗑️ Đang hủy đơn và xóa phòng giao dịch sau 3 giây...');
for (const [k, v] of pendingOrders.entries()) {
if (v.channelId === interaction.channel.id) pendingOrders.delete(k);
}
saveOrders();
setTimeout(() => interaction.channel.delete().catch(() => {}), 3000);
}
if (interaction.customId.startsWith('duyet_tay_')) {
if (!checkStaff(interaction.member)) return interaction.reply({ content: '❌ Chỉ Chủ Shop hoặc Support mới có quyền duyệt đơn!', ephemeral: true });
const maGD = interaction.customId.replace('duyet_tay_', '');
const order = pendingOrders.get(maGD);
if (!order) return interaction.reply({ content: '⚠️ Đơn hàng này đã được duyệt hoặc không còn tồn tại.', ephemeral: true });
await interaction.reply({ content: '✅ Đã xác nhận duyệt đơn thủ công!', ephemeral: true });
await processOrderPaid(order, maGD, order.total, 'Duyệt thủ công bởi ' + interaction.user.username);
}
      if (interaction.customId.startsWith('open_form_')) {
        const key = interaction.customId.replace('open_form_', '').slice(0, 50);
        return await client.rest.post(
          `/interactions/${interaction.id}/${interaction.token}/callback`,
          {
            body: {
              type: 9,
              data: {
                custom_id: 'submit_' + key,
                title: 'TẠO ĐƠN SACHI SERVICE',
                components: [
                  {
                    type: 1,
                    components: [{
                      type: 4,
                      custom_id: 'pkg_input',
                      label: 'Tên gói & Số lượng muốn buff',
                      placeholder: 'VD: Follow TikTok Việt - 1000 fl',
                      style: 1,
                      required: true
                    }]
                  },
                  {
                    type: 1,
                    components: [{
                      type: 4,
                      custom_id: 'link_input',
                      label: 'Dán Link cần buff',
                      placeholder: 'https://...',
                      style: 1,
                      required: true
                    }]
                  },
                  {
                    type: 1,
                    components: [{
                      type: 4,
                      custom_id: 'money_input',
                      label: 'Tổng tiền cần thanh toán (VNĐ)',
                      placeholder: 'VD: 20000',
                      style: 1,
                      required: true
                    }]
                  }
                ]
              }
            }
          }
        );
      }
if (interaction.customId === 'dong_kenh') {
if (!checkStaff(interaction.member)) return interaction.reply({ content: '❌ Chỉ Chủ Shop hoặc Support mới có quyền đóng kênh này!', ephemeral: true });
await interaction.reply('🌐 Đang lưu trữ giao dịch lên Web Transcript và đóng kênh sau 5 giây...');
const htmlContent = await discordTranscripts.createTranscript(interaction.channel, { limit: -1, returnType: 'string', saveImages: true, poweredBy: false });
const safeChannelName = interaction.channel.name.replace(/[^a-zA-Z0-9-_]/g, '');
const fileName = (safeChannelName || 'don') + '-' + Date.now() + '.html';
fs.writeFileSync(path.join(TRANSCRIPT_DIR, fileName), htmlContent);
let baseUrl = process.env.RENDER_EXTERNAL_URL || 'https://onrender.com';
if (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1);
const viewUrl = baseUrl + '/view/' + fileName;
const logEmbed = new EmbedBuilder().setTitle('📑 LƯU TRỮ GIAO DỊCH HOÀN TẤT').addFields({ name: '📂 Kênh đơn hàng', value: interaction.channel.name, inline: true }, { name: '👮 Người đóng đơn', value: interaction.user.toString(), inline: true }, { name: '⏰ Thời gian đóng', value: '<t:' + Math.floor(Date.now() / 1000) + ':F>', inline: false }).setColor(0x5865F2);
const linkButton = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('🌐 Xem Transcript Trực Tiếp').setStyle(ButtonStyle.Link).setURL(viewUrl));
const logChannel = await client.channels.fetch(CONFIG.TRANSCRIPT_CHANNEL_ID).catch(() => null);
if (logChannel) await logChannel.send({ embeds: [logEmbed], components: [linkButton] });
setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
}
}
if (interaction.isModalSubmit() && interaction.customId.startsWith('submit_') && !interaction.customId.startsWith('submit_add_')) {
const pkgDetail = interaction.fields.getTextInputValue('pkg_input').trim();
let rawLink = interaction.fields.getTextInputValue('link_input').trim();
const rawMoney = interaction.fields.getTextInputValue('money_input').replace(/[^0-9]/g, '');
const total = parseInt(rawMoney);
if (!rawLink.startsWith('http://') && !rawLink.startsWith('https://')) rawLink = 'https://' + rawLink;
if (isNaN(total) || total < 1000) return interaction.reply({ content: '❌ Số tiền không hợp lệ! Vui lòng nhập từ 1.000đ trở lên.', ephemeral: true });
const maGD = Math.floor(10000 + Math.random() * 90000).toString();
pendingOrders.set(maGD, {
channelId: interaction.channel.id,
userId: interaction.user.id,
serviceName: pkgDetail,
link: rawLink,
total: total,
createdAt: Date.now()
});
saveOrders();
      // Hàm tự tạo chuỗi chuẩn VietQR / Napas 247 điền sẵn STK, Số tiền & Nội dung BUFFxxxxx
      function buildNapasQR(bin, stk, amount, info) {
        const f = (id, val) => id + String(val.length).padStart(2, '0') + val;
        const acc = f('00', bin) + f('01', stk);
        const merchant = f('00', 'A000000727') + f('01', acc) + f('02', 'QRIBFTTA');
        const addData = f('08', info);
        const raw =
          f('00', '01') +
          f('01', '12') +
          f('38', merchant) +
          f('53', '704') +
          f('54', String(amount)) +
          f('58', 'VN') +
          f('59', 'SACHI SERVICE') +
          f('60', 'HO CHI MINH') +
          f('62', addData) +
          '6304';
        let crc = 0xFFFF;
        for (let i = 0; i < raw.length; i++) {
          crc ^= raw.charCodeAt(i) << 8;
          for (let j = 0; j < 8; j++) {
            crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
          }
        }
        return raw + (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
      }

      const qrPayload = buildNapasQR(CONFIG.BANK_BIN, CONFIG.TIMO_STK, total, 'BUFF' + maGD);
      const qrBuffer = await QRCode.toBuffer(qrPayload, {
        width: 450,
        margin: 2,
        color: { dark: '#000000', light: '#FFFFFF' }
      });

      const qrEmbed = new EmbedBuilder()
        .setTitle('💳 THANH TOÁN TỰ ĐỘNG — SACHI SERVICE (TIMO)')
        .setDescription(
          '• **Gói dịch vụ:** ' + pkgDetail + '\n' +
          '• **Link nhận buff:** `' + rawLink + '`\n' +
          '• **Ngân hàng:** Timo (BVBank)\n' +
          '• **Số tài khoản:** `' + CONFIG.TIMO_STK + '`\n' +
          '• **Số tiền cần CK:** `' + total + '` VNĐ\n' +
          '• **Nội dung CK:** `BUFF' + maGD + '`\n\n' +
          '⚠️ Quét mã QR bên dưới (đã điền sẵn tiền & nội dung) hoặc chạm vào các ô xám để copy!'
        )
        .setImage('attachment://sachi-qr.png')
        .setThumbnail(CONFIG.BANK_IMAGE_URL)
        .setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' })
        .setColor(0xf8c8dc);

      const staffActionRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('duyet_tay_' + maGD)
          .setLabel('✅ Duyệt Đơn Thủ Công (Staff)')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('khach_huy_don')
          .setLabel('❌ Hủy Đơn')
          .setStyle(ButtonStyle.Secondary)
      );

      await interaction.reply({
        embeds: [qrEmbed],
        components: [staffActionRow],
        files: [{ attachment: qrBuffer, name: 'sachi-qr.png' }]
      });
    }
  } catch (err) {
    console.error('Chi tiet loi:', err);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: '❌ Chi tiết lỗi: ' + err.message, ephemeral: true }).catch(() => {});
    } else {
      await interaction.editReply({ content: '❌ Chi tiết lỗi: ' + err.message }).catch(() => {});
    }
  }
});

client.login(CONFIG.TOKEN);
