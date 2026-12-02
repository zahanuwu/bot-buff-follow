const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionsBitField,
  SlashCommandBuilder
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
  BANNER_URL: 'https://postimg.cc',
  BANK_IMAGE_URL: 'https://postimg.cc',
  RULE_CHANNEL_ID: '1563961920204046526',
  CATEGORY_ID: '1565577575454081034',
  WARRANTY_CATEGORY_ID: '1565577575454081034',
  LOG_BANK_ID: '1577715423808589945',
  PUBLIC_ORDER_CHANNEL_ID: '1577816318605000874',
  TRANSCRIPT_CHANNEL_ID: '1565577581775032341',
  BACKUP_CHANNEL_ID: '1565577581775032341',
  ADMIN_ROLE_ID: '1562861570793541772',
  SUPPORT_ROLE_ID: '1565263618961055775'
};

const DEFAULT_PRICES = {
  fb_main:
    '╭━━━ ୨♡୧ ━━━╮\n𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 𝐏𝐑𝐈𝐂𝐄𝐋𝐈𝐒𝐓\n╰━━━ ୨♡୧ ━━━╯\n\n' +
    '**୨୧ 01. ♡ TĂNG NGƯỜI THEO DÕI (FOLLOW)**\n' +
    '♡ **Follow Via Việt:** 40.000đ / 1K *(Bảo hành 30 ngày)*\n' +
    '♡ **Follow Quốc Tế (Global):** 25.000đ / 1K *(Tốc độ nhanh • Không bảo hành)*\n' +
    '♡ **Follow Quốc Tế — Ít tụt:** 40.000đ / 1K *(Ổn định • Hạn chế tụt)*\n' +
    '♡ **Follow Giá Rẻ:** 20.000đ / 1K *(Lên nhanh • Có thể tụt)*\n\n' +
    '**୨୧ 02. ❤️ TĂNG CẢM XÚC BÀI VIẾT**\n' +
    '♡ **Like / Cảm xúc Việt Nam (Lên chậm):** 12.000đ / 1K *(Phù hợp kéo tương tác tự nhiên)*\n' +
    '♡ **Like / Cảm xúc Việt Nam (Lên nhanh):** 22.000đ / 1K *(Đủ loại: Like, Tim, Thương, Haha, Wow, Buồn, Phẫn)*\n\n' +
    '**୨୧ 03. 💬 TĂNG CẢM XÚC BÌNH LUẬN**\n' +
    '♡ **Cảm xúc bình luận Việt Nam:** 45.000đ / 1K *(Đủ cảm xúc)*\n\n' +
    '**୨୧ 04. 🚩 TĂNG LIKE & FOLLOW FANPAGE**\n' +
    '♡ **Like + Follow Page Via Việt:** 50.000đ / 1K *(Bảo hành 30 ngày)*\n' +
    '♡ **Like + Follow Page Via Việt (Gói 2):** 65.000đ / 1K *(Bảo hành 30 ngày)*\n' +
    '♡ **Like + Follow Page Quốc Tế:** 25.000đ / 1K *(Không bảo hành)*\n' +
    '♡ **Like + Follow Page Quốc Tế — Ít tụt:** 40.000đ / 1K\n\n' +
    '**୨୧ 05. 👥 TĂNG THÀNH VIÊN NHÓM (MEMBER GROUP)**\n' +
    '♡ **Member Group Việt Nam:** 55.000đ / 1K *(Tăng độ uy tín & quy mô cộng đồng)*\n\n' +
    '**୨୧ 06. ▶️ TĂNG LƯỢT XEM VIDEO & REELS**\n' +
    '♡ **View Video / Reels (Thường):** 12.000đ / 1K • **View 3 giây:** 15.000đ / 1K\n' +
    '♡ **View Video (Siêu nhanh):** 22.000đ / 1K • **View Reels 3s (Tốc độ cao):** 30.000đ / 1K\n\n' +
    '**୨୧ 07. 👁️ MẮT XEM LIVESTREAM (MAX 5K MẮT)**\n' +
    '• 15p: **30.000đ** | 30p: **45.000đ** | 45p: **65.000đ** | 60p: **85.000đ** | 90p: **130.000đ** | 120p: **170.000đ** | 180p: **245.000đ** | 240p: **315.000đ**\n\n' +
    '**୨୧ 08. ↗️ CHIA SẺ BÀI VIẾT & LIVESTREAM**\n' +
    '♡ **Chia sẻ bài viết (Tài khoản Việt):** 35.000đ / 1K\n' +
    '♡ **Chia sẻ Livestream vào hội nhóm:** 400.000đ / 1K *(Kéo mắt tự nhiên)*\n\n' +
    '━━━━━━━━━━━━━━━━━━\n**୨୧ LƯU Ý:** Giá tính trên 1.000 lượt (K = 1.000đ). Không đặt trùng đơn cùng lúc khi đơn cũ chưa chạy xong để tránh lỗi.',

  fb_friend:
    '╭━━━ ୨♡୧ ━━━╮\n𝐅𝐀𝐂𝐄𝐁𝐎𝐎𝐊 𝐀𝐃𝐃 𝐅𝐑𝐈𝐄𝐍𝐃𝐒\n╰━━━ ୨♡୧ ━━━╯\n\n' +
    '**୨୧ 01. 🤝 TĂNG LỜI MỜI KẾT BẠN**\n' +
    '♡ **Kết bạn tài khoản Việt Nam:** 65.000đ / 1K *(Bảo hành 30 ngày • Tối đa 5K bạn bè)*\n' +
    '♡ **Kết bạn tốc độ cao (Siêu nhanh):** 50.000đ / 1K *(Không bảo hành • Tối đa 5K bạn bè)*\n\n' +
    '━━━━━━━━━━━━━━━━━━\n**୨୧ LƯU Ý QUAN TRỌNG:**\n' +
    '• Tài khoản Facebook giới hạn tối đa **5.000 bạn bè**, vui lòng kiểm tra danh sách trước khi đặt.\n' +
    '• Các gói không ghi bảo hành đều **không hỗ trợ bù lượt khi tụt**.\n' +
    '• Giá tính trên **1.000 lượt (K = 1.000đ)**.',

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
const STORE_FILE = path.join(__dirname, 'sachi_v22_store.json');
const DEFAULT_STORE = {
  prices: Object.assign({}, DEFAULT_PRICES),
  customItems: [],
  users: {},       // { userId: { xu, stamps, refBy, refCount, totalSpent, ordersCount } }
  vouchers: {},    // { CODE: { type: 'percent'|'fixed', value: 10, uses: 10, ownerId: null } }
  blacklist: [],   // [ userId ]
  ordersHistory: {} // { maGD: { ... } }
};

function loadStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      return {
        prices: Object.assign({}, DEFAULT_PRICES, parsed.prices || {}),
        customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
        users: parsed.users || {},
        vouchers: parsed.vouchers || {},
        blacklist: Array.isArray(parsed.blacklist) ? parsed.blacklist : [],
        ordersHistory: parsed.ordersHistory || {}
      };
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(DEFAULT_STORE));
}

let STORE = loadStore();

function getUserData(userId) {
  if (!STORE.users[userId]) {
    STORE.users[userId] = {
      xu: 0,
      stamps: 0,
      lastDaily: '',
      refBy: null,
      refRewarded: false,
      refCount: 0,
      totalSpent: 0,
      ordersCount: 0
    };
  }
  return STORE.users[userId];
}

function saveStore() {
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(STORE, null, 2), 'utf8');
  } catch (e) {}
}

