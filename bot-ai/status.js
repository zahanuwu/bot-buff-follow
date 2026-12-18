const { ActivityType, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

let statusList = []; // Trống hoàn toàn để bạn tự nhập
let intervalSeconds = 10; // Mặc định 10 giây
let currentIndex = 0;
let timer = null;

// Hàm phân tích chữ và tìm Emoji Server / Nitro
function parseStatusItem(rawText, client) {
    // Trường hợp 1: Chuỗi có dạng đầy đủ <a:ten:id> hoặc <:ten:id>
    const fullRegex = /<(a)?:([a-zA-Z0-9_]+):(\d+)>/;
    const fullMatch = rawText.match(fullRegex);

    if (fullMatch) {
        const animated = Boolean(fullMatch[1]);
        const name = fullMatch[2];
        const id = fullMatch[3];
        const cleanText = rawText.replace(fullRegex, '').trim();

        return {
            name: cleanText || name,
            type: ActivityType.Custom, // Giá trị 4
            state: cleanText || undefined,
            emoji: { id, name, animated }
        };
    }

    // Trường hợp 2: Khi nhập vào ô Slash chỉ còn lại dạng :ten_emoji: -> tự tra cứu ID trong các server bot đang ở
    const shortRegex = /:([a-zA-Z0-9_]+):/;
    const shortMatch = rawText.match(shortRegex);

    if (shortMatch) {
        const emojiName = shortMatch[1];
        const foundEmoji = client.emojis.cache.find(e => e.name === emojiName);

        if (foundEmoji) {
            const cleanText = rawText.replace(shortRegex, '').trim();
            return {
                name: cleanText || foundEmoji.name,
                type: ActivityType.Custom,
                state: cleanText || undefined,
                emoji: {
                    id: foundEmoji.id,
                    name: foundEmoji.name,
                    animated: foundEmoji.animated
                }
            };
        }
    }

    // Trường hợp 3: Chữ thường hoặc emoji mặc định của điện thoại (🔥, 🤖...)
    return {
        name: rawText,
        type: ActivityType.Custom,
        state: rawText
    };
}

function startRotatingStatus(client) {
    if (timer) clearInterval(timer);

    if (statusList.length === 0) {
        client.user.setPresence({ activities: [], status: 'online' });
        return;
    }

    const updateStatus = () => {
        if (statusList.length === 0) return;
        const activityObj = statusList[currentIndex];

        // Gửi thẳng gói tin Gateway Opcode 3 để Discord giữ nguyên object emoji tùy chỉnh
        const shard = client.ws.shards.first();
        if (shard) {
            shard.send({
                op: 3,
                d: {
                    since: null,
                    activities: [activityObj],
                    status: 'online',
                    afk: false
                }
            });
        }

        currentIndex = (currentIndex + 1) % statusList.length;
    };

    updateStatus();
    if (statusList.length > 1) {
        timer = setInterval(updateStatus, intervalSeconds * 1000);
    }
}

module.exports = (client) => {
    client.once('ready', async () => {
        startRotatingStatus(client);

        const command = new SlashCommandBuilder()
            .setName('status')
            .setDescription('Tự cài đặt tiểu sử chạy chữ cho bot (Hỗ trợ Emoji Nitro)')
            .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
            .addSubcommand(sub =>
                sub.setName('them')
                    .setDescription('Thêm 1 hoặc nhiều tiểu sử (ngăn cách bằng dấu |)')
                    .addStringOption(opt =>
                        opt.setName('noidung')
                            .setDescription('VD: :ten_emoji: Đang online | 🔥 Đang chill')
                            .setRequired(true)
                    )
                    .addIntegerOption(opt =>
                        opt.setName('giay')
                            .setDescription('Số giây chuyển qua lại (tối thiểu 5 giây)')
                            .setRequired(false)
                            .setMinValue(5)
                    )
            )
            .addSubcommand(sub =>
                sub.setName('xoa')
                    .setDescription('Xóa sạch toàn bộ tiểu sử hiện tại')
            );

                setTimeout(async () => {
            for (const g of client.guilds.cache.values()) {
                await g.commands.create(command.toJSON()).catch(console.error);
            }
        }, 3000);
    });

    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isChatInputCommand() || interaction.commandName !== 'status') return;

        const sub = interaction.options.getSubcommand();

        if (sub === 'them') {
            const rawText = interaction.options.getString('noidung');
            const customSeconds = interaction.options.getInteger('giay');

            if (customSeconds) {
                intervalSeconds = customSeconds;
            }

            const rawItems = rawText.split('|').map(s => s.trim()).filter(s => s.length > 0);
            const parsedItems = rawItems.map(item => parseStatusItem(item, client));
            statusList.push(...parsedItems);

            startRotatingStatus(client);

            const hasCustomEmoji = parsedItems.some(i => i.emoji);
            await interaction.reply({
                content: `✅ Đã thêm **${parsedItems.length}** tiểu sử! ${hasCustomEmoji ? '(Đã nhận diện Emoji Server/Nitro ✨)' : ''}\n⏱️ Tốc độ đổi: **${intervalSeconds} giây/lần** (Tổng: ${statusList.length} câu)`,
                ephemeral: true
            });
        } 
        else if (sub === 'xoa') {
            statusList = [];
            currentIndex = 0;
            startRotatingStatus(client);
            await interaction.reply({ content: `🗑️ Đã xóa sạch toàn bộ tiểu sử của bot!`, ephemeral: true });
        }
    });
};
