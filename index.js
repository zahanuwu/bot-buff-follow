const { 
  Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, 
  StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, 
  ModalBuilder, TextInputBuilder, TextInputStyle, ChannelType, PermissionsBitField,
  AttachmentBuilder
} = require('discord.js');
const discordTranscripts = require('discord-html-transcripts');
const express = require('express');
const fs = require('fs');
const path = require('path');

const CONFIG = {
  TOKEN: 'MTU3NzcxNDM2MTY1OTgyMjIyMA.G_ebRJ.e-fJvnkpfMQ-pcw71XoujvVefhiGzF2Rz2terk',
  TIMO_STK: '0332490250',

  CATEGORY_ID: '1565577575454081034',
  LOG_BANK_ID: '1577715423808589945',
  TRANSCRIPT_CHANNEL_ID: '1565577581775032341',
  ADMIN_ROLE_ID: '1562861570793541772',
  SUPPORT_ROLE_ID: '1565263618961055775'
};

const app = express();
const TRANSCRIPT_DIR = path.join(__dirname, 'transcripts');
if (!fs.existsSync(TRANSCRIPT_DIR)) fs.mkdirSync(TRANSCRIPT_DIR);

app.use('/view', express.static(TRANSCRIPT_DIR));
app.get('/', (req, res) => res.send('Bot Shop Buff Follow V8 dang hoat dong!'));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log('Web Server V8 da mo tai cong ' + PORT));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const pendingOrders = new Map();

client.once('ready', () => {
  console.log('Bot ' + client.user.tag + ' PHIEN BAN V8 da online!');
});

