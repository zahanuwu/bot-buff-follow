const {
  Client,
  GatewayIntentBits,
  EmbedBuilder, AttachmentBuilder,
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
const { hydrateFromGist } = require('./bot-khach/state-store');
const { botKhachCommands, registerBotKhach } = require('./bot-khach');

const CONFIG = {
  TOKEN: process.env.DISCORD_TOKEN,
  TIMO_STK: '9021825033984',
  BANK_BIN: '963388',
  BANNER_URL: 'https://i.postimg.cc/LsDh1rbG/IMG-3555.jpg',
  BANK_IMAGE_URL: 'https://i.postimg.cc/nzLrY0yy/IMG-7659.png',
  RULE_CHANNEL_ID: '1563961920204046526',
  CATEGORY_ID: '1586033304920924200',
  WARRANTY_CATEGORY_ID: '1586033644768862258',
  LOG_BANK_ID: '1583758414335709367',
  PUBLIC_ORDER_CHANNEL_ID: '1586028391549632705',
  TRANSCRIPT_CHANNEL_ID: '1583129449891627088',
  BACKUP_CHANNEL_ID: '1583129449891627088',
  ADMIN_ROLE_ID: '1583129243477483657',
  SUPPORT_ROLE_ID: '1583129243477483657'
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
const DEFAULT_TIPS = [
  {
    id: 'tip_1',
    label: 'Tăng Follow bền đẹp, ít tụt',
    emoji: '🌟',
    content:
      '• **TikTok:** *Theo dõi người dùng thật — Ít tụt* (`120.000đ/1K`)\n' +
      '• **Facebook:** *Follow Via Việt — Bảo hành 30 ngày* (`40.000đ/1K`)\n' +
      '• **Instagram:** *Theo dõi Việt Nam — Tài khoản cũ* (`80.000đ/1K`)'
  },
  {
    id: 'tip_2',
    label: 'Tăng Tim / Cảm xúc tương tác thật',
    emoji: '❤️',
    content:
      '• **TikTok:** *Tim Việt Nam — Ít tụt* (`18.000đ/1K`)\n' +
      '• **Facebook:** *Like / Cảm xúc Việt Nam lên nhanh* (`22.000đ/1K`)\n' +
      '• **Instagram:** *Tim Việt Nam* (`33.000đ/1K`)'
  },
  {
    id: 'tip_3',
    label: 'Tăng View video lên xu hướng / đề xuất',
    emoji: '▶️',
    content:
      '• **TikTok:** *View không tụt Real Monetizable (book > 5K)* (`8.000đ/1K`)\n' +
      '• **Facebook:** *View Reels 3s tốc độ cao* (`30.000đ/1K`)\n' +
      '• **YouTube:** *View ít tụt #6425* (`50.000đ/1K`)'
  },
  {
    id: 'tip_4',
    label: 'Kéo Mắt xem Livestream & Đẩy điểm PK',
    emoji: '👁️',
    content:
      '• **TikTok Live VN:** *30p (`85.000đ`) | 60p (`170.000đ`)*\n' +
      '• **TikTok PK:** *Điểm PK Livestream* (`12.000đ/1K`)\n' +
      '• **Facebook Live:** *30p (`45.000đ`) | 60p (`85.000đ`)*'
  },
  {
    id: 'tip_5',
    label: 'Xây dựng Fanpage / Group bán hàng uy tín',
    emoji: '🚩',
    content:
      '• **Like + Follow Page Via Việt:** `50.000đ/1K` *(Bảo hành 30 ngày)*\n' +
      '• **Member Group Việt Nam:** `55.000đ/1K` *(Tăng độ uy tín cộng đồng)*\n' +
      '• **Chia sẻ bài viết tài khoản Việt:** `35.000đ/1K`'
  },
  {
    id: 'tip_6',
    label: 'Bật kiếm tiền YouTube (Sub + Giờ xem)',
    emoji: '💰',
    content:
      '• **Subscribe kiếm tiền (#6422):** `450.000đ/1K` *(Monetizable)*\n' +
      '• **Giờ xem YouTube:** `995.000đ/1K giờ` *(Yêu cầu video dài > 60 phút)*'
  },
  {
    id: 'tip_7',
    label: 'Tăng độ uy tín trang cá nhân Facebook',
    emoji: '🤝',
    content:
      '• **Kết bạn tài khoản Việt Nam:** `65.000đ/1K` *(Bảo hành 30 ngày • Max 5K bạn)*\n' +
      '• **Cảm xúc bình luận Việt Nam:** `45.000đ/1K`'
  },
  {
    id: 'tip_8',
    label: 'Gói tiết kiệm chi phí cho học sinh / sinh viên',
    emoji: '🎀',
    content:
      '• **View Instagram giá rẻ:** `5.000đ/1K`\n' +
      '• **Lưu video TikTok / Tim IG ít tụt:** `8.000đ/1K`\n' +
      '• **Like Facebook Việt Nam lên chậm:** `12.000đ/1K`'
  }
];

const STORE_FILE = path.join(__dirname, 'sachi_v22_store.json');
const DEFAULT_STORE = {
  prices: Object.assign({}, DEFAULT_PRICES),
  customItems: [],
  tips: JSON.parse(JSON.stringify(DEFAULT_TIPS)),
  users: {},
  vouchers: {}, pending: {}, spunOrders: [],
  blacklist: [],
  ordersHistory: {}
};

function loadStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      return {
        prices: Object.assign({}, DEFAULT_PRICES, parsed.prices || {}),
        customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
        tips: Array.isArray(parsed.tips) && parsed.tips.length > 0 ? parsed.tips : JSON.parse(JSON.stringify(DEFAULT_TIPS)),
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
let isStoreReady = false;
const nl = '\n';

function createAutoVoucher(prefix, type, value, uses = 1, ownerId = null) {
  const code = prefix + Math.random().toString(36).slice(2, 7).toUpperCase();
  STORE.vouchers[code] = { type, value, uses, ownerId };
  saveStore();
  return code;
}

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

function syncPendingToStore() {
  if (!STORE.pending) STORE.pending = {};
  for (const k of Object.keys(STORE.pending)) {
    if (!pendingOrders.has(k)) delete STORE.pending[k];
  }
  for (const [k, v] of pendingOrders.entries()) {
    STORE.pending[k] = {
      userId: v.userId,
      username: v.username,
      channelId: v.channelId,
      serviceName: v.serviceName,
      link: v.link,
      total: v.total,
      giftNote: v.giftNote,
      isCart: v.isCart,
      createdAt: v.createdAt || Date.now()
    };
  }
}

let storeSyncTimer = null;
function saveStore() {
  try {
    syncPendingToStore();
    fs.writeFileSync(STORE_FILE, JSON.stringify(STORE, null, 2), 'utf8');
    if (process.env.GITHUB_TOKEN) {
      if (storeSyncTimer) clearTimeout(storeSyncTimer);
      storeSyncTimer = setTimeout(async () => {
        try {
          const apiUrl = 'https://api.github.com/repos/zahanuwu/bot-buff-follow/contents/sachi_v22_store.json';
          const hdrs = {
            Authorization: 'token ' + process.env.GITHUB_TOKEN,
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'GainAndIBot'
          };
          let sha = undefined;
          const g = await fetch(apiUrl, { headers: hdrs });
          if (g.ok) {
            const j = await g.json();
            sha = j.sha;
            try {
              const rem = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8'));
              if (Array.isArray(rem.customItems)) {
                const map = new Map();
                for (const it of rem.customItems) {
                  if (it?.label) map.set(String(it.label).toLowerCase(), it);
                }
                for (const it of STORE.customItems || []) {
                  if (it?.label) map.set(String(it.label).toLowerCase(), it);
                }
                STORE.customItems = Array.from(map.values());
              }
            } catch (_) {}
          }
          const finalJson = JSON.stringify(STORE, null, 2);
          fs.writeFileSync(STORE_FILE, finalJson, 'utf8');
          await fetch(apiUrl, {
            method: 'PUT',
            headers: hdrs,
            body: JSON.stringify({
              message: 'Auto merge backup store',
              content: Buffer.from(finalJson, 'utf8').toString('base64'),
              sha
            })
          });
        } catch (_) {}
      }, 2000);
    }
  } catch (e) {}
}

const app = express();
app.get('/', (req, res) => res.send('Gain & I Service Bot is Running!'));
app.get('/bill/:code', async (req, res) => {
  try {
    const safeCode = req.params.code.replace(/[^a-zA-Z0-9-]/g, '');
    const tDir = path.join(__dirname, 'transcripts');
    if (!fs.existsSync(tDir)) fs.mkdirSync(tDir, { recursive: true });
    const filePath = path.join(tDir, safeCode + '.html');
    if (!fs.existsSync(filePath) && process.env.GITHUB_TOKEN) {
      const ghRes = await fetch(
        'https://api.github.com/repos/zahanuwu/bot-buff-follow/contents/transcripts/' + safeCode + '.html',
        {
          headers: {
            Authorization: 'token ' + process.env.GITHUB_TOKEN,
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'GainAndIBot'
          }
        }
      );
      if (ghRes.ok) {
        const j = await ghRes.json();
        fs.writeFileSync(filePath, Buffer.from(j.content, 'base64'));
      }
    }
    if (fs.existsSync(filePath)) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.sendFile(filePath);
    }
    return res.status(404).send('<h3>Không tìm thấy lịch sử giao dịch này!</h3>');
  } catch (err) {
    return res.status(500).send('<h3>Lỗi tải bill: ' + err.message + '</h3>');
  }
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Web Server V22 running on port ' + PORT));

function calcCRC16(str) {
  let crc = 0xFFFF;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) crc = (crc << 1) ^ 0x1021;
      else crc <<= 1;
    }
  }
  return (crc & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
}

function tlv(tag, val) {
  const s = String(val);
  return tag + s.length.toString().padStart(2, '0') + s;
}

function buildNapasQR(amount, addInfo) {
  const merchantInfo = tlv('00', 'A000000727') + tlv('01', tlv('00', CONFIG.BANK_BIN) + tlv('01', CONFIG.TIMO_STK)) + tlv('02', 'QRIBFTTA');
  const payload =
    tlv('00', '01') +
    tlv('01', '12') +
    tlv('38', merchantInfo) +
    tlv('53', '704') +
    tlv('54', Math.round(amount).toString()) +
    tlv('58', 'VN') +
    tlv('62', tlv('08', addInfo)) +
    '6304';
  return payload + calcCRC16(payload);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildEmojisAndStickers
  ]
});

