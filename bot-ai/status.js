const { ActivityType, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

let statusList = []; // Trống hoàn toàn để bạn tự nhập
let intervalSeconds = 10; // Mặc định 10 giây
let currentIndex = 0;
let timer = null;

// Hàm tự động tách Emoji Nitro/Server (<a:ten:id> hoặc <:ten:id>) ra khỏi câu chữ
function parseStatusItem(rawText) {
    // Tìm mã emoji động hoặc tĩnh của Discord trong câu
    const customEmojiRegex = /<(a)?:([a-zA-Z0-9_]+):(\d+)>/;
    const match = rawText.match(customEmojiRegex);

    if (match) {
        const isAnimated = Boolean(match[1]);
        const name = match[2];
        const id = match[3];
        // Xóa đoạn mã <:ten:id> khỏi phần chữ để không bị hiện mã thô
        const cleanText = rawText.replace(customEmojiRegex, '').trim();

        return {
            name: cleanText || name,
            type: ActivityType.Custom,
            state: cleanText || undefined,
            emoji: { id, name, animated: isAnimated } // Gắn chuẩn emoji động/tĩnh vào tiểu sử
        };
    }

    // Nếu dùng emoji mặc định của điện thoại (🔥, 🤖...)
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

        client.user.setPresence({
            activities: [activityObj],
            status: 'online'
        });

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
                            .setDescription('Nhập chữ + chọn thẳng emoji server/Nitro')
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

        await client.application.commands.create(command).catch(console.error);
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
            const parsedItems = rawItems.map(item => parseStatusItem(item));
            statusList.push(...parsedItems);

            startRotatingStatus(client);

            await interaction.reply({
                content: `✅ Đã thêm **${parsedItems.length}** tiểu sử (tự động nhận diện Emoji Nitro/Server)!\n⏱️ Tốc độ đổi: **${intervalSeconds} giây/lần** (Tổng: ${statusList.length} câu)`,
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