client.on('messageCreate', async (message) => {
  try {
    if (message.author.bot && message.channel.id !== CONFIG.LOG_BANK_ID) return;

    if (message.content === '!banggia' && (
      message.member.roles.cache.has(CONFIG.ADMIN_ROLE_ID) || 
      message.member.roles.cache.has(CONFIG.SUPPORT_ROLE_ID) ||
      message.member.permissions.has(PermissionsBitField.Flags.Administrator)
    )) {
      const embed = new EmbedBuilder()
        .setTitle('🛒 HỆ THỐNG BẢNG GIÁ DỊCH VỤ BUFF FOLLOW')
        .setDescription('Vui lòng chọn nền tảng bạn cần xem bảng giá ở thanh menu bên dưới!')
        .setColor(0x2ecc71);

      const menu = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('chon_nen_tang')
          .setPlaceholder('👇 Bấm vào đây để chọn nền tảng...')
          .addOptions([
            { label: 'Bảng Giá TikTok', description: 'Follow Việt / Follow Tây giá rẻ', value: 'gia_tiktok' },
            { label: 'Bảng Giá Facebook', description: 'Follow Cá Nhân / Like Fanpage', value: 'gia_facebook' }
          ])
      );

      await message.channel.send({ embeds: [embed], components: [menu] });
    }

    if (message.channel.id === CONFIG.LOG_BANK_ID && message.content.includes('BUFF')) {
      const match = message.content.match(/BUFF(\d{5})/);
      if (match) {
        const maGD = match[1];
        const order = pendingOrders.get(maGD);

        if (order) {
          const ticketChannel = await client.channels.fetch(order.channelId).catch(() => null);
          if (ticketChannel) {
            const successEmbed = new EmbedBuilder()
              .setTitle('✅ ĐÃ NHẬN ĐƯỢC THANH TOÁN!')
              .setDescription(
                'Hệ thống đã nhận thành công **' + order.total.toLocaleString() + ' VNĐ** cho mã BUFF' + maGD + '.\n\n' +
                '📦 **Gói:** ' + order.serviceName + '\n' +
                '🔗 **Link:** ' + order.link + '\n' +
                '📊 **Số lượng:** ' + order.quantity + '\n\n' +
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
            pendingOrders.delete(maGD);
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
    if (interaction.isStringSelectMenu() && interaction.customId === 'chon_nen_tang') {
      if (interaction.values[0] === 'gia_tiktok') {
        const embed = new EmbedBuilder()
          .setTitle('🎵 BẢNG GIÁ TIKTOK')
          .setDescription('• **Follow TikTok Việt:** 50đ / 1 Follow (Min: 100)\n• **Follow TikTok Tây:** 25đ / 1 Follow (Min: 100)')
          .setColor(0x000000);

        const btns = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('mua_tt_viet').setLabel('Mua Follow Việt (50đ)').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId('mua_tt_tay').setLabel('Mua Follow Tây (25đ)').setStyle(ButtonStyle.Primary)
        );

        await interaction.reply({ embeds: [embed], components: [btns], ephemeral: true });
      } 
      else if (interaction.values[0] === 'gia_facebook') {
        const embed = new EmbedBuilder()
          .setTitle('📘 BẢNG GIÁ FACEBOOK')
          .setDescription('• **Follow Trang Cá Nhân:** 40đ / 1 Follow (Min: 100)')
          .setColor(0x1877f2);

        const btns = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('mua_fb_viet').setLabel('Mua Follow FB (40đ)').setStyle(ButtonStyle.Success)
        );

        await interaction.reply({ embeds: [embed], components: [btns], ephemeral: true });
      }
    }

    if (interaction.isButton()) {
      const packages = {
        'mua_tt_viet': { name: 'Follow TikTok Việt', price: 50, platform: 'tiktok' },
        'mua_tt_tay': { name: 'Follow TikTok Tây', price: 25, platform: 'tiktok' },
        'mua_fb_viet': { name: 'Follow Facebook', price: 40, platform: 'facebook' }
      };

      if (packages[interaction.customId]) {
        const pkg = packages[interaction.customId];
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

        await interaction.reply({ content: '✅ Đã tạo phòng giao dịch của bạn tại: ' + channel.toString(), ephemeral: true });

        const formBtn = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('open_form_' + interaction.customId)
            .setLabel('📝 Nhập Link & Số Lượng')
            .setStyle(ButtonStyle.Primary),
          new ButtonBuilder()
            .setCustomId('dong_kenh')
            .setLabel('🔒 Đóng Đơn')
            .setStyle(ButtonStyle.Secondary)
        );

        await channel.send({
          content: 'Chào ' + interaction.user.toString() + ', bạn đang đặt gói **' + pkg.name + '** (' + pkg.price + 'đ/fl).\nBấm nút bên dưới để điền thông tin đơn hàng!',
          components: [formBtn]
        });
      }

      if (interaction.customId.startsWith('open_form_')) {
        const pkgKey = interaction.customId.replace('open_form_', '');
        const modal = new ModalBuilder().setCustomId('submit_' + pkgKey).setTitle('THÔNG TIN ĐƠN HÀNG');

        const linkInput = new TextInputBuilder()
          .setCustomId('link_input')
          .setLabel('Dán Link Profile cần buff')
          .setPlaceholder('https://tiktok.com')
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        const qtyInput = new TextInputBuilder()
          .setCustomId('qty_input')
          .setLabel('Nhập số lượng (Tối thiểu 100)')
          .setPlaceholder('1000')
          .setStyle(TextInputStyle.Short)
          .setRequired(true);

        modal.addComponents(new ActionRowBuilder().addComponents(linkInput), new ActionRowBuilder().addComponents(qtyInput));
        await interaction.showModal(modal);
      }

      if (interaction.customId === 'dong_kenh') {
        if (!interaction.member.roles.cache.has(CONFIG.ADMIN_ROLE_ID) && !interaction.member.roles.cache.has(CONFIG.SUPPORT_ROLE_ID)) {
          return interaction.reply({ content: '❌ Chỉ Chủ Shop hoặc Support mới có quyền đóng kênh này!', ephemeral: true });
        }

        await interaction.reply('🌐 Đang lưu trữ giao dịch lên Web Transcript và đóng kênh sau 5 giây...');

        const htmlContent = await discordTranscripts.createTranscript(interaction.channel, {
          limit: -1,
          returnType: 'string',
          saveImages: true,
          poweredBy: false
        });

        const safeChannelName = interaction.channel.name.replace(/[^a-zA-Z0-9-_]/g, '');
        const fileName = (safeChannelName || 'don') + '-' + Date.now() + '.html';
        fs.writeFileSync(path.join(TRANSCRIPT_DIR, fileName), htmlContent);

        const baseUrl = (process.env.RENDER_EXTERNAL_URL || 'https://onrender.com').replace(/\/+$/, '');
        const viewUrl = baseUrl + '/view/' + fileName;

        const logEmbed = new EmbedBuilder()
          .setTitle('📑 LƯU TRỮ GIAO DỊCH HOÀN TẤT')
          .addFields(
            { name: '📂 Kênh đơn hàng', value: interaction.channel.name, inline: true },
            { name: '👮 Người đóng đơn', value: interaction.user.toString(), inline: true },
            { name: '⏰ Thời gian đóng', value: '<t:' + Math.floor(Date.now() / 1000) + ':F>', inline: false }
          )
          .setColor(0x5865F2);

const linkButton = new ActionRowBuilder().addComponents(
new ButtonBuilder()
.setLabel('🌐 Xem Transcript Trực Tiếp')
.setStyle(ButtonStyle.Link)
.setURL(viewUrl)
);
const logChannel = await client.channels.fetch(CONFIG.TRANSCRIPT_CHANNEL_ID).catch(() => null);
if (logChannel) {
await logChannel.send({ embeds: [logEmbed], components: [linkButton] });
}
setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
}
}
if (interaction.isModalSubmit() && interaction.customId.startsWith('submit_')) {
const pkgKey = interaction.customId.replace('submit_', '');
const packages = {
'mua_tt_viet': { name: 'Follow TikTok Việt', price: 50, platform: 'tiktok' },
'mua_tt_tay': { name: 'Follow TikTok Tây', price: 25, platform: 'tiktok' },
'mua_fb_viet': { name: 'Follow Facebook', price: 40, platform: 'facebook' }
};
const pkg = packages[pkgKey];
let rawLink = interaction.fields.getTextInputValue('link_input').trim();
const quantity = parseInt(interaction.fields.getTextInputValue('qty_input').trim());
if (!rawLink.startsWith('http://') && !rawLink.startsWith('https://')) {
rawLink = 'https://' + rawLink;
}
let cleanLink = rawLink.split('?')[0];
if (pkg.platform === 'tiktok') {
if (cleanLink.includes('/video/') || cleanLink.includes('/photo/') || !cleanLink.includes('tiktok.com')) {
return interaction.reply({ content: '❌ Sai loại link! Bạn đang mua Follow nhưng lại dán nhầm link video hoặc sai trang TikTok.', ephemeral: true });
}
}
if (pkg.platform === 'facebook' && (cleanLink.includes('/posts/') || cleanLink.includes('/videos/') || cleanLink.includes('/reel/'))) {
return interaction.reply({ content: '❌ Sai loại link! Bạn đang mua Follow nhưng lại dán nhầm link bài viết/video.', ephemeral: true });
}
if (isNaN(quantity) || quantity < 100) {
return interaction.reply({ content: '❌ Số lượng không hợp lệ! Vui lòng nhập số từ 100 trở lên.', ephemeral: true });
}
await interaction.deferReply();
const total = quantity * pkg.price;
const maGD = Math.floor(10000 + Math.random() * 90000).toString();
pendingOrders.set(maGD, {
channelId: interaction.channel.id,
serviceName: pkg.name,
link: cleanLink,
quantity: quantity,
total: total
});
const qrUrl = ['https:/', 'img.vietqr.io', 'image', '970454-' + CONFIG.TIMO_STK + '-compact2.png?amount=' + total + '&addInfo=BUFF' + maGD].join('/');
const response = await fetch(qrUrl);
const arrayBuffer = await response.arrayBuffer();
const buffer = Buffer.from(arrayBuffer);
const attachment = new AttachmentBuilder(buffer, { name: 'qr-timo.png' });
const qrEmbed = new EmbedBuilder()
.setTitle('💳 QUÉT MÃ QR THANH TOÁN TỰ ĐỘNG (TIMO)')
.setDescription(
'• Dịch vụ: ' + pkg.name + '\n' +
'• Link chuẩn: ' + cleanLink + '\n' +
'• Số lượng: ' + quantity + '\n' +
'• Tổng tiền: ' + total.toLocaleString() + ' VNĐ\n' +
'• Nội dung CK: BUFF' + maGD + '\n\n' +
'⚠️ Giữ nguyên nội dung chuyển khoản để hệ thống tự động xác nhận sau 5 giây!'
)
.setImage('attachment://qr-timo.png')
.setColor(0xf1c40f);
await interaction.editReply({ embeds: [qrEmbed], files: [attachment] });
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