const pendingOrders = new Map();
const userCarts = new Map();

async function backupStoreToDiscord() {
  try {
    const ch = await client.channels.fetch(CONFIG.BACKUP_CHANNEL_ID).catch(() => null);
    if (!ch) return;
    const buf = Buffer.from(JSON.stringify(STORE, null, 2), 'utf8');
    await ch.send({
      content: '💾 **BACKUP DỮ LIỆU TỰ ĐỘNG — SACHI SERVICE V22** (`' + new Date().toLocaleString('vi-VN') + '`)',
      files: [{ attachment: buf, name: 'sachi_v22_backup.json' }]
    }).catch(() => {});
  } catch (e) {}
}

async function sendSafeDM(userId, payload) {
  try {
    const user = await client.users.fetch(userId).catch(() => null);
    if (user) await user.send(payload).catch(() => {});
  } catch (e) {}
}

function isValidSocialLink(url) {
  const s = url.trim().toLowerCase();
  if (!s.startsWith('http://') && !s.startsWith('https://')) return false;
  return ['facebook.com', 'fb.com', 'fb.watch', 'tiktok.com', 'instagram.com', 'youtube.com', 'youtu.be'].some(d => s.includes(d));
}

function checkStaff(member) {
  if (!member) return false;
  if (member.permissions && member.permissions.has(PermissionsBitField.Flags.Administrator)) return true;
  if (member.roles && member.roles.cache) {
    return member.roles.cache.has(CONFIG.ADMIN_ROLE_ID) || member.roles.cache.has(CONFIG.SUPPORT_ROLE_ID);
  }
  return false;
}

function splitEmbedSmart(text, maxLen = 3800) {
  if (text.length <= maxLen) return [text];
  const lines = text.split('\n');
  const chunks = [];
  let cur = '';
  for (const line of lines) {
    if ((cur + '\n' + line).length > maxLen) {
      chunks.push(cur);
      cur = line;
    } else {
      cur = cur ? cur + '\n' + line : line;
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

async function openModalDirect(interaction, modalJson) {
  await client.rest.post('/interactions/' + interaction.id + '/' + interaction.token + '/callback', {
    body: { type: 9, data: modalJson }
  });
}

function buildShopComponents() {
  const topCustom = STORE.customItems.filter(i => i.position === 'top');
  const bottomCustom = STORE.customItems.filter(i => i.position !== 'top');
  const rows = [];

  if (topCustom.length > 0) {
    rows.push(
      new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('sachi_menu_top')
          .setPlaceholder('✨ Danh mục dịch vụ đặc biệt...')
          .addOptions(
            topCustom.slice(0, 25).map(item => ({
              label: item.label.slice(0, 100),
              description: (item.description || 'Bấm để xem bảng giá & đặt đơn').slice(0, 100),
              value: item.id,
              emoji: item.emoji || '🎀'
            }))
          )
      )
    );
  }

  const mainOptions = [
    { label: 'Facebook Pricelist', description: 'Follow, Like, Cảm xúc, Page, Group, Mắt Live...', value: 'fb_main', emoji: '📘' },
    { label: 'Facebook Add Friends', description: 'Tăng lời mời kết bạn tài khoản Việt & Siêu tốc', value: 'fb_friend', emoji: '🤝' },
    { label: 'TikTok Pricelist', description: 'View, Tim, Follow, Lưu, Share, PK, Mắt Live...', value: 'tiktok', emoji: '🎵' },
    { label: 'Instagram Pricelist', description: 'Tim, Follow tài khoản cũ, View, Lưu, Đăng lại...', value: 'instagram', emoji: '📸' },
    { label: 'YouTube Pricelist', description: 'Like, Sub bật kiếm tiền, View, Shorts, Giờ xem...', value: 'youtube', emoji: '▶️' },
    ...bottomCustom.map(item => ({
      label: item.label.slice(0, 100),
      description: (item.description || 'Bấm để xem bảng giá & đặt đơn').slice(0, 100),
      value: item.id,
      emoji: item.emoji || '🎀'
    }))
  ];

  rows.push(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('sachi_menu_main')
        .setPlaceholder('Bấm vào để xem bảng giá buff')
        .addOptions(mainOptions.slice(0, 25))
    )
  );

  rows.push(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('btn_tu_van').setLabel('💡 Gợi Ý Gói').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('btn_tinh_tien').setLabel('🧮 Tính Giá').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('btn_xem_gio').setLabel('🛍️ Giỏ Hàng').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('btn_check_link').setLabel('🔍 Check Link/UID').setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId('btn_bao_hanh').setLabel('🛠️ Bảo Hành').setStyle(ButtonStyle.Danger)
    )
  );

  return rows;
}

async function sendMainBanggia(channel) {
  const mainEmbed = new EmbedBuilder()
    .setTitle('୨୧ ˖ ࣪ ⊹ 𝐁Ả𝐍𝐆 𝐆𝐈Á 𝐃Ị𝐂𝐇 𝐕Ụ 𝐒𝐀𝐂𝐇𝐈 𝐒𝐄𝐑𝐕𝐈𝐂𝐄 ⊹ ࣪ ˖ ୨୧')
    .setDescription(
      '• Đặt nhiều dịch vụ cùng lúc bằng nút **🛍️ Giỏ Hàng** hoặc dùng **🧮 Tính Giá Nhanh**.\n' +
      '• Hệ thống tự động cộng **Xu điểm danh** (`/diemdanh`), **Tích 5 Tem tặng 10k**, **Vòng quay tri ân** & gửi thông báo qua tin nhắn riêng (DM)!\n' +
      '• Sử dụng lệnh `/vi` để kiểm tra Xu, số Tem tích lũy & lịch sử chi tiêu cá nhân.\n\n' +
      '**LƯU Ý TRƯỚC KHI ĐẶT**\n' +
      '> ♡ Các dịch vụ có bảo hành sẽ được ghi rõ trong mô tả dịch vụ.\n' +
      '> ♡ Dịch vụ không ghi rõ bảo hành mặc định là không bảo hành.\n' +
      '> ♡ Các dịch vụ không ghi rõ tình trạng tuột buff mặc định là không hỗ trợ xử lý khi tuột.'
    )
    .setImage(CONFIG.BANNER_URL)
    .setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' })
    .setColor(0xf8c8dc);

  await channel.send({ embeds: [mainEmbed], components: buildShopComponents() });
}

