const { ActivityType, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

let statusList = []; // Trống hoàn toàn để bạn tự nhập
let intervalSeconds = 10; // Mặc định 10 giây
let currentIndex = 0;
let timer = null;

function startRotatingStatus(client) {
    if (timer) clearInterval(timer);

    if (statusList.length === 0) {
        client.user.setPresence({ activities: [], status: 'online' });
        return;
    }

    const updateStatus = () => {
        if (statusList.length === 0) return;
        const text = statusList[currentIndex];

        client.user.setPresence({
            activities: [{
                name: text,
                type: ActivityType.Custom,
                state: text
            }],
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
            .setDescription('Tự cài đặt tiểu sử chạy chữ cho bot')
            .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
            .addSubcommand(sub =>
                sub.setName('them')
                    .setDescription('Thêm 1 hoặc nhiều tiểu sử (ngăn cách bằng dấu |)')
                    .addStringOption(opt =>
                        opt.setName('noidung')
                            .setDescription('VD: 🔥 Đang online | 💬 Tag tui đi | 🎮 Đang chill')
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

            const newStatuses = rawText.split('|').map(s => s.trim()).filter(s => s.length > 0);
            statusList.push(...newStatuses);

            startRotatingStatus(client);

            await interaction.reply({
                content: `✅ Đã thêm **${newStatuses.length}** tiểu sử:\n• ${newStatuses.join('\n• ')}\n⏱️ Tốc độ đổi: **${intervalSeconds} giây/lần** (Tổng: ${statusList.length} câu)`,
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
