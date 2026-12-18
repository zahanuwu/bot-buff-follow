const http = require("http");
http.createServer((req, res) => res.end("Bot AI dang song!")).listen(process.env.PORT || 3000);

const { Client, GatewayIntentBits } = require('discord.js');
const { GoogleGenAI } = require('@google/genai');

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
const SYSTEM_INSTRUCTION = "Bạn là trợ lý AI thông minh, nói chuyện tự nhiên, thân thiện như Meta AI trên Messenger. Trả lời ngắn gọn, súc tích.";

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

    const userPrompt = message.content.replace(/<@!?\d+>/g, '').trim();
    if (!userPrompt) return message.reply("Gọi gì tui đó? Nhắn kèm nội dung đi chớ!");

    try {
        await message.channel.sendTyping();

        if (!chatHistories.has(message.channel.id)) {
            chatHistories.set(message.channel.id, []);
        }
        const history = chatHistories.get(message.channel.id);

        history.push({ role: 'user', parts: [{ text: userPrompt }] });
        if (history.length > 10) history.splice(0, history.length - 10);

        // Lấy danh sách tối đa 30 emoji của server hiện tại để AI tự chọn dùng
        const serverEmojis = message.guild 
            ? message.guild.emojis.cache.map(e => e.toString()).slice(0, 30).join(', ')
            : '';

        const dynamicInstruction = `${SYSTEM_INSTRUCTION}\n` +
            (serverEmojis 
                ? `Bạn có thể dùng các emoji tùy chỉnh sau của server trong câu trả lời cho tự nhiên (chỉ dùng khi hợp ngữ cảnh, copy nguyên mã kể cả dấu ngoặc nhọn): ${serverEmojis}` 
                : '');

        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: history,
            config: { systemInstruction: dynamicInstruction }
        });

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