function buildThemMucPayload() {
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('open_add_top').setLabel('⬆️ Thêm Vào Thanh Trên').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('open_add_bottom').setLabel('⬇️ Thêm Vào Thanh Dưới').setStyle(ButtonStyle.Success)
  );
  return { content: '🛠️ **CHỌN VỊ TRÍ THÊM MỤC DỊCH VỤ MỚI:**', components: [row] };
}

function buildSuaGiaPayload() {
  const opts = [
    { label: 'Facebook Pricelist', value: 'fb_main', emoji: '📘' },
    { label: 'Facebook Add Friends', value: 'fb_friend', emoji: '🤝' },
    { label: 'TikTok Pricelist', value: 'tiktok', emoji: '🎵' },
    { label: 'Instagram Pricelist', value: 'instagram', emoji: '📸' },
    { label: 'YouTube Pricelist', value: 'youtube', emoji: '▶️' },
    ...STORE.customItems.map(i => ({ label: i.label.slice(0, 100), value: i.id, emoji: i.emoji || '🎀' }))
  ];
  const menu = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('admin_edit_price')
      .setPlaceholder('Chọn bảng giá cần cập nhật...')
      .addOptions(opts.slice(0, 25))
  );
  return { content: '📝 **CHỌN BẢNG GIÁ CẦN SỬA NỘI DUNG:**', components: [menu] };
}

function buildXoaMucPayload() {
  if (STORE.customItems.length === 0) return { content: '⚠️ Hiện chưa có mục tự tạo nào để xóa!' };
  const menu = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('admin_delete_custom')
      .setPlaceholder('Chọn mục tự tạo muốn xóa...')
      .addOptions(STORE.customItems.slice(0, 25).map(i => ({ label: i.label.slice(0, 100), value: i.id, emoji: i.emoji || '🗑️' })))
  );
  return { content: '🗑️ **CHỌN MỤC DỊCH VỤ MUỐN XÓA:**', components: [menu] };
}