async function backupStoreToDiscord() {
  try {
    const ch = await client.channels.fetch(CONFIG.BACKUP_CHANNEL_ID).catch(() => null);
    if (!ch) return;
    const buf = Buffer.from(JSON.stringify(STORE, null, 2), 'utf8');
    await ch.send({
      content: '💾 **SAO LƯU DỮ LIỆU TỰ ĐỘNG V22** — <t:' + Math.floor(Date.now() / 1000) + ':F>',
      files: [{ attachment: buf, name: 'sachi_v22_backup.json' }]
    });
  } catch (e) {}
}

const pendingOrders = new Map(); // maGD -> orderObj
const userCarts = new Map();     // userId -> [ { pkg, link, amount, giftNote } ]

async function sendSafeDM(userId, payload) {
  try {
    if (!userId) return;
    const u = await client.users.fetch(userId).catch(() => null);
    if (u) await u.send(payload).catch(() => {});
  } catch (e) {}
}

function createAutoVoucher(prefix, type, value, uses, ownerId = null) {
  const code = prefix + Math.floor(1000 + Math.random() * 9000);
  STORE.vouchers[code] = { type, value, uses, ownerId };
  saveStore();
  return code;
}

function buildShopComponents() {
  const rows = [];
  const topItems = STORE.customItems.filter(i => i.position === 'top');
  const bottomCustomItems = STORE.customItems.filter(i => i.position === 'bottom');

  if (topItems.length > 0) {
    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('sachi_menu_top')
          .setPlaceholder('Bấm vào để xem bảng giá buff')
          .addOptions(
            topItems.slice(0, 25).map(item => ({
              label: item.label.slice(0, 100),
              description: (item.description || 'Bấm để xem bảng giá & đặt đơn').slice(0, 100),
              value: item.id,
              emoji: item.emoji || '🎀'
            }))
          )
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

  rows.push(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('btn_tu_van').setLabel('💡 Gợi Ý Gói').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('btn_tinh_tien').setLabel('🧮 Tính Giá Nhanh').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('btn_xem_gio').setLabel('🛍️ Giỏ Hàng').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('btn_bao_hanh').setLabel('🛠️ Bảo Hành / Lỗi').setStyle(ButtonStyle.Danger)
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

function isValidSocialLink(url) {
  return /^https?:\/\/(www\.|m\.|vt\.|vm\.)?(facebook\.com|fb\.com|fb\.watch|tiktok\.com|instagram\.com|youtube\.com|youtu\.be|t\.me|threads\.net|shopee\.vn)\/.+/i.test(url.trim());
}

function buildNapasQR(amount, info) {
  const amtStr = String(amount);
  const tag54 = '54' + String(amtStr.length).padStart(2, '0') + amtStr;
  const sub08 = '08' + String(info.length).padStart(2, '0') + info;
  const tag62 = '62' + String(sub08.length).padStart(2, '0') + sub08;
  const raw =
    '000201010212' +
    '38570010A000000727' +
    '012700069633880113' +
    '90218250339840208QRIBFTTA' +
    '5303704' +
    tag54 +
    '5802VN' +
    tag62 +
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

const app = express();
const TRANSCRIPT_DIR = path.join(__dirname, 'transcripts');
if (!fs.existsSync(TRANSCRIPT_DIR)) fs.mkdirSync(TRANSCRIPT_DIR);

app.use('/view', express.static(TRANSCRIPT_DIR));
app.get('/', (req, res) => res.send('Sachi Service Bot V22 dang hoat dong 24/7!'));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log('Web Server V22 da mo tai cong ' + PORT));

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

async function openModalDirect(interaction, modalData) {
  return await client.rest.post(
    `/interactions/${interaction.id}/${interaction.token}/callback`,
    { body: { type: 9, data: modalData } }
  );
}

async function sendMainBanggia(channel) {
  const mainEmbed = new EmbedBuilder()
    .setTitle('・୨୧・SACHI BUFF SERVICE・୨୧・')
    .setDescription(
      '🎀 Baby cần buff acc thì bấm vào thanh bên dưới để xem bảng giá & đặt đơn nha!\n\n' +
      '**୨ৎ LƯU Ý TRƯỚC KHI BOOK**\n\n' +
      '♡ Các dịch vụ có bảo hành sẽ được ghi rõ trong mô tả dịch vụ.\n' +
      '♡ Dịch vụ không ghi rõ bảo hành mặc định là không bảo hành.\n' +
      '♡ Các dịch vụ không ghi rõ tình trạng tuột buff mặc định là không hỗ trợ xử lý khi tuột.\n\n' +
      'Baby vui lòng đọc kỹ thông tin dịch vụ trước khi đặt đơn để tránh hiểu lầm nha.'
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

function maskUserName(name) {
  if (!name || name.length <= 3) return 'baby***';
  return name.slice(0, 3) + '***';
}

async function processOrderPaid(order, maGD, receivedAmount, methodLabel) {
  if (order.reminderTimer) clearTimeout(order.reminderTimer);
  const ticketChannel = await client.channels.fetch(order.channelId).catch(() => null);
  const logChannel = await client.channels.fetch(CONFIG.LOG_BANK_ID).catch(() => null);
  const publicChannel = await client.channels.fetch(CONFIG.PUBLIC_ORDER_CHANNEL_ID).catch(() => null);

  const uData = getUserData(order.userId);
  uData.totalSpent += receivedAmount;
  uData.ordersCount += 1;

  // 1. Tích tem Mua 5 Tặng 1 (chỉ tính đơn từ 25.000đ trở lên để giữ lãi)
  let stampMsg = '';
  let stampVoucher = null;
  if (receivedAmount >= 25000) {
    uData.stamps += 1;
    if (uData.stamps >= 5) {
      uData.stamps = 0;
      stampVoucher = createAutoVoucher('TEM5-', 'fixed', 10000, 1, order.userId);
      stampMsg = '\n🏆 **Đủ 5 Tem Tích Lũy!** Tặng ngay Voucher giảm `10.000đ`: `' + stampVoucher + '` *(đơn sau từ 30k)*';
    } else {
      stampMsg = '\n🎟️ **Tích Tem:** `' + uData.stamps + '/5 Tem` *(Đủ 5 tem nhận Voucher 10.000đ)*';
    }
  }

  // 2. Hoa hồng giới thiệu 3% đơn đầu tiên (tối đa 5.000 Xu)
  if (uData.refBy && !uData.refRewarded && receivedAmount >= 15000) {
    uData.refRewarded = true;
    const bonusXu = Math.min(5000, Math.floor(receivedAmount * 0.03));
    if (bonusXu > 0) {
      const refUser = getUserData(uData.refBy);
      refUser.xu += bonusXu;
      await sendSafeDM(uData.refBy, {
        embeds: [
          new EmbedBuilder()
            .setTitle('💸 HOA HỒNG GIỚI THIỆU BẠN BÈ')
            .setDescription(
              'Bạn vừa nhận được **`+' + bonusXu.toLocaleString('vi-VN') + ' Xu`** (3% hoa hồng) từ đơn hàng đầu tiên của người bạn đã mời!\n' +
              '💰 **Số dư Xu hiện tại:** `' + refUser.xu.toLocaleString('vi-VN') + ' Xu`'
            )
            .setColor(0xf8c8dc)
        ]
      });
    }
  }

  STORE.ordersHistory[maGD] = {
    maGD,
    userId: order.userId,
    userName: order.userName || 'Khách hàng',
    serviceName: order.serviceName,
    link: order.link,
    total: receivedAmount,
    giftNote: order.giftNote || '',
    paidAt: Date.now()
  };
  saveStore();
  backupStoreToDiscord();

  if (ticketChannel) {
    const giftText = order.giftNote ? '\n🎁 **Quà tặng hộ / Lời nhắn:** ' + order.giftNote : '';
    const successEmbed = new EmbedBuilder()
      .setTitle('✅ ĐÃ NHẬN ĐƯỢC THANH TOÁN!')
      .setDescription(
        'Hệ thống đã xác nhận `' + receivedAmount.toLocaleString('vi-VN') + 'đ` cho mã `BUFF' + maGD + '` *(' + methodLabel + ')*.\n\n' +
        '📦 **Dịch vụ:** ' + order.serviceName + '\n' +
        '🔗 **Link nhận buff:** `' + order.link + '`' + giftText + stampMsg + '\n\n' +
        '🚀 *Đơn hàng của bạn đang được Chủ Shop / Support xử lý!*'
      )
      .setColor(0x00ff00);

    const rowBtns = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('dong_kenh_' + maGD).setLabel('🔒 Hoàn Thành & Đóng Kênh').setStyle(ButtonStyle.Danger)
    );

    if (receivedAmount >= 40000) {
      rowBtns.addComponents(
        new ButtonBuilder().setCustomId('spin_wheel_' + maGD).setLabel('🎰 Quay Quà Tri Ân (1 Lượt)').setStyle(ButtonStyle.Primary)
      );
    }

    await ticketChannel.send({
      content: '<@&' + CONFIG.ADMIN_ROLE_ID + '> <@&' + CONFIG.SUPPORT_ROLE_ID + '>',
      embeds: [successEmbed],
      components: [rowBtns]
    });
  }

  if (stampVoucher) {
    await sendSafeDM(order.userId, {
      embeds: [
        new EmbedBuilder()
          .setTitle('🏆 CHÚC MỪNG BABY ĐỦ 5 TEM TÍCH LŨY!')
          .setDescription(
            'Bạn vừa hoàn thành đủ 5 đơn tích tem tại **Sachi Service**!\n' +
            '🎟️ **Mã Voucher giảm `10.000đ`:** `' + stampVoucher + '`\n' +
            '📌 *Nhập mã này vào ô Mã giảm giá khi đặt đơn từ `30.000đ` trở lên nhé!*'
          )
          .setColor(0xf8c8dc)
      ]
    });
  }

  if (publicChannel) {
    const pubEmbed = new EmbedBuilder()
      .setDescription(
        '🎀 Bạn **' + maskUserName(order.userName) + '** vừa đặt thành công **' + order.serviceName + '** — `' + receivedAmount.toLocaleString('vi-VN') + 'đ` ✨'
      )
      .setColor(0xf8c8dc)
      .setTimestamp();
    await publicChannel.send({ embeds: [pubEmbed] }).catch(() => {});
  }

  if (logChannel) {
    const revenueEmbed = new EmbedBuilder()
      .setTitle('💰 ĐƠN HÀNG MỚI ĐÃ THANH TOÁN')
      .addFields(
        { name: '🔖 Mã GD', value: '`BUFF' + maGD + '`', inline: true },
        { name: '💵 Thực thu', value: '`' + receivedAmount.toLocaleString('vi-VN') + 'đ`', inline: true },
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
}
client.once('ready', async () => {
  console.log('Sachi Service Bot V22 da san sang: ' + client.user.tag);
  const commands = [
    new SlashCommandBuilder().setName('banggia').setDescription('Đăng bảng giá Sachi Service V22'),
    new SlashCommandBuilder().setName('themmuc').setDescription('[Admin] Thêm mục dịch vụ mới'),
    new SlashCommandBuilder().setName('suagia').setDescription('[Admin] Sửa nội dung bảng giá'),
    new SlashCommandBuilder().setName('xoamuc').setDescription('[Admin] Xóa mục dịch vụ tự tạo'),
    new SlashCommandBuilder()
      .setName('taoma')
      .setDescription('[Admin] Tạo mã giảm giá / Voucher')
      .addStringOption(o => o.setName('code').setDescription('Tên mã (VD: SACHI10)').setRequired(true))
      .addStringOption(o => o.setName('loai').setDescription('percent (%) hoặc fixed (VNĐ)').setRequired(true)
        .addChoices({ name: 'Giảm theo %', value: 'percent' }, { name: 'Giảm tiền mặt (VNĐ)', value: 'fixed' }))
      .addIntegerOption(o => o.setName('giatri').setDescription('Số % hoặc số tiền giảm').setRequired(true))
      .addIntegerOption(o => o.setName('luot').setDescription('Số lượt dùng tối đa').setRequired(true)),
    new SlashCommandBuilder()
      .setName('chan')
      .setDescription('[Admin] Chặn hoặc mở chặn khách spam/boom đơn')
      .addUserOption(o => o.setName('khach').setDescription('Chọn người dùng').setRequired(true)),
    new SlashCommandBuilder()
      .setName('diemdanh')
      .setDescription('Điểm danh hàng ngày nhận Xu giảm giá'),
    new SlashCommandBuilder()
      .setName('gioithieu')
      .setDescription('Xem mã giới thiệu bạn bè hoặc nhập mã người mời')
      .addStringOption(o => o.setName('ma_moi').setDescription('Nhập mã REF của người giới thiệu (nếu có)').setRequired(false)),
    new SlashCommandBuilder()
      .setName('vi')
      .setDescription('Xem số dư Xu, số Tem tích lũy & lịch sử chi tiêu cá nhân'),
    new SlashCommandBuilder()
      .setName('testbank')
      .setDescription('[Admin] Giả lập nhận tiền Timo tự động')
      .addStringOption(o => o.setName('magd').setDescription('Mã giao dịch (VD: BUFF12345)').setRequired(true))
      .addIntegerOption(o => o.setName('sotien').setDescription('Số tiền đã chuyển').setRequired(true))
  ];
  await client.application.commands.set(commands);
});

client.on('messageCreate', async (message) => {
  if (message.channel.id === CONFIG.LOG_BANK_ID) {
    const content = message.content + ' ' + message.embeds.map(e => (e.title || '') + ' ' + (e.description || '')).join(' ');
    const matchCode = content.match(/BUFF(\d{5})/i);
    const matchMoney = content.match(/\+?\s?([\d.,]+)\s?(VND|đ|vnđ)/i);
    if (matchCode && matchMoney) {
      const maGD = matchCode[1];
      const receivedAmount = parseInt(matchMoney[1].replace(/[.,]/g, ''), 10);
      const order = pendingOrders.get(maGD);
      if (order && receivedAmount >= order.total) {
        await processOrderPaid(order, maGD, receivedAmount, 'Timo Auto');
      }
    }
  }
});

const spunOrders = new Set();
const staffCallCooldown = new Map();

client.on('interactionCreate', async (interaction) => {
  try {
    // 1. SLASH COMMANDS
    if (interaction.isChatInputCommand()) {
      const { commandName } = interaction;

      if (commandName === 'banggia') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin/Support mới dùng được!', ephemeral: true });
        await sendMainBanggia(interaction.channel);
        return interaction.reply({ content: '✅ Đã đăng bảng giá Sachi Service V22!', ephemeral: true });
      }

      if (commandName === 'themmuc') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Không có quyền!', ephemeral: true });
        return interaction.reply({ ...buildThemMucPayload(), ephemeral: true });
      }

      if (commandName === 'suagia') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Không có quyền!', ephemeral: true });
        return interaction.reply({ ...buildSuaGiaPayload(), ephemeral: true });
      }

      if (commandName === 'xoamuc') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Không có quyền!', ephemeral: true });
        return interaction.reply({ ...buildXoaMucPayload(), ephemeral: true });
      }

      if (commandName === 'taoma') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Không có quyền!', ephemeral: true });
        const code = interaction.options.getString('code').trim().toUpperCase();
        const type = interaction.options.getString('loai');
        const value = interaction.options.getInteger('giatri');
        const uses = interaction.options.getInteger('luot');
        STORE.vouchers[code] = { type, value, uses, ownerId: null };
        saveStore();
        return interaction.reply({
          content: '🎟️ Đã tạo mã **`' + code + '`** (Giảm `' + value + (type === 'percent' ? '%' : 'đ') + '`, tối đa `' + uses + '` lượt dùng)!',
          ephemeral: true
        });
      }

      if (commandName === 'chan') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Không có quyền!', ephemeral: true });
        const target = interaction.options.getUser('khach');
        const idx = STORE.blacklist.indexOf(target.id);
        if (idx === -1) {
          STORE.blacklist.push(target.id);
          saveStore();
          return interaction.reply({ content: '🚫 Đã thêm <@' + target.id + '> vào danh sách chặn đặt đơn!', ephemeral: true });
        } else {
          STORE.blacklist.splice(idx, 1);
          saveStore();
          return interaction.reply({ content: '✅ Đã gỡ chặn cho <@' + target.id + '>!', ephemeral: true });
        }
      }

      if (commandName === 'diemdanh') {
        const u = getUserData(interaction.user.id);
        const today = new Date().toISOString().slice(0, 10);
        if (u.lastDaily === today) {
          return interaction.reply({ content: '⏳ Hôm nay baby đã điểm danh rồi! Quay lại vào ngày mai nha (`' + u.xu.toLocaleString('vi-VN') + ' Xu`).', ephemeral: true });
        }
        const reward = Math.floor(50 + Math.random() * 101); // 50 - 150 Xu giữ lãi an toàn
        u.lastDaily = today;
        u.xu += reward;
        saveStore();

        const dmEmbed = new EmbedBuilder()
          .setTitle('📅 ĐIỂM DANH THÀNH CÔNG — SACHI SERVICE')
          .setDescription(
            '🎀 Baby vừa nhận được **`+' + reward + ' Xu`** từ điểm danh hôm nay!\n' +
            '💰 **Tổng số dư hiện tại:** `' + u.xu.toLocaleString('vi-VN') + ' Xu` *(1 Xu = 1đ giảm giá tối đa 10% đơn)*.'
          )
          .setColor(0xf8c8dc);

        await sendSafeDM(interaction.user.id, { embeds: [dmEmbed] });
        return interaction.reply({ embeds: [dmEmbed], ephemeral: true });
      }

      if (commandName === 'gioithieu') {
        const u = getUserData(interaction.user.id);
        const inputRef = interaction.options.getString('ma_moi');
        if (inputRef) {
          const refId = inputRef.replace(/^REF/i, '').trim();
          if (refId === interaction.user.id) return interaction.reply({ content: '❌ Không thể tự nhập mã của chính mình!', ephemeral: true });
          if (u.refBy) return interaction.reply({ content: '⚠️ Baby đã nhập mã giới thiệu trước đó rồi!', ephemeral: true });
          if (!STORE.users[refId] && !interaction.guild.members.cache.has(refId)) {
            return interaction.reply({ content: '❌ Mã giới thiệu không tồn tại!', ephemeral: true });
          }
          u.refBy = refId;
          getUserData(refId).refCount += 1;
          saveStore();
          return interaction.reply({ content: '✅ Đã gắn mã giới thiệu thành công! Người mời sẽ nhận 3% hoa hồng khi baby hoàn thành đơn đầu tiên.', ephemeral: true });
        }

        const myCode = 'REF' + interaction.user.id;
        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setTitle('🤝 CHƯƠNG TRÌNH GIỚI THIỆU BẠN BÈ')
              .setDescription(
                '• **Mã giới thiệu của bạn:** `' + myCode + '`\n' +
                '• **Số bạn bè đã mời:** `' + u.refCount + '` người\n' +
                '• **Quyền lợi:** Khi bạn bè dùng lệnh `/gioithieu ma_moi:' + myCode + '` và thanh toán đơn đầu tiên từ `15.000đ`, bạn nhận ngay **3% hoa hồng** vào Xu giảm giá!'
              )
              .setColor(0xf8c8dc)
          ],
          ephemeral: true
        });
      }

      if (commandName === 'vi') {
        const u = getUserData(interaction.user.id);
        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setTitle('👛 VÍ THÀNH VIÊN — SACHI SERVICE')
              .setDescription(
                '• **Số dư Xu:** `' + u.xu.toLocaleString('vi-VN') + ' Xu` *(Giảm tối đa 10% cho đơn từ 15k)*\n' +
                '• **Tem tích lũy:** `' + u.stamps + '/5 Tem` *(Đủ 5 tem đơn từ 25k nhận Voucher 10.000đ)*\n' +
                '• **Tổng đơn đã đặt:** `' + u.ordersCount + '` đơn\n' +
                '• **Tổng chi tiêu:** `' + u.totalSpent.toLocaleString('vi-VN') + 'đ`'
              )
              .setColor(0xf8c8dc)
          ],
          ephemeral: true
        });
      }

      if (commandName === 'testbank') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin mới dùng được!', ephemeral: true });
        const rawCode = interaction.options.getString('magd').toUpperCase().replace('BUFF', '').trim();
        const money = interaction.options.getInteger('sotien');
        const order = pendingOrders.get(rawCode);
        if (!order) return interaction.reply({ content: '❌ Không tìm thấy đơn chờ `BUFF' + rawCode + '`!', ephemeral: true });
        await processOrderPaid(order, rawCode, money, 'Test Admin');
        return interaction.reply({ content: '✅ Đã duyệt giả lập đơn `BUFF' + rawCode + '` thành công!', ephemeral: true });
    // 2. MENU CHỌN BẢNG GIÁ & QUẢN LÝ
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'sachi_menu_top' || interaction.customId === 'sachi_menu_main') {
        const selected = interaction.values[0];
        let fullText = STORE.prices[selected] || 'Đang cập nhật...';
        let titleLabel = selected;
        const customObj = STORE.customItems.find(i => i.id === selected);
        if (customObj) {
          fullText = customObj.content;
          titleLabel = customObj.label;
        } else {
          const names = {
            fb_main: 'Facebook Pricelist',
            fb_friend: 'Facebook Add Friends',
            tiktok: 'TikTok Pricelist',
            instagram: 'Instagram Pricelist',
            youtube: 'YouTube Pricelist'
          };
          titleLabel = names[selected] || selected;
        }

        const chunks = splitEmbedSmart(fullText);
        const embeds = chunks.map((chunk, idx) => {
          const eb = new EmbedBuilder().setDescription(chunk).setColor(0xf8c8dc);
          if (idx === chunks.length - 1) eb.setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' });
          return eb;
        });

        const orderRow = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('open_ticket_' + selected)
            .setLabel('🛒 Mở Đơn / Thêm Giỏ Hàng (' + titleLabel.slice(0, 30) + ')')
            .setStyle(ButtonStyle.Success)
        );

        return interaction.reply({ embeds, components: [orderRow], ephemeral: true });
      }

      if (interaction.customId === 'select_goi_y') {
        const val = interaction.values[0];
        const tips = {
          tip_follow: '🌟 **Gợi ý tăng Follow bền đẹp:**\n• **TikTok:** *Theo dõi người dùng thật — Ít tụt* (`120.000đ/1K`)\n• **Facebook:** *Follow Via Việt — Bảo hành 30 ngày* (`40.000đ/1K`)\n• **Instagram:** *Theo dõi Việt Nam tài khoản cũ* (`80.000đ/1K`)',
          tip_like: '❤️ **Gợi ý tăng Tim / Like kéo tương tác:**\n• **TikTok:** *Tim Việt Nam — Ít tụt* (`18.000đ/1K`)\n• **Facebook:** *Like/Cảm xúc Việt Nam lên nhanh* (`22.000đ/1K`)\n• **Instagram:** *Tim Việt Nam* (`33.000đ/1K`)',
          tip_view: '▶️ **Gợi ý tăng View lên đề xuất:**\n• **TikTok:** *View không tụt Real Monetizable* (`8.000đ/1K`)\n• **YouTube:** *View ít tụt #6425* (`50.000đ/1K`)',
          tip_live: '👁️ **Gợi ý kéo Mắt Live & PK:**\n• **TikTok:** *Mắt Live Việt Nam 30p (`85.000đ`) / 60p (`170.000đ`)*\n• **Facebook:** *Mắt Live 30p (`45.000đ`) / 60p (`85.000đ`)*'
        };
        return interaction.reply({ content: tips[val] || 'Chọn mục tiêu để xem gợi ý!', ephemeral: true });
      }

      if (interaction.customId === 'admin_edit_price') {
        const targetId = interaction.values[0];
        return await openModalDirect(interaction, {
          custom_id: 'modal_save_price_' + targetId,
          title: 'CẬP NHẬT NỘI DUNG BẢNG GIÁ',
          components: [{
            type: 1,
            components: [{
              type: 4,
              custom_id: 'new_price_content',
              label: 'Dán toàn bộ nội dung bảng giá mới',
              style: 2,
              required: true
            }]
          }]
        });
      }

      if (interaction.customId === 'admin_delete_custom') {
        const targetId = interaction.values[0];
        STORE.customItems = STORE.customItems.filter(i => i.id !== targetId);
        saveStore();
        return interaction.update({ content: '✅ Đã xóa mục thành công! Gõ lại `/banggia` để cập nhật.', components: [] });
      }
    }

    // 3. CÁC NÚT BẤM (BUTTONS)
    if (interaction.isButton()) {
      if (interaction.customId === 'btn_tu_van') {
        const menu = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('select_goi_y')
            .setPlaceholder('👇 Baby đang muốn tăng chỉ số nào?')
            .addOptions([
              { label: 'Tăng Follow bền đẹp, ít tụt', value: 'tip_follow', emoji: '🌟' },
              { label: 'Tăng Tim / Cảm xúc tương tác thật', value: 'tip_like', emoji: '❤️' },
              { label: 'Tăng View video lên xu hướng', value: 'tip_view', emoji: '▶️' },
              { label: 'Kéo Mắt xem Livestream / PK', value: 'tip_live', emoji: '👁️' }
            ])
        );
        return interaction.reply({ content: '💡 **TRỢ LÝ TƯ VẤN CHỌN GÓI SACHI SERVICE**', components: [menu], ephemeral: true });
      }

      if (interaction.customId === 'btn_tinh_tien') {
        return await openModalDirect(interaction, {
          custom_id: 'modal_calc_price',
          title: 'MÁY TÍNH GIÁ NHANH',
          components: [
            { type: 1, components: [{ type: 4, custom_id: 'calc_unit_price', label: 'Đơn giá gói trên 1K (VD: 18000)', style: 1, required: true }] },
            { type: 1, components: [{ type: 4, custom_id: 'calc_qty', label: 'Số lượng muốn buff (VD: 2500)', style: 1, required: true }] }
          ]
        });
      }

      if (interaction.customId === 'btn_xem_gio') {
        const cart = userCarts.get(interaction.user.id) || [];
        if (cart.length === 0) {
          return interaction.reply({ content: '🛍️ Giỏ hàng của baby đang trống! Hãy chọn một dịch vụ ở bảng giá bên trên và bấm **Thêm vào Giỏ Hàng** nhé.', ephemeral: true });
        }
        const sum = cart.reduce((acc, item) => acc + item.amount, 0);
        const listStr = cart.map((it, i) => (i + 1) + '. **' + it.pkg + '** — `' + it.amount.toLocaleString('vi-VN') + 'đ`\n   🔗 `' + it.link + '`').join('\n');
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('checkout_cart').setLabel('💳 Thanh Toán Cả Giỏ (' + sum.toLocaleString('vi-VN') + 'đ)').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId('clear_cart').setLabel('🗑️ Xóa Giỏ Hàng').setStyle(ButtonStyle.Secondary)
        );
        return interaction.reply({
          embeds: [new EmbedBuilder().setTitle('🛍️ GIỎ HÀNG CỦA BABY').setDescription(listStr + '\n\n💰 **Tổng cộng:** `' + sum.toLocaleString('vi-VN') + 'đ`').setColor(0xf8c8dc)],
          components: [row],
          ephemeral: true
        });
      }

      if (interaction.customId === 'clear_cart') {
        userCarts.delete(interaction.user.id);
        return interaction.update({ content: '🗑️ Đã làm trống giỏ hàng!', embeds: [], components: [] });
      }

      if (interaction.customId === 'checkout_cart') {
        if (STORE.blacklist.includes(interaction.user.id)) return interaction.reply({ content: '🚫 Tài khoản của bạn đang bị hạn chế đặt đơn.', ephemeral: true });
        const cart = userCarts.get(interaction.user.id) || [];
        if (cart.length === 0) return interaction.reply({ content: '⚠️ Giỏ hàng trống!', ephemeral: true });
        const total = cart.reduce((acc, i) => acc + i.amount, 0);
        const pkgSummary = cart.map(i => i.pkg + ' (' + i.amount.toLocaleString('vi-VN') + 'đ)').join(' + ');
        const linkSummary = cart.map(i => i.link).join(' | ');
        userCarts.delete(interaction.user.id);
        return await createOrderTicketAndQR(interaction, pkgSummary, linkSummary, total, '', true);
      }

      if (interaction.customId === 'btn_bao_hanh') {
        return await openModalDirect(interaction, {
          custom_id: 'modal_warranty',
          title: 'BÁO LỖI / BẢO HÀNH ĐƠN HÀNG',
          components: [
            { type: 1, components: [{ type: 4, custom_id: 'w_code', label: 'Mã giao dịch cũ (VD: BUFF12345)', style: 1, required: true }] },
            { type: 1, components: [{ type: 4, custom_id: 'w_reason', label: 'Mô tả tình trạng (tụt lượt, chưa lên...)', style: 2, required: true }] }
          ]
        });
      }

      if (interaction.customId === 'open_add_top' || interaction.customId === 'open_add_bottom') {
        const pos = interaction.customId === 'open_add_bottom' ? 'bottom' : 'top';
        return await openModalDirect(interaction, {
          custom_id: 'modal_add_item_' + pos,
          title: pos === 'bottom' ? 'THÊM MỤC THANH DƯỚI' : 'THÊM MỤC THANH TRÊN',
          components: [
            { type: 1, components: [{ type: 4, custom_id: 'item_name', label: 'Tên mục hiển thị', style: 1, required: true }] },
            { type: 1, components: [{ type: 4, custom_id: 'item_emoji', label: 'Icon Emoji (VD: 💎)', style: 1, required: false }] },
            { type: 1, components: [{ type: 4, custom_id: 'item_desc', label: 'Mô tả ngắn', style: 1, required: false }] },
            { type: 1, components: [{ type: 4, custom_id: 'item_content', label: 'Nội dung bảng giá chi tiết', style: 2, required: true }] }
          ]
        });
      }

      if (interaction.customId.startsWith('open_ticket_')) {
        if (STORE.blacklist.includes(interaction.user.id)) {
          return interaction.reply({ content: '🚫 Tài khoản của bạn đang bị hạn chế đặt đơn tại shop.', ephemeral: true });
        }
        const key = interaction.customId.replace('open_ticket_', '').slice(0, 40);
        return await openModalDirect(interaction, {
          custom_id: 'submit_order_' + key,
          title: 'TẠO ĐƠN & TỰ TÍNH GIÁ',
          components: [
            { type: 1, components: [{ type: 4, custom_id: 'pkg_name', label: 'Tên gói muốn buff', placeholder: 'VD: Tim TikTok Việt Nam', style: 1, required: true }] },
            { type: 1, components: [{ type: 4, custom_id: 'unit_and_qty', label: 'Đơn giá/1K & Số lượng (VD: 18000 x 2000)', placeholder: 'Nhập: 18000 x 2000 (hoặc nhập thẳng tổng tiền)', style: 1, required: true }] },
            { type: 1, components: [{ type: 4, custom_id: 'target_link', label: 'Dán Link cần buff (hoặc ghi GIOHANG để thêm giỏ)', placeholder: 'https://...', style: 1, required: true }] },
            { type: 1, components: [{ type: 4, custom_id: 'voucher_code', label: 'Mã Voucher giảm giá (hoặc ghi DUNGXU)', placeholder: 'Bỏ trống nếu không có', style: 1, required: false }] },
{ type: 1, components: [{ type: 4, custom_id: 'gift_note', label: 'Tặng hộ bạn bè / Ghi chú (nếu có)', placeholder: 'VD: Tặng @BanBe - Chúc mừng sinh nhật!', style: 1, required: false }] }
]
});
}
if (interaction.customId.startsWith('call_staff_')) {
const maGD = interaction.customId.replace('call_staff_', '');
const last = staffCallCooldown.get(interaction.channel.id) || 0;
if (Date.now() - last < 10 * 60 * 1000) {
return interaction.reply({ content: '⏳ Bạn vừa gọi Staff rồi, vui lòng chờ 10 phút giữa mỗi lần gọi nhé!', ephemeral: true });
}
staffCallCooldown.set(interaction.channel.id, Date.now());
return interaction.reply({
content: '🔔 KHÁCH HÀNG CẦN HỖ TRỢ GẤP ĐƠN BUFF' + maGD + '! <@&' + CONFIG.ADMIN_ROLE_ID + '> <@&' + CONFIG.SUPPORT_ROLE_ID + '>'
});
}
if (interaction.customId.startsWith('extend_order_')) {
const maGD = interaction.customId.replace('extend_order_', '');
const order = pendingOrders.get(maGD);
if (!order) return interaction.reply({ content: '⚠️ Đơn hàng đã được duyệt hoặc đã hủy.', ephemeral: true });
return interaction.reply({ content: '⏰ Đã gia hạn giữ chỗ đơn BUFF' + maGD + ' thêm 15 phút! Baby tranh thủ chuyển khoản nha.' });
}
if (interaction.customId.startsWith('spin_wheel_')) {
const maGD = interaction.customId.replace('spin_wheel_', '');
if (spunOrders.has(maGD)) return interaction.reply({ content: '⚠️ Đơn hàng này đã quay thưởng rồi!', ephemeral: true });
spunOrders.add(maGD);
const prizes = [
{ label: '🎟️ Voucher giảm 5% cho đơn sau!', type: 'voucher_pct', val: 5 },
{ label: '🎟️ Voucher giảm 5.000đ cho đơn sau!', type: 'voucher_fix', val: 5000 },
{ label: '🪙 Cộng nóng +150 Xu vào ví!', type: 'xu', val: 150 },
{ label: '🪙 Cộng nóng +100 Xu vào ví!', type: 'xu', val: 100 },
{ label: '🍀 Chúc may mắn lần sau (+50 Xu an ủi)!', type: 'xu', val: 50 }
];
const win = prizes[Math.floor(Math.random() * prizes.length)];
const u = getUserData(interaction.user.id);
let extraMsg = '';
if (win.type === 'xu') {
u.xu += win.val;
saveStore();
extraMsg = 'Số dư hiện tại: ' + u.xu.toLocaleString('vi-VN') + ' Xu';
} else if (win.type === 'voucher_pct') {
const code = createAutoVoucher('SPIN5-', 'percent', 5, 1, interaction.user.id);
extraMsg = 'Mã Voucher của bạn: ' + code + '';
} else {
const code = createAutoVoucher('SPIN5K-', 'fixed', 5000, 1, interaction.user.id);
extraMsg = 'Mã Voucher của bạn: ' + code + '';
}
await sendSafeDM(interaction.user.id, {
embeds: [
new EmbedBuilder()
.setTitle('🎰 KẾT QUẢ VÒNG QUAY TRI ÂN — SACHI SERVICE')
.setDescription('Chúc mừng baby đã trúng: ' + win.label + '\n' + extraMsg)
.setColor(0xf8c8dc)
]
});
return interaction.reply({
content: '🎰 KẾT QUẢ QUAY THƯỞNG: Chúc mừng <@' + interaction.user.id + '> trúng ' + win.label + ' (' + extraMsg + ') — Bot đã gửi chi tiết vào tin nhắn riêng (DM) của bạn!'
});
}
if (interaction.customId.startsWith('duyet_tay_')) {
if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin/Support mới duyệt được!', ephemeral: true });
const maGD = interaction.customId.replace('duyet_tay_', '');
const order = pendingOrders.get(maGD);
if (!order) return interaction.reply({ content: '⚠️ Đơn đã duyệt hoặc không tồn tại.', ephemeral: true });
await processOrderPaid(order, maGD, order.total, 'Duyệt tay bởi ' + interaction.user.username);
return interaction.reply({ content: '✅ Đã duyệt thủ công thành công!', ephemeral: true });
}
if (interaction.customId === 'khach_huy_don') {
await interaction.reply('❌ Đơn đã hủy. Phòng sẽ tự đóng sau 5 giây...');
setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
return;
}
if (interaction.customId.startsWith('dong_kenh_')) {
if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin/Support mới đóng được!', ephemeral: true });
const maGD = interaction.customId.replace('dong_kenh_', '');
const histOrder = STORE.ordersHistory[maGD];
await interaction.reply('🔒 Đang lưu lịch sử giao dịch và gửi phiếu hoàn thành cho khách...');
const fileName = interaction.channel.name + '-' + Date.now() + '.html';
const attachment = await discordTranscripts.createTranscript(interaction.channel, {
limit: -1,
returnType: 'attachment',
filename: fileName,
saveImages: true,
poweredBy: false
});
fs.writeFileSync(path.join(TRANSCRIPT_DIR, fileName), attachment.attachment);
const renderDomain = process.env.RENDER_EXTERNAL_URL || ('http://localhost:' + PORT);
const viewUrl = renderDomain + '/view/' + fileName;
const viewRow = new ActionRowBuilder().addComponents(
new ButtonBuilder().setLabel('🌐 Xem Lịch Sử Giao Dịch (Web)').setStyle(ButtonStyle.Link).setURL(viewUrl)
);
const transChannel = await client.channels.fetch(CONFIG.TRANSCRIPT_CHANNEL_ID).catch(() => null);
if (transChannel) {
await transChannel.send({
content: '📁 LỊCH SỬ ĐƠN HOÀN THÀNH: ' + interaction.channel.name + ' | Duyệt đóng bởi <@' + interaction.user.id + '>',
files: [attachment],
components: [viewRow]
});
}
if (histOrder && histOrder.userId) {
const thankCode = createAutoVoucher('THANK5-', 'percent', 5, 1, histOrder.userId);
await sendSafeDM(histOrder.userId, {
embeds: [
new EmbedBuilder()
.setTitle('🎀 ĐƠN HÀNG CỦA BABY ĐÃ HOÀN THÀNH!')
.setDescription(
'Cảm ơn baby đã tin tưởng và ủng hộ Sachi Service!\n\n' +
'• Mã đơn: BUFF' + maGD + '\n' +
'• Gói dịch vụ: ' + histOrder.serviceName + '\n' +
'• Link buff: ' + histOrder.link + '\n\n' +
'🎟️ Quà tri ân đơn tiếp theo: Mã giảm 5% (' + thankCode + ')\n' +
'📄 Baby có thể bấm nút bên dưới để xem lại toàn bộ lịch sử giao dịch bất cứ lúc nào nha!'
)
.setColor(0xf8c8dc)
],
components: [viewRow]
});
}
setTimeout(() => interaction.channel.delete().catch(() => {}), 3000);
return;
}
}
// 4. XỬ LÝ FORM MODAL
if (interaction.isModalSubmit()) {
if (interaction.customId === 'modal_calc_price') {
const unit = parseInt(interaction.fields.getTextInputValue('calc_unit_price').replace(/\D/g, ''), 10) || 0;
const qty = parseInt(interaction.fields.getTextInputValue('calc_qty').replace(/\D/g, ''), 10) || 0;
const total = Math.ceil((unit * qty) / 1000);
return interaction.reply({
content: '🧮 KẾT QUẢ TÍNH GIÁ:\n• Đơn giá: ' + unit.toLocaleString('vi-VN') + 'đ / 1K\n• Số lượng: ' + qty.toLocaleString('vi-VN') + '\n👉 Tổng tiền cần thanh toán: ' + total.toLocaleString('vi-VN') + 'đ',
ephemeral: true
});
}
if (interaction.customId === 'modal_warranty') {
const wCode = interaction.fields.getTextInputValue('w_code').trim().toUpperCase();
const wReason = interaction.fields.getTextInputValue('w_reason').trim();
const wChannel = await interaction.guild.channels.create({
name: 'baohanh-' + interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10),
type: ChannelType.GuildText,
parent: CONFIG.WARRANTY_CATEGORY_ID,
permissionOverwrites: [
{ id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
{ id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
{ id: CONFIG.ADMIN_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
{ id: CONFIG.SUPPORT_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
]
});
const rawId = wCode.replace('BUFF', '');
const oldOrder = STORE.ordersHistory[rawId];
const oldInfo = oldOrder
? '\n📦 Đơn cũ tìm thấy: ' + oldOrder.serviceName + ' (' + oldOrder.total.toLocaleString('vi-VN') + 'đ)\n🔗 Link cũ: ' + oldOrder.link + ''
: '\n⚠️ Không tìm thấy mã này trong lịch sử tự động, Staff sẽ kiểm tra thủ công.';
const closeBtn = new ActionRowBuilder().addComponents(
new ButtonBuilder().setCustomId('khach_huy_don').setLabel('🔒 Đóng Phòng Bảo Hành').setStyle(ButtonStyle.Danger)
);
await wChannel.send({
content: '🛠️ YÊU CẦU BẢO HÀNH / BÁO LỖI ĐƠN — <@' + interaction.user.id + '> | <@&' + CONFIG.ADMIN_ROLE_ID + '> <@&' + CONFIG.SUPPORT_ROLE_ID + '>',
embeds: [
new EmbedBuilder()
.setTitle('🛠️ PHIẾU HỖ TRỢ BẢO HÀNH')
.setDescription('• Mã đơn: ' + wCode + '\n• Tình trạng: ' + wReason + oldInfo)
.setColor(0xff9900)
],
components: [closeBtn]
});
return interaction.reply({ content: '✅ Đã mở phòng bảo hành tại <#' + wChannel.id + '>!', ephemeral: true });
}
if (interaction.customId.startsWith('modal_add_item_')) {
const position = interaction.customId.replace('modal_add_item_', '');
const label = interaction.fields.getTextInputValue('item_name').trim();
const emoji = interaction.fields.getTextInputValue('item_emoji').trim() || '🎀';
const description = interaction.fields.getTextInputValue('item_desc').trim() || 'Bấm để xem bảng giá & đặt đơn';
const content = interaction.fields.getTextInputValue('item_content').trim();
STORE.customItems.push({ id: 'custom_' + Date.now(), position, label, emoji, description, content });
saveStore();
return interaction.reply({ content: '✅ Đã tạo mục ' + label + '! Gõ lại /banggia để cập nhật.', ephemeral: true });
}
if (interaction.customId.startsWith('modal_save_price_')) {
const targetId = interaction.customId.replace('modal_save_price_', '');
const newContent = interaction.fields.getTextInputValue('new_price_content').trim();
const customObj = STORE.customItems.find(i => i.id === targetId);
if (customObj) customObj.content = newContent;
else STORE.prices[targetId] = newContent;
saveStore();
return interaction.reply({ content: '✅ Đã cập nhật bảng giá thành công!', ephemeral: true });
}
if (interaction.customId.startsWith('submit_order_')) {
const pkgName = interaction.fields.getTextInputValue('pkg_name').trim();
const unitQtyRaw = interaction.fields.getTextInputValue('unit_and_qty').trim();
const rawLink = interaction.fields.getTextInputValue('target_link').trim();
const vCode = (interaction.fields.getTextInputValue('voucher_code') || '').trim().toUpperCase();
const giftNote = (interaction.fields.getTextInputValue('gift_note') || '').trim();
let baseTotal = 0;
let qtyLabel = '';
if (unitQtyRaw.toLowerCase().includes('x') || unitQtyRaw.includes('')) {
const parts = unitQtyRaw.toLowerCase().split(/[x]/).map(s => parseInt(s.replace(/\D/g, ''), 10) || 0);
if (parts[0] > 0 && parts[1] > 0) {
baseTotal = Math.ceil((parts[0] * parts[1]) / 1000);
qtyLabel = ' (' + parts[1].toLocaleString('vi-VN') + ' lượt)';
}
} else {
baseTotal = parseInt(unitQtyRaw.replace(/\D/g, ''), 10) || 0;
}
if (baseTotal < 1000) {
return interaction.reply({ content: '❌ Số tiền không hợp lệ (tối thiểu 1.000đ). Vui lòng nhập theo dạng 18000 x 2000 hoặc nhập thẳng tổng tiền!', ephemeral: true });
}
if (rawLink.toUpperCase().startsWith('GIOHANG')) {
const cleanLink = rawLink.replace(/^GIOHANG[:\s-]*/i, '').trim();
if (!isValidSocialLink(cleanLink)) {
return interaction.reply({ content: '❌ Link không hợp lệ! Để thêm vào giỏ, nhập: GIOHANG https://...', ephemeral: true });
}
const cart = userCarts.get(interaction.user.id) || [];
cart.push({ pkg: pkgName + qtyLabel, link: cleanLink, amount: baseTotal, giftNote });
userCarts.set(interaction.user.id, cart);
return interaction.reply({
content: '🛍️ Đã thêm ' + pkgName + qtyLabel + ' (' + baseTotal.toLocaleString('vi-VN') + 'đ) vào Giỏ Hàng! Bấm nút 🛍️ Giỏ Hàng ở bảng giá chính để thanh toán gộp tất cả nhé.',
ephemeral: true
});
}
if (!isValidSocialLink(rawLink)) {
return interaction.reply({
content: '⚠️ Link không đúng định dạng! Vui lòng dán đầy đủ đường dẫn bắt đầu bằng https:// của Facebook, TikTok, Instagram hoặc YouTube nhé.',
ephemeral: true
});
}
let finalTotal = baseTotal;
let discountNote = '';
const uData = getUserData(interaction.user.id);
if (vCode === 'DUNGXU') {
if (baseTotal < 15000) {
return interaction.reply({ content: '⚠️ Chỉ áp dụng dùng Xu cho đơn từ 15.000đ trở lên!', ephemeral: true });
}
const maxDiscount = Math.floor(baseTotal * 0.1);
const usedXu = Math.min(uData.xu, maxDiscount);
if (usedXu > 0) {
uData.xu -= usedXu;
finalTotal -= usedXu;
discountNote = ' (Đã dùng ' + usedXu.toLocaleString('vi-VN') + ' Xu giảm giá)';
saveStore();
}
} else if (vCode && STORE.vouchers[vCode]) {
const v = STORE.vouchers[vCode];
if (v.uses <= 0) return interaction.reply({ content: '❌ Mã giảm giá ' + vCode + ' đã hết lượt sử dụng!', ephemeral: true });
if (v.ownerId && v.ownerId !== interaction.user.id) return interaction.reply({ content: '❌ Mã giảm giá này chỉ dành riêng cho chủ sở hữu!', ephemeral: true });
if (v.type === 'fixed' && baseTotal < v.value * 2) {
return interaction.reply({ content: '⚠️ Mã ' + vCode + ' chỉ áp dụng cho đơn từ ' + (v.value * 2).toLocaleString('vi-VN') + 'đ trở lên!', ephemeral: true });
}
let disc = v.type === 'percent' ? Math.min(15000, Math.floor(baseTotal * (v.value / 100))) : v.value;
finalTotal = Math.max(1000, baseTotal - disc);
v.uses -= 1;
discountNote = ' (Áp mã ' + vCode + ' giảm ' + disc.toLocaleString('vi-VN') + 'đ)';
saveStore();
} else if (vCode) {
return interaction.reply({ content: '❌ Mã giảm giá ' + vCode + ' không tồn tại! Hãy xóa trống ô này hoặc nhập mã đúng.', ephemeral: true });
}
        return await createOrderTicketAndQR(interaction, pkgName + qtyLabel + discountNote, rawLink, finalTotal, giftNote, false);
      } catch (err) {
        console.error('Chi tiet loi V22:', err);
        if (!interaction.replied && !interaction.deferred) {
          await interaction.reply({ content: '❌ Lỗi xử lý: ' + err.message, ephemeral: true }).catch(() => {});
        }
      }
    });
async function createOrderTicketAndQR(interaction, serviceName, rawLink, total, giftNote, isCart) {
const maGD = Math.floor(10000 + Math.random() * 90000).toString();
const cleanName = interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'khach';
const ticketChannel = await interaction.guild.channels.create({
name: 'don-' + cleanName + '-' + maGD,
type: ChannelType.GuildText,
parent: CONFIG.CATEGORY_ID,
permissionOverwrites: [
{ id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
{ id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
{ id: CONFIG.ADMIN_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
{ id: CONFIG.SUPPORT_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
]
});
const reminderTimer = setTimeout(async () => {
if (pendingOrders.has(maGD)) {
const ch = await client.channels.fetch(ticketChannel.id).catch(() => null);
if (ch) {
const extRow = new ActionRowBuilder().addComponents(
new ButtonBuilder().setCustomId('extend_order_' + maGD).setLabel('⏰ Gia Hạn Thêm 15p').setStyle(ButtonStyle.Primary),
new ButtonBuilder().setCustomId('khach_huy_don').setLabel('❌ Hủy Đơn').setStyle(ButtonStyle.Secondary)
);
await ch.send({
content: '🎀 <@' + interaction.user.id + '> ơi, đơn hàng BUFF' + maGD + ' vẫn đang chờ thanh toán nhé! Đơn giữ chỗ sẽ tự hủy sau 15 phút nữa nếu chưa nhận được chuyển khoản.',
components: [extRow]
}).catch(() => {});
}
setTimeout(() => {
if (pendingOrders.has(maGD)) {
pendingOrders.delete(maGD);
ticketChannel.delete().catch(() => {});
}
}, 15 * 60 * 1000);
}
}, 10 * 60 * 1000);
pendingOrders.set(maGD, {
channelId: ticketChannel.id,
userId: interaction.user.id,
userName: interaction.user.username,
serviceName,
link: rawLink,
total,
giftNote,
reminderTimer
});
const qrPayload = buildNapasQR(total, 'BUFF' + maGD);
const qrBuffer = await QRCode.toBuffer(qrPayload, {
width: 450,
margin: 2,
color: { dark: '#000000', light: '#FFFFFF' }
});
const giftLine = giftNote ? '• Tặng hộ / Lời nhắn: ' + giftNote + '\n' : '';
const qrEmbed = new EmbedBuilder()
.setTitle('💳 THANH TOÁN TỰ ĐỘNG — SACHI SERVICE (TIMO)')
.setDescription(
'• Gói dịch vụ: ' + serviceName + '\n' +
'• Link nhận buff: ' + rawLink + '\n' +
giftLine +
'• Ngân hàng: Timo (BVBank)\n' +
'• Số tài khoản: ' + CONFIG.TIMO_STK + '\n' +
'• Số tiền cần CK: ' + total + ' VNĐ\n' +
'• Nội dung CK: BUFF' + maGD + '\n\n' +
'⚠️ Quét mã QR bên dưới (đã điền sẵn tiền & nội dung) hoặc chạm vào các ô xám để copy!'
)
.setImage('attachment://sachi-qr.png')
.setThumbnail(CONFIG.BANK_IMAGE_URL)
.setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' })
.setColor(0xf8c8dc);
const actionRow = new ActionRowBuilder().addComponents(
new ButtonBuilder().setCustomId('duyet_tay_' + maGD).setLabel('✅ Duyệt Thủ Công (Staff)').setStyle(ButtonStyle.Success),
new ButtonBuilder().setCustomId('call_staff_' + maGD).setLabel('🔔 Gọi Staff Gấp').setStyle(ButtonStyle.Primary),
new ButtonBuilder().setCustomId('khach_huy_don').setLabel('❌ Hủy Đơn').setStyle(ButtonStyle.Secondary)
);
await ticketChannel.send({
content: '🎀 Xin chào <@' + interaction.user.id + '>! Hóa đơn thanh toán tự động của baby ở bên dưới:',
embeds: [qrEmbed],
components: [actionRow],
files: [{ attachment: qrBuffer, name: 'sachi-qr.png' }]
});
return interaction.reply({
content: '✅ Đã tạo phòng thanh toán riêng cho baby tại <#' + ticketChannel.id + '>!',
ephemeral: true
});
}
client.login(CONFIG.TOKEN);
