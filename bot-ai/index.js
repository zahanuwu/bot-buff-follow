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

        // 1. Lấy danh sách Emoji của server
        const serverEmojis = message.guild 
            ? message.guild.emojis.cache.map(e => e.toString()).slice(0, 30).join(', ')
            : '';

        // 2. Lấy danh sách Sticker của server (kèm tên & tag để AI hiểu ý nghĩa từng sticker)
        let serverStickersText = '';
        if (message.guild) {
            if (message.guild.stickers.cache.size === 0) {
                await message.guild.stickers.fetch().catch(() => null);
            }
            serverStickersText = message.guild.stickers.cache
                .map(s => `- ID: "${s.id}" | Tên: "${s.name}" | Ý nghĩa/Tag: "${s.tags || s.description || s.name}"`)
                .slice(0, 30)
                .join('\n');
        }

        const dynamicInstruction = `${SYSTEM_INSTRUCTION}\n` +
            `Quy tắc dùng emoji:\n` +
            `- KHÔNG ép buộc câu nào cũng phải có emoji. Câu bình thường thì không cần dùng.\n` +
            `- Chỉ dùng tối đa 1 emoji khi thực sự hợp cảm xúc.\n` +
            `- Có thể linh hoạt dùng emoji mặc định (như 🌀, 💎, 🤡, 😭, ✨...) xen kẽ với emoji của server.\n` +
            (serverEmojis ? `- Danh sách emoji của server (chỉ chọn khi hợp ý nghĩa, copy nguyên mã): ${serverEmojis}\n` : '') +
            (serverStickersText 
                ? `\nQuy tắc dùng Sticker của server:\n` +
                  `- Bạn có thể gửi kèm 1 sticker nếu thấy tình huống cực kỳ hợp ngữ cảnh/hài hước bằng cách chèn đúng cú pháp [STICKER:ID_STICKER] ở cuối câu.\n` +
                  `- Nếu tình huống chỉ cần thả 1 cái sticker để biểu cảm mà KHÔNG cần nói thêm chữ gì (ví dụ cạn lời, nghèo, bất lực, khen ngợi...), bạn có thể trả lời DUY NHẤT mỗi thẻ [STICKER:ID_STICKER].\n` +
                  `- Không lạm dụng, chỉ dùng khi thực sự duyên và hợp.\n` +
                  `Danh sách Sticker hiện có của server:\n${serverStickersText}`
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

        let replyText = response.text || '';
        history.push({ role: 'model', parts: [{ text: replyText }] });

        // 3. Kiểm tra và tách thẻ [STICKER:ID] ra khỏi câu trả lời
        const stickerMatch = replyText.match(/\[STICKER:(\d+)\]/);
        let stickerIds = [];
        if (stickerMatch) {
            const foundId = stickerMatch[1];
            if (message.guild && message.guild.stickers.cache.has(foundId)) {
                stickerIds = [foundId];
            }
            replyText = replyText.replace(/\[STICKER:\d+\]/g, '').trim();
        }

        // 4. Gửi tin nhắn (Chỉ sticker, chỉ chữ, hoặc cả chữ lẫn sticker)
        if (stickerIds.length > 0 && !replyText) {
            await message.reply({ stickers: stickerIds });
        } else if (stickerIds.length > 0 && replyText) {
            await message.reply({
                content: replyText.length > 2000 ? replyText.substring(0, 1990) + "..." : replyText,
                stickers: stickerIds
            });
        } else if (replyText) {
            await message.reply(replyText.length > 2000 ? replyText.substring(0, 1990) + "..." : replyText);
        }
    } catch (error) {
        console.error("Lỗi AI:", error);
        await message.reply("Não tui đang lag xíu, thử lại sau nha!");
    }
});

require('./status')(client);
client.login(process.env.DISCORD_TOKEN);