async function processOrderPaid(order, maGD, receivedAmount, methodLabel) {
  if (STORE.ordersHistory && STORE.ordersHistory[maGD]) return;
  if (STORE.pending) delete STORE.pending[maGD];
  if (order.reminderTimer) clearTimeout(order.reminderTimer);

  const user = getUserData(order.userId);
  user.totalSpent += order.total;
  user.ordersCount += 1;

  // 1. Hoàn Xu 1% (tối đa 500 Xu/đơn)
  const cashbackXu = Math.min(500, Math.floor(order.total * 0.01));
  if (cashbackXu > 0) user.xu += cashbackXu;

  // 2. Tích Tem (chỉ đơn >= 25.000đ) -> Đủ 5 tem tặng Voucher 10.000đ
  let stampMsg = '';
  let earnedStampVoucher = null;
  if (order.total >= 25000) {
    user.stamps += 1;
    if (user.stamps >= 5) {
      user.stamps = 0;
      earnedStampVoucher = createAutoVoucher('VIP5-', 'fixed', 10000, 1, order.userId);
      stampMsg = '\n🎉 **ĐỦ 5 TEM TÍCH LŨY:** Bạn nhận ngay Voucher giảm **10.000đ** (`' + earnedStampVoucher + '`)!';
    } else {
      stampMsg = '\n🎟️ **Tích lũy Tem:** `' + user.stamps + '/5 Tem` *(Đủ 5 tem nhận Voucher 10.000đ)*';
    }
  }

  // 3. Hoa hồng giới thiệu 3% cho đơn đầu tiên >= 15.000đ
  let refMsg = '';
  if (user.refBy && !user.refRewarded && order.total >= 15000) {
    user.refRewarded = true;
    const refUser = getUserData(user.refBy);
    const bonusXu = Math.floor(order.total * 0.03);
    refUser.xu += bonusXu;
    refMsg = '\n🤝 Đã cộng **' + bonusXu + ' Xu** hoa hồng giới thiệu cho <@' + user.refBy + '>!';
    await sendSafeDM(user.refBy, {
      embeds: [
        new EmbedBuilder()
          .setTitle('🤝 NHẬN HOA HỒNG GIỚI THIỆU BẠN BÈ')
          .setDescription('Bạn của bạn vừa hoàn thành đơn đầu tiên! Shop đã cộng nóng **`+' + bonusXu + ' Xu`** vào ví của bạn.')
          .setColor(0xf8c8dc)
      ]
    });
  }

  STORE.ordersHistory[maGD] = {
    maGD,
    userId: order.userId,
    userName: order.userName,
    serviceName: order.serviceName,
    link: order.link,
    total: order.total,
    paidAt: new Date().toLocaleString('vi-VN')
  };
  saveStore();
  await backupStoreToDiscord();

  const ch = await client.channels.fetch(order.channelId).catch(() => null);
  if (ch) {
    const paidEmbed = new EmbedBuilder()
      .setTitle('✅ THANH TOÁN THÀNH CÔNG — SACHI SERVICE')
      .setDescription(
        '• **Khách hàng:** <@' + order.userId + '>\n' +
        '• **Mã giao dịch:** `BUFF' + maGD + '`\n' +
        '• **Số tiền đã nhận:** `' + receivedAmount.toLocaleString('vi-VN') + 'đ` *(' + methodLabel + ')*\n' +
        '• **Gói dịch vụ:** ' + order.serviceName + '\n' +
        '• **Link nhận buff:** `' + order.link + '`\n' +
        '• **Hoàn Xu:** `+' + cashbackXu + ' Xu` *(Tổng ví: `' + user.xu.toLocaleString('vi-VN') + ' Xu`)*' +
        stampMsg +
        refMsg + '\n\n' +
        '🌸 **Admin/Support đang lên đơn cho baby, vui lòng đợi chút xíu nhé!**'
      )
      .setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' })
      .setColor(0x00ff7f);

    const rowButtons = [
      new ButtonBuilder().setCustomId('dong_kenh_' + maGD).setLabel('🔒 Hoàn Thành & Đóng Kênh').setStyle(ButtonStyle.Danger)
    ];
    if (order.total >= 40000) {
      rowButtons.unshift(
        new ButtonBuilder().setCustomId('spin_wheel_' + maGD).setLabel('🎰 Vòng Quay Tri Ân').setStyle(ButtonStyle.Primary)
      );
    }

    await ch.send({
      content: '🔔 **ĐÃ NHẬN TIỀN!** <@&' + CONFIG.ADMIN_ROLE_ID + '> <@&' + CONFIG.SUPPORT_ROLE_ID + '>',
      embeds: [paidEmbed],
      components: [new ActionRowBuilder().addComponents(rowButtons)]
    });

    const copyEmbed = new EmbedBuilder()
      .setColor(0xf8c8dc)
      .setDescription(
        '<@' + order.userId + '> đã thanh toán đơn `BUFF' + maGD + '`\n\n' +
        '**Sản phẩm:**\n' +
        '`' + String(order.serviceName || 'Dịch vụ').replace(/\x60/g, '') + ' — ' + receivedAmount.toLocaleString('vi-VN') + 'đ`\n\n' +
        '**Link / UID:**\n' +
        '`' + String(order.link || 'Không có').replace(/\x60/g, '') + '`\n\n' +
        'Nhân viên sẽ lên đơn và báo thời gian dự kiến.'
      );
    await ch.send({ embeds: [copyEmbed] }).catch(() => {});
  }

  await sendSafeDM(order.userId, {
    embeds: [
      new EmbedBuilder()
        .setTitle('💳 THANH TOÁN THÀNH CÔNG — SACHI SERVICE')
        .setDescription(
          'Shop đã nhận được **`' + receivedAmount.toLocaleString('vi-VN') + 'đ`** cho đơn **`BUFF' + maGD + '`**:\n' +
          '• **Gói:** ' + order.serviceName + '\n' +
          '• **Hoàn Xu:** `+' + cashbackXu + ' Xu` *(Hiện có: `' + user.xu.toLocaleString('vi-VN') + ' Xu`)*' +
          stampMsg + '\n\n' +
          '🌸 Hệ thống đang tiến hành buff cho baby ngay nha!'
        )
        .setColor(0xf8c8dc)
    ]
  });

  const pubCh = await client.channels.fetch(CONFIG.PUBLIC_ORDER_CHANNEL_ID).catch(() => null);
  if (pubCh) {
    const pubEmbed = new EmbedBuilder()
      .setTitle('🛍️ ĐƠN HÀNG MỚI TẠI SACHI SERVICE')
      .setDescription(
        '• **Khách hàng:** <@' + order.userId + '>\n' +
        '• **Gói dịch vụ:** ' + order.serviceName + '\n' +
        '• **Giá trị đơn:** `' + order.total.toLocaleString('vi-VN') + 'đ`\n' +
        '• **Trạng thái:** ✅ Đã thanh toán & Đang xử lý'
      )
      .setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' })
      .setColor(0xf8c8dc);
    await pubCh.send({ embeds: [pubEmbed] }).catch(() => {});
  }

  pendingOrders.delete(maGD);
}
client.once('ready', async () => {
  if (process.env.GITHUB_TOKEN) {
    try {
      const g = await fetch('https://api.github.com/repos/zahanuwu/bot-buff-follow/contents/sachi_v22_store.json', { headers: { Authorization: 'token ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github.v3+json', 'User-Agent': 'GainAndIBot' } });
      if (g.ok) {
        const j = await g.json();
        const remote = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8'));
        STORE = Object.assign(STORE, remote); isStoreReady = true;
        fs.writeFileSync(STORE_FILE, JSON.stringify(STORE, null, 2), 'utf8');
        console.log('Da khoi phuc du lieu STORE vinh vien tu GitHub!');
      }
    } catch (e) { console.error('Loi tai store tu GitHub:', e.message); }
  }

try { const bCh = await client.channels.fetch(CONFIG.BACKUP_CHANNEL_ID).catch(() => null); if (bCh) { const msgs = await bCh.messages.fetch({ limit: 10 }); const bMsg = msgs.find(m => m.attachments.size > 0 && m.attachments.first().name.endsWith('.json')); if (bMsg) { const res = await fetch(bMsg.attachments.first().url); const remoteData = await res.json(); if (remoteData && remoteData.users) { STORE = Object.assign(STORE, remoteData); fs.writeFileSync(STORE_FILE, JSON.stringify(STORE, null, 2)); if (STORE.pending) { for (const [k, v] of Object.entries(STORE.pending)) { if (Date.now() - (v.createdAt || 0) < 30 * 60 * 1000) pendingOrders.set(k, v); } } console.log('[RESTORE] Da khoi phuc du lieu tu kenh Backup!'); } } } } catch (e) { console.error('[RESTORE ERR]', e.message); }

  await hydrateFromGist().catch(e => console.error('[GIST ERR]', e.message));

  console.log('Gain & I Online: ' + client.user.tag);
  const commands = [
    new SlashCommandBuilder().setName('banggia').setDescription('[Admin] Gửi bảng giá chính Gain & I'),
    new SlashCommandBuilder().setName('themmuc').setDescription('[Admin] Thêm mục dịch vụ mới vào bảng giá'),
    new SlashCommandBuilder().setName('suagia').setDescription('[Admin] Sửa nội dung bảng giá'),
    new SlashCommandBuilder().setName('xoamuc').setDescription('[Admin] Xóa mục dịch vụ tự tạo'),
    new SlashCommandBuilder().setName('tuvan').setDescription('[Admin] Thêm, sửa hoặc xóa mục Gợi Ý Tư Vấn'),
    new SlashCommandBuilder()
      .setName('taoma')
      .setDescription('[Admin] Tạo mã giảm giá Voucher')
      .addStringOption(o => o.setName('code').setDescription('Tên mã (VD: GAIN20)').setRequired(true))
      .addStringOption(o =>
        o
          .setName('loai')
          .setDescription('Loại giảm giá')
          .setRequired(true)
          .addChoices({ name: 'Giảm theo %', value: 'percent' }, { name: 'Giảm tiền mặt (VNĐ)', value: 'fixed' })
      )
      .addIntegerOption(o => o.setName('giatri').setDescription('Số % hoặc số tiền VNĐ').setRequired(true))
      .addIntegerOption(o => o.setName('soluot').setDescription('Số lượt dùng tối đa').setRequired(true)),
    new SlashCommandBuilder()
      .setName('chan')
      .setDescription('[Admin] Khóa hoặc mở khóa khách hàng đặt đơn')
      .addUserOption(o => o.setName('khach').setDescription('Chọn người dùng').setRequired(true)),
    new SlashCommandBuilder().setName('diemdanh').setDescription('Điểm danh nhận Xu miễn phí mỗi ngày'),
    new SlashCommandBuilder()
      .setName('gioithieu')
      .setDescription('Lấy mã mời bạn bè hoặc nhập mã người giới thiệu')
      .addStringOption(o => o.setName('ma_moi').setDescription('Nhập mã giới thiệu của bạn bè (nếu có)').setRequired(false)),
    new SlashCommandBuilder().setName('vi').setDescription('Xem số dư Xu, số Tem tích lũy và lịch sử chi tiêu'),
    new SlashCommandBuilder()
      .setName('testbank')
      .setDescription('[Admin] Giả lập nhận tiền ngân hàng để test duyệt đơn')
      .addStringOption(o => o.setName('magd').setDescription('Mã đơn (VD: BUFF12345 hoặc 12345)').setRequired(true))
      .addIntegerOption(o => o.setName('sotien').setDescription('Số tiền nhận được (VNĐ)').setRequired(true))
  ];
  if (process.env.GITHUB_TOKEN) {
    try {
      const rGh = await fetch('https://api.github.com/repos/zahanuwu/bot-buff-follow/contents/sachi_v22_store.json', { headers: { Authorization: 'token ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github.v3+json', 'User-Agent': 'GainAndIBot' } });
      if (rGh.ok) {
        const jGh = await rGh.json();
        const rem = JSON.parse(Buffer.from(jGh.content, 'base64').toString('utf8'));
        if (rem.prices) Object.assign(STORE.prices, rem.prices);
        if (Array.isArray(rem.customItems)) STORE.customItems = rem.customItems;
        if (rem.users) Object.assign(STORE.users, rem.users);
        if (rem.vouchers) Object.assign(STORE.vouchers, rem.vouchers);
        if (rem.ordersHistory) Object.assign(STORE.ordersHistory, rem.ordersHistory);
        fs.writeFileSync(STORE_FILE, JSON.stringify(STORE, null, 2), 'utf8');
      }
    } catch (_) {}
  }
  const allCommands = [...commands, ...(Array.isArray(botKhachCommands) ? botKhachCommands : [])];
  for (const g of client.guilds.cache.values()) { await g.commands.set(allCommands).catch(e => console.error(e)); } await client.application.commands.set([]);
});

