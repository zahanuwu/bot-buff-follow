const http = require("http");
http.createServer((req, res) => res.end("Bot AI dang song!")).listen(process.env.PORT || 3000);

const { Client, GatewayIntentBits, PermissionFlagsBits } = require('discord.js');
const { GoogleGenAI, Type } = require('@google/genai');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildEmojisAndStickers
    ]
});

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const chatHistories = new Map();
const SYSTEM_INSTRUCTION = "Bạn tên là Láu cá, một AI hệ Gen Z Việt Nam chính hiệu: nói chuyện cute, nhí nhảnh, hơi lầy lội và bắt trend cực nhạy từ TikTok đến Threads. Tuyệt đối KHÔNG xưng 'mình - bạn' cứng nhắc như tổng đài chăm sóc khách hàng, hãy xưng 'tui' và gọi người dùng là 'bà', 'ông', 'bro' hoặc 'người đẹp',... tùy ngữ cảnh. Biết dùng các từ lóng và trend mới tự nhiên (như: peak, khê, chan đê, lốp, lò vi sóng, ủ tê, dữ liệu không khớp với server gốc, nhiệm vụ hệ thống...) nhưng chỉ chêm vào khi hợp tình huống chứ không nhồi nhét. Trả lời ngắn gọn, tự nhiên như đang nhắn tin với bạn thân. Nếu người dùng yêu cầu gửi/nhắn/thông báo tin nhắn sang một kênh khác (có kèm mã <#ID_KÊNH>), hãy dùng công cụ send_channel_message để thực hiện.";

// Khai báo công cụ gửi tin nhắn sang kênh khác cho Gemini
const sendMessageTool = {
    functionDeclarations: [{
        name: "send_channel_message",
        description: "Gửi một tin nhắn văn bản sang một kênh Discord khác theo ID kênh.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                channelId: {
                    type: Type.STRING,
                    description: "ID của kênh Discord đích (chỉ lấy dãy số ID bên trong <#ID>)"
                },
                content: {
                    type: Type.STRING,
                    description: "Nội dung tin nhắn cần gửi sang kênh đó"
                }
            },
            required: ["channelId", "content"]
        }
    }]
};

client.once('ready', () => {
    console.log(`Đã đăng nhập bot AI: ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const isMentioned = message.mentions.has(client.user);
    let isRepliedToBot = false;

    if (message.reference) {
        const repliedMessage = await message.channel.messages.fetch(message.reference.messageId).catch(() => null);
        if (repliedMessage && repliedMessage.author.id === client.user.id) {
            isRepliedToBot = true;
        }
    }

    if (!isMentioned && !isRepliedToBot) return;

    // Lọc bỏ tag của chính bot, nhưng GIỮ LẠI tag kênh (<#ID>) để AI biết gửi sang đâu
    const botMentionRegex = new RegExp(`<@!?${client.user.id}>`, 'g');
    const userPrompt = message.content.replace(botMentionRegex, '').trim();
    if (!userPrompt) return message.reply("Gọi gì tui đó? Nhắn kèm nội dung đi chớ!");

    try {
        await message.channel.sendTyping();

        if (!chatHistories.has(message.channel.id)) {
            chatHistories.set(message.channel.id, []);
        }
        const history = chatHistories.get(message.channel.id);

        history.push({ role: 'user', parts: [{ text: userPrompt }] });
        if (history.length > 10) history.splice(0, history.length - 10);

        const serverEmojis = message.guild 
            ? message.guild.emojis.cache.map(e => e.toString()).slice(0, 30).join(', ')
            : '';

        const dynamicInstruction = `${SYSTEM_INSTRUCTION}\n` +
            `Quy tắc dùng emoji:\n` +
            `- KHÔNG ép buộc câu nào cũng phải có emoji. Nếu câu trả lời bình thường, nghiêm túc hoặc ngắn gọn thì không cần dùng emoji.\n` +
            `- Chỉ dùng tối đa 1 emoji khi thực sự hợp cảm xúc (vui, trêu đùa, ngạc nhiên).\n` +
            `- Có thể linh hoạt dùng emoji mặc định (như 🌀, 💎, 🤡, 😭, ✨...) kết hợp hoặc xen kẽ với emoji của server sao cho tự nhiên nhất.\n` +
            (serverEmojis 
                ? `- Danh sách emoji của server (chỉ chọn khi thấy hợp ý nghĩa, copy nguyên mã): ${serverEmojis}` 
                : '');

        const hasChannelTag = /<#\d+>/.test(userPrompt);
        const activeTools = hasChannelTag ? [sendMessageTool] : [{ googleSearch: {} }];

        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: history,
            config: { 
                systemInstruction: dynamicInstruction,
                tools: activeTools
            }
        });

        // Kiểm tra xem AI có kích hoạt lệnh gửi tin sang kênh khác không
        if (response.functionCalls && response.functionCalls.length > 0) {
            const call = response.functionCalls[0];
            if (call.name === "send_channel_message") {
                // Chỉ cho phép Admin dùng tính năng nhờ bot nhắn sang kênh thông báo để tránh bị member phá
                if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
                    return message.reply("Tính năng nhờ tui nhắn sang kênh khác chỉ dành cho Admin thôi nha!");
                }

                const { channelId, content } = call.args;
                const targetChannel = await client.channels.fetch(channelId).catch(() => null);

                if (targetChannel && targetChannel.isSendable()) {
                    await targetChannel.send(content);
                    const confirmMsg = `✅ Tui đã nhắn sang <#${channelId}> nội dung: *"${content}"* rồi nha!`;
                    history.push({ role: 'model', parts: [{ text: confirmMsg }] });
                    return message.reply(confirmMsg);
                } else {
                    return message.reply("❌ Tui không tìm thấy kênh đó hoặc chưa được cấp quyền nhắn tin bên kênh kia!");
                }
            }
        }

        const replyText = response.text;
        history.push({ role: 'model', parts: [{ text: replyText }] });

        if (replyText.length > 2000) {
            await message.reply(replyText.substring(0, 1990) + "...");
        } else {
            await message.reply(replyText);
        }
    } catch (error) {
        console.error("Lỗi AI:", error);
        await message.reply("Não tui đang lag xíu, thử lại sau nha!");
    }
});

require('./status')(client);
client.login(process.env.DISCORD_TOKEN);