client.on('messageCreate', async (message) => {
  if (message.channel.id === CONFIG.LOG_BANK_ID) {
    const content = message.content + ' ' + message.embeds.map(e => (e.title || '') + ' ' + (e.description || '')).join(' ');
    const matchCode = content.match(/BUFF(\d{5})/i);
    const matchMoney = content.match(/\+?\s*([\d.,]+)\s*(VND|VNĐ|đ)/i);
    if (matchCode && matchMoney) {
      const maGD = matchCode[1];
      const receivedAmount = parseInt(matchMoney[1].replace(/[.,]/g, ''), 10);
      const order = pendingOrders.get(maGD);
      if (order && receivedAmount >= order.total) {
        await processOrderPaid(order, maGD, receivedAmount, 'Timo Auto Bank');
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
        return interaction.reply({ content: '✅ Đã gửi bảng giá Gain & I!', ephemeral: true });
      }

      if (commandName === 'themmuc') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin/Support mới dùng được!', ephemeral: true });
        return interaction.reply({ ...buildThemMucPayload(), ephemeral: true });
      }

      if (commandName === 'suagia') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin/Support mới dùng được!', ephemeral: true });
        return interaction.reply({ ...buildSuaGiaPayload(), ephemeral: true });
      }

      if (commandName === 'xoamuc') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin/Support mới dùng được!', ephemeral: true });
        return interaction.reply({ ...buildXoaMucPayload(), ephemeral: true });
      }

      if (commandName === 'tuvan') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin/Support mới dùng được!', ephemeral: true });
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('admin_add_tip').setLabel('➕ Thêm Mục Tư Vấn').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId('admin_edit_tip').setLabel('📝 Sửa Mục Tư Vấn').setStyle(ButtonStyle.Primary),
          new ButtonBuilder().setCustomId('admin_del_tip').setLabel('🗑️ Xóa Mục Tư Vấn').setStyle(ButtonStyle.Danger)
        );
        return interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setTitle('💡 QUẢN LÝ GỢI Ý TƯ VẤN GAIN & I')
              .setDescription('Hiện đang có **`' + (STORE.tips || []).length + '`** mục tư vấn. Chọn thao tác bên dưới để tùy chỉnh trực tiếp:')
              .setColor(0xf8c8dc)
          ],
          components: [row],
          ephemeral: true
        });
      }

      if (commandName === 'taoma') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin mới dùng được!', ephemeral: true });
        const code = interaction.options.getString('code').toUpperCase().trim();
        const type = interaction.options.getString('loai');
        const value = interaction.options.getInteger('giatri');
        const uses = interaction.options.getInteger('soluot');
        STORE.vouchers[code] = { type, value, uses, ownerId: null };
        saveStore();
        return interaction.reply({
          content: '🎟️ Đã tạo mã **`' + code + '`** (Giảm `' + (type === 'percent' ? value + '%' : value.toLocaleString('vi-VN') + 'đ') + '`, `' + uses + '` lượt dùng).',
          ephemeral: true
        });
      }

      if (commandName === 'chan') {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin mới dùng được!', ephemeral: true });
        const target = interaction.options.getUser('khach');
        const idx = STORE.blacklist.indexOf(target.id);
        if (idx === -1) {
          STORE.blacklist.push(target.id);
          saveStore();
          return interaction.reply({ content: '🚫 Đã khóa <@' + target.id + '> khỏi hệ thống đặt đơn.', ephemeral: true });
        } else {
          STORE.blacklist.splice(idx, 1);
          saveStore();
          return interaction.reply({ content: '✅ Đã mở khóa đặt đơn cho <@' + target.id + '>.', ephemeral: true });
        }
      }

      if (commandName === 'diemdanh') {
        const u = getUserData(interaction.user.id);
        const today = new Date().toISOString().slice(0, 10);
        if (u.lastDaily === today) {
          return interaction.reply({ content: '⏳ Hôm nay baby đã điểm danh rồi! Quay lại vào ngày mai nha (`' + u.xu.toLocaleString('vi-VN') + ' Xu`).', ephemeral: true });
        }
        const reward = Math.floor(50 + Math.random() * 101);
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
'• Số dư Xu: ' + u.xu.toLocaleString('vi-VN') + ' Xu (Giảm tối đa 10% cho đơn từ 15k)\n' +
'• Tem tích lũy: ' + u.stamps + '/5 Tem (Đủ 5 tem đơn từ 25k nhận Voucher 10.000đ)\n' +
'• Tổng đơn đã đặt: ' + u.ordersCount + ' đơn\n' +
'• Tổng chi tiêu: ' + u.totalSpent.toLocaleString('vi-VN') + 'đ'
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
if (!order) return interaction.reply({ content: '❌ Không tìm thấy đơn chờ BUFF' + rawCode + '!', ephemeral: true });
await processOrderPaid(order, rawCode, money, 'Test Admin');
return interaction.reply({ content: '✅ Đã duyệt giả lập đơn BUFF' + rawCode + ' thành công!', ephemeral: true });
}
}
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
        const tip = (STORE.tips || []).find(t => t.id === val);
        if (!tip) return interaction.reply({ content: '⚠️ Mục tư vấn này không tồn tại!', ephemeral: true });

        const tipEmbed = new EmbedBuilder()
          .setTitle((tip.emoji || '💡') + ' ' + tip.label.toUpperCase())
          .setDescription(tip.content + '\n\n━━━━━━━━━━━━━━━━━━\n🎀 *Baby chọn dịch vụ tương ứng ở thanh bảng giá phía trên để đặt đơn nha!*')
          .setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' })
          .setColor(0xf8c8dc);

        return interaction.reply({ embeds: [tipEmbed], ephemeral: true });
      }

      if (interaction.customId === 'admin_select_edit_tip') {
        const tipId = interaction.values[0];
        const tip = (STORE.tips || []).find(t => t.id === tipId);
        if (!tip) return interaction.reply({ content: '⚠️ Không tìm thấy mục tư vấn!', ephemeral: true });
        return await openModalDirect(interaction, {
          custom_id: 'modal_edit_tip_' + tipId,
          title: 'SỬA MỤC GỢI Ý TƯ VẤN',
          components: [
            { type: 1, components: [{ type: 4, custom_id: 'tip_label', label: 'Tên tiêu đề mục tư vấn', style: 1, value: tip.label.slice(0, 100), required: true }] },
            { type: 1, components: [{ type: 4, custom_id: 'tip_emoji', label: 'Icon Emoji (VD: 🌟)', style: 1, value: tip.emoji || '💡', required: false }] },
            { type: 1, components: [{ type: 4, custom_id: 'tip_content', label: 'Nội dung gợi ý chi tiết', style: 2, value: tip.content.slice(0, 4000), required: true }] }
          ]
        });
      }

      if (interaction.customId === 'admin_select_del_tip') {
        const tipId = interaction.values[0];
        STORE.tips = (STORE.tips || []).filter(t => t.id !== tipId);
        saveStore();
        return interaction.update({ content: '✅ Đã xóa mục tư vấn thành công!', embeds: [], components: [] });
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
        const listTips = STORE.tips || [];
        if (listTips.length === 0) {
          return interaction.reply({ content: '⚠️ Hiện chưa có mục tư vấn nào.', ephemeral: true });
        }
        const menu = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('select_goi_y')
            .setPlaceholder('👇 Baby đang muốn tăng chỉ số nào?')
            .addOptions(
              listTips.slice(0, 25).map(t => ({
                label: t.label.slice(0, 100),
                value: t.id,
                emoji: t.emoji || '💡'
              }))
            )
        );
        const introEmbed = new EmbedBuilder()
          .setTitle('💡 TRỢ LÝ TƯ VẤN CHỌN GÓI SACHI SERVICE')
          .setDescription('Baby đang phân vân chưa biết chọn gói nào bền đẹp, lên nhanh? Hãy chọn mục tiêu bên dưới để shop gợi ý gói chuẩn nhất nha!')
          .setFooter({ text: '・୨ৎ・SACHI SERVICE・୨ৎ・' })
          .setColor(0xf8c8dc);

        return interaction.reply({ embeds: [introEmbed], components: [menu], ephemeral: true });
      }

      if (interaction.customId === 'admin_add_tip') {
        return await openModalDirect(interaction, {
          custom_id: 'modal_add_tip',
          title: 'THÊM MỤC GỢI Ý TƯ VẤN MỚI',
          components: [
            { type: 1, components: [{ type: 4, custom_id: 'tip_label', label: 'Tên tiêu đề (VD: Tăng Follow TikTok bền)', style: 1, required: true }] },
            { type: 1, components: [{ type: 4, custom_id: 'tip_emoji', label: 'Icon Emoji (VD: 🌟)', style: 1, required: false }] },
            { type: 1, components: [{ type: 4, custom_id: 'tip_content', label: 'Nội dung gợi ý chi tiết', style: 2, required: true }] }
          ]
        });
      }

      if (interaction.customId === 'admin_edit_tip') {
        const listTips = STORE.tips || [];
        if (listTips.length === 0) return interaction.reply({ content: '⚠️ Chưa có mục tư vấn nào để sửa!', ephemeral: true });
        const menu = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('admin_select_edit_tip')
            .setPlaceholder('Chọn mục tư vấn muốn sửa...')
            .addOptions(listTips.slice(0, 25).map(t => ({ label: t.label.slice(0, 100), value: t.id, emoji: t.emoji || '📝' })))
        );
        return interaction.reply({ content: '📝 **CHỌN MỤC TƯ VẤN MUỐN CHỈNH SỬA:**', components: [menu], ephemeral: true });
      }

      if (interaction.customId === 'admin_del_tip') {
        const listTips = STORE.tips || [];
        if (listTips.length === 0) return interaction.reply({ content: '⚠️ Chưa có mục tư vấn nào để xóa!', ephemeral: true });
        const menu = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('admin_select_del_tip')
            .setPlaceholder('Chọn mục tư vấn muốn xóa...')
            .addOptions(listTips.slice(0, 25).map(t => ({ label: t.label.slice(0, 100), value: t.id, emoji: t.emoji || '🗑️' })))
        );
        return interaction.reply({ content: '🗑️ **CHỌN MỤC TƯ VẤN MUỐN XÓA:**', components: [menu], ephemeral: true });
      }    if (interaction.customId === 'btn_check_link') {
      return await openModalDirect(interaction, {
        custom_id: 'modal_check_link',
        title: 'KIỂM TRA ĐỊNH DẠNG LINK / UID',
        components: [
          { type: 1, components: [{ type: 4, custom_id: 'check_input', label: 'Dán Link MXH hoặc UID Game cần kiểm tra', placeholder: 'VD: https://tiktok.com hoặc UID 123456789', style: 1, required: true }] }
        ]
      });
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
          return interaction.reply({ content: '🛍️ Giỏ hàng của baby đang trống! Hãy chọn một dịch vụ ở bảng giá bên trên và bấm **Mở Đơn / Thêm Giỏ Hàng** nhé.', ephemeral: true });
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
{ type: 1, components: [{ type: 4, custom_id: 'target_link', label: 'Link / UID Game / ID (hoặc ghi GIOHANG)', placeholder: 'Link MXH, UID LQ/FF, ID TikTok hoặc ghi Khong can link', style: 1, required: true }] },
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
  await interaction.channel.send({
    content: `🔔 **KHÁCH GỌI NHÂN VIÊN** (Mã đơn: \`BUFF${maGD}\`) — <@&${CONFIG.ADMIN_ROLE_ID}> <@&${CONFIG.SUPPORT_ROLE_ID}>`
  }).catch(() => {});
  return interaction.reply({ content: '✅ Đã gửi thông báo gọi Staff, vui lòng đợi chút nhé!', ephemeral: true });
}
staffCallCooldown.set(interaction.channel.id, Date.now());
return interaction.reply({
content: '🔔 KHÁCH HÀNG CẦN HỖ TRỢ GẤP ĐƠN BUFF' + maGD + '! <@&' + CONFIG.ADMIN_ROLE_ID + '> <@&' + CONFIG.SUPPORT_ROLE_ID + '>'
});
}
if (interaction.customId.startsWith('extend_order_')) {
  const maGD = interaction.customId.replace('extend_order_', '');
  let order = pendingOrders.get(maGD);
  if (!order && interaction.channel && interaction.channel.name.endsWith(maGD)) {
    order = { createdAt: Date.now(), channelId: interaction.channel.id, userId: interaction.user.id, userName: interaction.user.username, serviceName: 'Đơn khôi phục', link: 'Trong phòng', total: 0 };
    pendingOrders.set(maGD, order);
  }
  if (!order) return interaction.reply({ content: '⚠️ Đơn hàng đã được duyệt hoặc đã hủy.', ephemeral: true });
  if (order.cancelTimer) clearTimeout(order.cancelTimer);
  order.cancelTimer = setTimeout(() => { if (pendingOrders.has(maGD)) { pendingOrders.delete(maGD); interaction.channel.delete().catch(() => {}); } }, 15 * 60 * 1000);
  return interaction.reply({ content: '⏰ Đã gia hạn giữ chỗ đơn BUFF' + maGD + ' thêm 15 phút! Baby tranh thủ chuyển khoản nha.' });
}
if (interaction.customId.startsWith('spin_wheel_')) {
const maGD = interaction.customId.replace('spin_wheel_', '');
if (spunOrders.has(maGD) || (STORE.spunOrders && STORE.spunOrders.includes(maGD))) return interaction.reply({ content: '⚠️ Đơn hàng này đã quay thưởng rồi!', ephemeral: true });
spunOrders.add(maGD); if (!STORE.spunOrders) STORE.spunOrders = []; if (!STORE.spunOrders.includes(maGD)) { STORE.spunOrders.push(maGD); if (STORE.spunOrders.length > 500) STORE.spunOrders.shift(); }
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
      if (interaction.customId.startsWith('dong_kenh_')) {
        if (!checkStaff(interaction.member)) return interaction.reply({ content: '⛔ Chỉ Admin/Support mới đóng được!', ephemeral: true });
        const maGD = interaction.customId.replace('dong_kenh_', '');
        const histOrder = (STORE.ordersHistory && STORE.ordersHistory[maGD]) || null;
        await interaction.deferReply().catch(() => {});
        await interaction.editReply('🔒 Đang lưu lịch sử giao dịch và gửi phiếu hoàn thành cho khách...').catch(() => {});
        try {
          const billCode = 'BUFF' + maGD;
          const fileName = billCode + '.html';
          const tDir = typeof TRANSCRIPT_DIR !== 'undefined' ? TRANSCRIPT_DIR : path.join(__dirname, 'transcripts');
          if (!fs.existsSync(tDir)) fs.mkdirSync(tDir, { recursive: true });
          let viewRow = null;
          try {
            const attachment = await discordTranscripts.createTranscript(interaction.channel, { limit: -1, returnType: 'attachment', filename: fileName, saveImages: false, poweredBy: false });
            fs.writeFileSync(path.join(tDir, fileName), attachment.attachment);
            if (process.env.GITHUB_TOKEN) {
              fetch('https://api.github.com/repos/zahanuwu/bot-buff-follow/contents/transcripts/' + fileName, { method: 'PUT', headers: { Authorization: 'token ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github.v3+json', 'User-Agent': 'SachiBot' }, body: JSON.stringify({ message: 'Luu bill ' + fileName, content: Buffer.from(attachment.attachment).toString('base64') }) }).catch(() => {});
            }
            const viewUrl = 'https://bill.' + 'sachiservice' + '.com/bill/' + billCode;
            viewRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('🌐 Xem Transcript Trực Tiếp').setStyle(ButtonStyle.Link).setURL(viewUrl));
          } catch (transErr) { console.error('Loi transcript:', transErr.message); }
          const transChannel = await client.channels.fetch(CONFIG.TRANSCRIPT_CHANNEL_ID).catch(() => null);
          if (transChannel) {
            const transEmbed = new EmbedBuilder()
              .setColor(0xf8c8dc)
              .setTitle('📄 LƯU TRỮ GIAO DỊCH HOÀN TẤT')
              .addFields(
                { name: '📁 Kênh đơn hàng', value: interaction.channel.name, inline: false },
                { name: '👤 Khách hàng & Gói', value: histOrder ? `<@${histOrder.userId}> • ${histOrder.serviceName} (${Number(histOrder.total || 0).toLocaleString("vi-VN")}đ)` : 'Không rõ', inline: false },
                { name: '👮 Người đóng đơn', value: `<@${interaction.user.id}>`, inline: false },
                { name: '⏰ Thời gian đóng', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
              );
            const payload = { embeds: [transEmbed] };
            if (viewRow) payload.components = [viewRow];
            await transChannel.send(payload).catch(() => {});
          }
          let targetUserId = histOrder && histOrder.userId ? histOrder.userId : null;
          if (!targetUserId) {
            const initMsgs = await interaction.channel.messages.fetch({ limit: 15 }).catch(() => null);
            if (initMsgs) {
              for (const [, m] of initMsgs) {
                const txt = (m.content || '') + ' ' + (m.embeds && m.embeds[0] ? (m.embeds[0].description || '') : '');
                const matchU = txt.match(/<@!?(\d{17,20})>/);
                if (matchU && matchU[1] !== client.user.id) { targetUserId = matchU[1]; break; }
              }
            }
          }
          if (!targetUserId) {
            const userOw = interaction.channel.permissionOverwrites.cache.find(ow => ow.type === 1 && ow.id !== client.user.id);
            if (userOw) targetUserId = userOw.id;
          }
          if (targetUserId) {
            const safeSvc = String((histOrder && histOrder.serviceName) || 'Dịch vụ Sachi Service').replace(/\x60/g, '');
            const safeLnk = String((histOrder && histOrder.link) || 'Trong phiếu đơn hàng').replace(/\x60/g, '');
            let thankCode = 'SACHI5';
            try { thankCode = createAutoVoucher('THANK5-', 'percent', 5, 1, targetUserId); } catch (_) {}
            const dmEmbed = new EmbedBuilder()
              .setTitle('🎀 ĐƠN HÀNG CỦA BABY ĐÃ HOÀN THÀNH!')
              .setDescription('Cảm ơn baby đã tin tưởng và ủng hộ **Sachi Service**!\n\n• **Mã đơn:** BUFF' + maGD + '\n• **Gói dịch vụ:** ' + safeSvc + '\n• **Link / UID:** ' + safeLnk + '\n\n🎟️ **Quà tri ân đơn tiếp theo:** Mã giảm **5%** (' + thankCode + ')\n📄 Baby có thể bấm nút bên dưới để xem lại toàn bộ lịch sử giao dịch bất cứ lúc nào nha!')
              .setColor(0xf8c8dc);
            const dmPayload = { embeds: [dmEmbed] };
            if (viewRow) dmPayload.components = [viewRow];
            await client.users.send(targetUserId, dmPayload).catch(async (dmErr) => {
              console.error('Loi DM:', dmErr.message);
              if (transChannel) await transChannel.send('⚠️ Không gửi được DM cho <@' + targetUserId + '>: ' + dmErr.message).catch(() => {});
            });
          }
        } catch (err) { console.error('Loi dong_kenh:', err.message); }
        setTimeout(() => interaction.channel.delete().catch(() => {}), 3000);
        return;
      }
      if (interaction.customId === 'khach_huy_don') {
for (const [k, v] of pendingOrders.entries()) { if (v.channelId === interaction.channel.id) { if (v.reminderTimer) clearTimeout(v.reminderTimer); if (v.cancelTimer) clearTimeout(v.cancelTimer); pendingOrders.delete(k); } }
await interaction.reply('❌ Đơn đã hủy. Phòng sẽ tự đóng sau 5 giây...');
setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
return;
}
    }
// 4. XỬ LÝ FORM MODAL
if (interaction.isModalSubmit()) {
if (interaction.customId === 'modal_add_tip') {
const label = interaction.fields.getTextInputValue('tip_label').trim();
const emoji = interaction.fields.getTextInputValue('tip_emoji').trim() || '💡';
const content = interaction.fields.getTextInputValue('tip_content').trim();
STORE.tips = STORE.tips || [];
STORE.tips.push({ id: 'tip_' + Date.now(), label, emoji, content });
saveStore();
return interaction.reply({ content: '✅ Đã thêm mục tư vấn ' + label + ' thành công!', ephemeral: true });
}
if (interaction.customId.startsWith('modal_edit_tip_')) {
const tipId = interaction.customId.replace('modal_edit_tip_', '');
const tip = (STORE.tips || []).find(t => t.id === tipId);
if (tip) {
tip.label = interaction.fields.getTextInputValue('tip_label').trim();
tip.emoji = interaction.fields.getTextInputValue('tip_emoji').trim() || '💡';
tip.content = interaction.fields.getTextInputValue('tip_content').trim();
saveStore();
}
return interaction.reply({ content: '✅ Đã cập nhật mục tư vấn thành công!', ephemeral: true });
}
      if (interaction.customId === 'modal_check_link') {
        const val = interaction.fields.getTextInputValue('check_input').trim();
        const isSocial = isValidSocialLink(val);
        const isUidOrId = /^\d{5,20}$/.test(val) || /^@[a-zA-Z0-9._]{2,30}$/.test(val);
        const isNoLink = ['khong can link', 'không cần link', 'no link', 'none'].includes(val.toLowerCase());

        let resultMsg = '';
        let colorHex = 0x00ff7f;

        if (isSocial) {
          resultMsg = '✅ **Link Mạng Xã Hội hợp lệ!**\n• **Link:** `' + val + '`\n• **Lưu ý:** Đảm bảo tài khoản/bài viết đang bật **Công khai (Public)** trước khi đặt đơn nha!';
        } else if (isUidOrId) {
          resultMsg = '✅ **UID Game / ID TikTok hợp lệ!**\n• **Mã:** `' + val + '`\n• **Lưu ý:** Kiểm tra kỹ từng ký tự để tránh buff nhầm tài khoản khác!';
        } else if (isNoLink) {
          resultMsg = '✅ **Hợp lệ cho dịch vụ không cần Link!**\n• Bạn có thể dán `' + val + '` vào ô đặt đơn bình thường.';
        } else {
          colorHex = 0xff4d4d;
          resultMsg =
            '❌ **Sai định dạng Link / UID!** (`' + val + '`)\n\n' +
            '**Chỉ chấp nhận 1 trong các dạng chuẩn sau:**\n' +
            '• **Link MXH:** Phải bắt đầu bằng `https://` *(Facebook, TikTok, Instagram, YouTube)*\n' +
            '• **UID Game:** Dãy số từ `5–20` chữ số *(VD: `123456789`)*\n' +
            '• **ID TikTok:** Bắt đầu bằng `@` *(VD: `@sachi_service`)*\n' +
            '• **Dịch vụ không cần link:** Ghi rõ `Khong can link`';
        }

        return interaction.reply({
          embeds: [new EmbedBuilder().setTitle('🔍 KẾT QUẢ KIỂM TRA LINK / UID').setDescription(resultMsg).setColor(colorHex)],
          ephemeral: true
        });
      }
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
    parent: interaction.guild.channels.cache.get(CONFIG.WARRANTY_CATEGORY_ID)?.type === 4 ? CONFIG.WARRANTY_CATEGORY_ID : null,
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
    ? '\n📦 Đơn cũ tìm thấy: ' + oldOrder.serviceName + ' (' + oldOrder.total.toLocaleString('vi-VN') + 'đ)\n🔗 Link cũ: ' + oldOrder.link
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
  const safeEmoji = /^(\p{Extended_Pictographic}|<a?:\w+:\d+>)$/u.test(emoji) ? emoji : '🎀';
  if (process.env.GITHUB_TOKEN) {
    try {
      const apiNow = 'https://api.github.com/repos/zahanuwu/bot-buff-follow/contents/sachi_v22_store.json';
      const hNow = { Authorization: 'token ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github.v3+json', 'User-Agent': 'GainAndIBot' };
      const gRes = await fetch(apiNow, { headers: hNow });
      if (gRes.ok) {
        const j = await gRes.json();
        const rem = JSON.parse(Buffer.from(j.content, 'base64').toString('utf8'));
        if (Array.isArray(rem.customItems)) STORE.customItems = rem.customItems;
      }
    } catch (_) {}
  }
  STORE.customItems = STORE.customItems.filter(i => i.label.toLowerCase() !== label.toLowerCase());
  STORE.customItems.push({ id: 'custom_' + Date.now(), position, label, emoji: safeEmoji, description, content });
  isStoreReady = true;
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
  const parseMoneyVN = (str) => {
    const s = str.trim().toLowerCase().replace(/,/g, '.');
    const matchK = s.match(/^(\d+(\.\d+)?)\s*k\b/);
    if (matchK) return Math.round(parseFloat(matchK[1]) * 1000);
    return parseInt(s.replace(/\D/g, ''), 10) || 0;
  };

  let baseTotal = 0;
  let qtyLabel = '';
  if (unitQtyRaw.toLowerCase().includes('x') || unitQtyRaw.includes('*')) {
    const rawParts = unitQtyRaw.split(/[x*]/i);
    const unitPrice = parseMoneyVN(rawParts[0] || '0');
    const qtyVal = parseMoneyVN(rawParts[1] || '0');
    if (unitPrice > 0 && qtyVal > 0) {
      baseTotal = Math.ceil((unitPrice * qtyVal) / 1000);
      qtyLabel = ' (' + qtyVal.toLocaleString('vi-VN') + ' lượt)';
    }
  } else {
    baseTotal = parseMoneyVN(unitQtyRaw);
  }

  if (baseTotal < 1000) {
    return interaction.reply({ content: '❌ Số tiền không hợp lệ (tối thiểu `1.000đ`). Vui lòng nhập theo dạng `18000 x 2000` hoặc nhập thẳng tổng tiền (VD: `3000` hoặc `3k`)!', ephemeral: true });
  }
  if (rawLink.toUpperCase().startsWith('GIOHANG')) {
    const cleanLink = rawLink.replace(/^GIOHANG[:\s-]*/i, '').trim() || 'Không yêu cầu Link/UID';
    const cart = userCarts.get(interaction.user.id) || [];
    cart.push({ pkg: pkgName + qtyLabel, link: cleanLink, amount: baseTotal, giftNote });
    userCarts.set(interaction.user.id, cart);
    return interaction.reply({
      content: '🛍️ Đã thêm **' + pkgName + qtyLabel + '** (`' + baseTotal.toLocaleString('vi-VN') + 'đ`) vào Giỏ Hàng! Bấm nút **🛍️ Giỏ Hàng** ở bảng giá chính để thanh toán gộp tất cả nhé.',
      ephemeral: true
    });
  }

  const cleanTarget = rawLink.trim();
  const isSocial = isValidSocialLink(cleanTarget);
  const isUidOrId = /^\d{5,20}$/.test(cleanTarget) || /^@[a-zA-Z0-9._]{2,30}$/.test(cleanTarget);
  const isNoLink = ['khong can link', 'không cần link', 'no link', 'none'].includes(cleanTarget.toLowerCase());

  if (!isSocial && !isUidOrId && !isNoLink) {
    return interaction.reply({
      content:
        '⚠️ **Sai định dạng Link / UID!** Vui lòng nhập đúng 1 trong các dạng sau:\n' +
        '• **Link MXH:** Phải bắt đầu bằng `https://` *(Facebook, TikTok, Instagram, YouTube)*\n' +
        '• **UID Game / ID:** Dãy số từ `5–20` chữ số *(VD: `123456789`)* hoặc `@id_tiktok`\n' +
        '• **Dịch vụ không cần link:** Ghi rõ `Khong can link`',
      ephemeral: true
    });
  }

  let finalTotal = baseTotal;
  let discountNote = '';
  let usedXu = 0;
  let appliedVoucher = null;
  const uData = getUserData(interaction.user.id);
  if (vCode === 'DUNGXU') {
    if (baseTotal < 15000) {
      return interaction.reply({ content: '⚠️ Chỉ áp dụng dùng Xu cho đơn từ 15.000đ trở lên!', ephemeral: true });
    }
    const maxDiscount = Math.floor(baseTotal * 0.1);
    usedXu = Math.min(uData.xu, maxDiscount);
    if (usedXu > 0) {
      finalTotal -= usedXu;
      discountNote = ' (Đã dùng ' + usedXu.toLocaleString('vi-VN') + ' Xu giảm giá)';
    }
  } else if (vCode && STORE.vouchers[vCode]) {
    const v = STORE.vouchers[vCode];
    if (v.uses <= 0) return interaction.reply({ content: '❌ Mã giảm giá ' + vCode + ' đã hết lượt sử dụng!', ephemeral: true });
    if (v.ownerId && v.ownerId !== interaction.user.id) return interaction.reply({ content: '❌ Mã giảm giá này chỉ dành riêng cho chủ sở hữu!', ephemeral: true });
    if (v.type === 'fixed' && baseTotal < v.value * 2) {
      return interaction.reply({ content: '⚠️ Mã ' + vCode + ' chỉ áp dụng cho đơn từ ' + (v.value * 2).toLocaleString('vi-VN') + 'đ trở lên!', ephemeral: true });
    }
    const disc = v.type === 'percent' ? Math.min(15000, Math.floor(baseTotal * (v.value / 100))) : v.value;
    finalTotal = Math.max(1000, baseTotal - disc);
    appliedVoucher = vCode;
    discountNote = ' (Áp mã ' + vCode + ' giảm ' + disc.toLocaleString('vi-VN') + 'đ)';
  } else if (vCode) {
    return interaction.reply({ content: '❌ Mã giảm giá ' + vCode + ' không tồn tại! Hãy xóa trống ô này hoặc nhập mã đúng.', ephemeral: true });
  }
  return await createOrderTicketAndQR(interaction, pkgName + qtyLabel + discountNote, rawLink, finalTotal, giftNote, false, { usedXu, vCode: appliedVoucher });
}
  } catch (err) {
    console.error('Chi tiet loi V22:', err);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ content: '❌ Lỗi xử lý: ' + err.message, ephemeral: true }).catch(() => {});
    }
  }
});

async function createOrderTicketAndQR(interaction, serviceName, rawLink, total, giftNote, isCart, commitData = {}) {
  if (!interaction.deferred && !interaction.replied) await interaction.deferReply({ ephemeral: true }).catch(() => {});
  const maGD = Math.floor(10000 + Math.random() * 90000).toString();
  const cleanName = interaction.user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'khach';
  const ticketChannel = await interaction.guild.channels.create({
    name: 'don-' + cleanName + '-' + maGD,
    type: ChannelType.GuildText,
    parent: interaction.guild.channels.cache.get(CONFIG.CATEGORY_ID)?.type === 4 ? CONFIG.CATEGORY_ID : null,
    permissionOverwrites: [
      { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
      { id: CONFIG.ADMIN_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
      { id: CONFIG.SUPPORT_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] }
    ]
  });
  if (isCart) userCarts.delete(interaction.user.id);
  if (commitData.usedXu > 0) {
    const u = getUserData(interaction.user.id);
    u.xu = Math.max(0, u.xu - commitData.usedXu);
    saveStore();
  }
  if (commitData.vCode && STORE.vouchers[commitData.vCode]) {
    STORE.vouchers[commitData.vCode].uses = Math.max(0, STORE.vouchers[commitData.vCode].uses - 1);
    saveStore();
  }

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
      const ord = pendingOrders.get(maGD);
      if (ord) ord.cancelTimer = setTimeout(() => { if (pendingOrders.has(maGD)) { pendingOrders.delete(maGD); ticketChannel.delete().catch(() => {}); } }, 15 * 60 * 1000);
    }
  }, 10 * 60 * 1000);

  pendingOrders.set(maGD, {
    createdAt: Date.now(),
    channelId: ticketChannel.id,
    userId: interaction.user.id,
    userName: interaction.user.username,
    serviceName,
    link: rawLink,
    total,
    giftNote,
    reminderTimer
  });

  const qrBuffer = await QRCode.toBuffer(buildNapasQR(total, 'BUFF' + maGD), { width: 320, margin: 2 });
  const qrAttachment = new AttachmentBuilder(qrBuffer, { name: 'vietqr.png' });
  const qrEmbed = new EmbedBuilder()
    .setColor('#FFB6C1')
    .setTitle('🌸 HÓA ĐƠN THANH TOÁN TỰ ĐỘNG #BUFF' + maGD)
    .setDescription(
      `📦 **Dịch vụ:** \`${serviceName}\`\n` +
      `🔗 **Link/UID:** \`${rawLink}\`\n` +
      `💰 **Số tiền:** \`${total.toLocaleString('vi-VN')}đ\`\n` +
      `🏦 **Ngân hàng:** \`Timo (BVBank)\`\n` +
      `💳 **Số tài khoản:** \`${CONFIG.TIMO_STK}\`\n` +
      `👤 **Chủ tài khoản:** \`NGO GIA HAN\`\n` +
      `📝 **Nội dung CK:** \`BUFF${maGD}\`` + (giftNote ? nl + '🎁 **Ghi chú:** ' + giftNote : '')
    )
    .setImage('attachment://vietqr.png')
    .setFooter({ text: 'Quét mã QR bên trên (đã điền sẵn tiền & nội dung) • Tự động duyệt sau 5-15s' });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('extend_order_' + maGD).setLabel('⏰ Gia Hạn 15p').setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId('call_staff_' + maGD).setLabel('🔔 Gọi Nhân Viên').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('khach_huy_don').setLabel('❌ Hủy Đơn').setStyle(ButtonStyle.Danger)
  );
  await ticketChannel.send({ content: '🎀 <@' + interaction.user.id + '> ơi, phòng thanh toán của bạn đã sẵn sàng!', embeds: [qrEmbed], files: [qrAttachment], components: [row] });
  return await interaction.editReply({ content: '✅ Đã tạo phòng thanh toán thành công: <#' + ticketChannel.id + '>', ephemeral: true });
}

require('./bot-ai/index.js')(client);
registerBotKhach(client);
if (!CONFIG.TOKEN) console.error('[ERR] Thieu bien moi truong DISCORD_TOKEN!');
client.login(CONFIG.TOKEN).catch(e => console.error('[LOGIN ERR]', e.message));
