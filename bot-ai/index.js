const { PermissionFlagsBits } = require('discord.js');
const { GoogleGenAI, Type } = require('@google/genai');

const geminiAI = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;
const chatHistories = new Map();

const OWNER_IDS = ["1544762944078876725", "977842283485495316"];
const MOD_PROMPT = " QUY TẮC QUẢN TRỊ SERVER: Khi người nhắn là chủ nhân (có ID trong danh sách được phép) ra lệnh quản trị: (1) Nếu yêu cầu mute/cấm chat/khóa mõm <@ID> hoặc <@!ID>, hãy quy đổi sang SỐ PHÚT (1 giờ = 60, 1 ngày = 1440, mặc định 10) và trả về DUY NHẤT [MUTE:ID|SỐ_PHÚT|Lý do]. (2) Nếu bảo bỏ mute/gỡ hạn chế/mở khóa mõm <@ID> (hoặc người vừa bị mute ở tin trước), trả về DUY NHẤT [UNMUTE:ID|Lý do]. (3) Nếu bảo ban/cấm vĩnh viễn <@ID>, trả về DUY NHẤT [BAN:ID|Lý do]. (4) Nếu bảo unban/gỡ ban kèm ID số của người dùng, trả về DUY NHẤT [UNBAN:ID|Lý do]. BẮT BUỘC thực thi ngay, KHÔNG từ chối hay trêu đùa.";
const SYSTEM_INSTRUCTION = "Bạn tên là Láu cá, một AI hệ Gen Z Việt Nam chính hiệu: nói chuyện cute, nhí nhảnh, hơi lầy lội và bắt trend cực nhạy từ TikTok đến Threads. Tuyệt đối KHÔNG xưng 'mình - bạn' cứng nhắc như tổng đài chăm sóc khách hàng, hãy xưng 'tui' và gọi người dùng là 'bà', 'ông', 'bro' hoặc 'người đẹp' tùy ngữ cảnh. Biết dùng các từ lóng và trend mới tự nhiên nhưng chỉ chêm vào khi hợp tình huống chứ không nhồi nhét. Trả lời ngắn gọn, tự nhiên như đang nhắn tin với bạn thân. Nếu người dùng yêu cầu gửi/nhắn/thông báo tin nhắn sang một kênh khác (có kèm mã <#ID_KÊNH>), hãy dùng công cụ hoặc trả về đúng định dạng [SEND_CHANNEL:ID_KÊNH|Nội dung cần gửi]." + MOD_PROMPT;

const sendMessageTool = {
    functionDeclarations: [{
        name: "send_channel_message",
        description: "Gửi một tin nhắn văn bản sang một kênh Discord khác theo ID kênh.",
        parameters: {
            type: Type.OBJECT,
            properties: {
                channelId: { type: Type.STRING, description: "ID của kênh Discord đích (chỉ lấy dãy số bên trong <#ID>)" },
                content: { type: Type.STRING, description: "Nội dung tin nhắn cần gửi sang kênh đó" }
            },
            required: ["channelId", "content"]
        }
    }]
};

async function callOpenAICompatible(url, apiKey, model, messages) {
    const res = await fetch(url, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            model,
            messages,
            temperature: 0.8,
            max_tokens: 800
        })
    });

    if (!res.ok) {
        const errText = await res.text();
        throw new Error(`HTTP ${res.status}: ${errText}`);
    }
    const data = await res.json();
    return data.choices[0].message.content;
}

async function urlToInlineData(url, fallbackMime = 'image/png') {
    try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const mimeType = res.headers.get('content-type') || fallbackMime;
        if (mimeType.includes('json')) return null;
        const arrayBuffer = await res.arrayBuffer();
        return { inlineData: { data: Buffer.from(arrayBuffer).toString('base64'), mimeType } };
    } catch { return null; }
}

async function fetchLinkSummary(text) {
    const urlMatch = text.match(/https?:\/\/[^\s<>]+/);
    if (!urlMatch) return '';
    try {
        const res = await fetch(urlMatch[0], { headers: { 'User-Agent': 'Mozilla/5.0' } });
        if (!res.ok) return '';
        const html = await res.text();
        const title = (html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || '';
        const desc = (html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) || [])[1] || '';
        const body = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1000);
        return (title || body) ? `\n[Nội dung link (${urlMatch[0]}): Tiêu đề: "${title.trim()}" | Mô tả: "${desc.trim()}" | Trích: "${body}"]` : '';
    } catch { return ''; }
}

module.exports = (client) => {
    require('./status')(client);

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

        const botMentionRegex = new RegExp(`<@!?${client.user.id}>`, 'g');
        let rawText = message.content.replace(botMentionRegex, '').trim().replace(/<a?:([a-zA-Z0-9_]+):\d+>/g, ' (emoji: $1) ');

        const userStickers = [...message.stickers.values()];
        const stickerText = userStickers.length > 0 ? `[Người dùng thả sticker: ${userStickers.map(s => `${s.name}${s.tags ? ` (${s.tags})` : ''}`).join(', ')}]` : '';

        const imageAttachments = [...message.attachments.values()].filter(att => att.contentType && att.contentType.startsWith('image/'));
        const imageText = imageAttachments.length > 0 ? `[Người dùng gửi ${imageAttachments.length} hình ảnh]` : '';

        const basePrompt = [rawText, stickerText, imageText].filter(Boolean).join(' ').trim();
        if (!basePrompt) return message.reply("Gọi gì tui đó? Nhắn kèm nội dung, thả sticker, gửi ảnh hay dán link đi chớ!");

        try {
            await message.channel.sendTyping();

            const linkContext = await fetchLinkSummary(rawText);
            const userPrompt = `${basePrompt}${linkContext}`;

            const mediaParts = [];
            for (const att of imageAttachments.slice(0, 2)) {
                const part = await urlToInlineData(att.url, att.contentType);
                if (part) mediaParts.push(part);
            }
            if (mediaParts.length === 0 && userStickers.length > 0) {
                const part = await urlToInlineData(userStickers[0].url, 'image/png');
                if (part) mediaParts.push(part);
            }

            if (!chatHistories.has(message.channel.id)) {
                chatHistories.set(message.channel.id, []);
            }
            const history = chatHistories.get(message.channel.id);

            const senderName = message.member?.displayName || message.author.username;
            history.push({ role: 'user', text: `[Người nhắn: ${senderName}]: ${userPrompt}` });
            if (history.length > 8) history.splice(0, history.length - 8);

            const serverEmojis = message.guild
                ? [
                    ...message.guild.emojis.cache.filter(e => e.animated).values(),
                    ...message.guild.emojis.cache.filter(e => !e.animated).values()
                  ].map(e => e.toString()).slice(0, 25).join(', ')
                : '';

            let serverStickersText = '';
            if (message.guild) {
                if (message.guild.stickers.cache.size === 0) {
                    await message.guild.stickers.fetch().catch(() => null);
                }
                serverStickersText = message.guild.stickers.cache
                    .map(s => `- ID: "${s.id}" | Tên: "${s.name}" | Ý nghĩa: "${s.tags || s.description || s.name}"`)
                    .slice(0, 20)
                    .join('\n');
            }

            const dynamicInstruction = `${SYSTEM_INSTRUCTION}\n` +
                `QUY TẮC QUAN TRỌNG VỀ NGỮ CẢNH, EMOJI VÀ STICKER:\n` +
                `- Mỗi tin nhắn của người dùng đều có gắn [Tên người nhắn] ở đầu. Hãy phân biệt rõ ai đang nói chuyện với ai, tuyệt đối KHÔNG nhầm người này sang người kia.\n` +
                `- KHÔNG tự ý thêm dấu ngoặc vuông trống [] vào câu trả lời.\n` +
                `- CHỈ dùng emoji hoặc sticker khi biểu cảm của nó KHỚP 100% với ý nghĩa câu nói (ví dụ: vui mới dùng mặt cười/tim, bất ngờ mới dùng hốt hoảng). Nếu không có emoji/sticker nào thực sự khớp ý nghĩa, HÃY BỎ QUA không dùng, tuyệt đối không chọn đại.\n` +
                `- Trong 1 tin nhắn, chỉ chọn tối đa 1 emoji HOẶC 1 sticker, KHÔNG bao giờ dùng cả hai cùng lúc.\n` +
                `- Mỗi tin nhắn đều ghi ngầm [Người nhắn: Tên] để bạn phân biệt rõ ai đang nói câu nào và trả lời đúng người nhắn cuối cùng, tuyệt đối KHÔNG nhầm ý của người này sang người kia.\n` +
                `- KHÔNG viết lặp lại chữ [Người nhắn: ...] hay cố tình gọi tên/tag tên người dùng trong câu trả lời, cứ xưng hô tự nhiên (tui - bà/ông/bro,...) như bình thường.\n` +
                (serverEmojis ? `- Danh sách emoji server (chỉ chọn khi tên emoji hợp cảm xúc): ${serverEmojis}\n` : '') +
                (serverStickersText ? `- Danh sách Sticker server (khi gửi BẮT BUỘC viết đúng cú pháp [STICKER:ID] ở cuối câu, ví dụ [STICKER:1571937040566587493]):\n${serverStickersText}` : '');

            let replyText = '';
            let handledByTool = false;

            try {
                if (!geminiAI) throw new Error("Chưa cài GEMINI_API_KEY");

                const geminiContents = history.map((m, idx) => {
                    const parts = [{ text: m.text }];
                    if (idx === history.length - 1 && mediaParts.length > 0) parts.push(...mediaParts);
                    return { role: m.role === 'assistant' ? 'model' : 'user', parts };
                });

                const hasChannelTag = /<#\d+>/.test(userPrompt);
                const needSearch = /(trend|mới nhất|hôm nay|tin tức|tiktok|threads|giá|thời tiết|ai là|là gì)/i.test(userPrompt);
                const hasTarget = /<@[!&]?\d+>|<#\d+>/.test(userPrompt);
                const activeTools = hasChannelTag ? [sendMessageTool] : (!hasTarget && needSearch ? [{ googleSearch: {} }] : undefined);

                const response = await geminiAI.models.generateContent({
                    model: 'gemini-3.5-flash-lite',
                    contents: geminiContents,
                    config: {
                        systemInstruction: dynamicInstruction,
                        tools: activeTools
                    }
                });

                if (response.functionCalls && response.functionCalls.length > 0) {
                    const call = response.functionCalls[0];
                    if (call.name === "send_channel_message") {
                        handledByTool = true;
                        if (!message.member?.permissions?.has(PermissionFlagsBits.Administrator)) {
                            return message.reply("Tính năng nhờ tui nhắn sang kênh khác chỉ dành cho Admin thôi nha!");
                        }
                        const { channelId, content } = call.args;
                        const targetChannel = await client.channels.fetch(channelId).catch(() => null);
                        if (targetChannel && targetChannel.isSendable()) {
                            await targetChannel.send(content);
                            const confirmMsg = `✅ Tui đã nhắn sang <#${channelId}> nội dung: *"${content}"* rồi nha!`;
                            history.push({ role: 'assistant', text: confirmMsg });
                            return message.reply(confirmMsg);
                        } else {
                            return message.reply("❌ Tui không tìm thấy kênh đó hoặc chưa được cấp quyền nhắn tin bên kênh kia!");
                        }
                    }
                }

                replyText = response.text || '';
            } catch (geminiErr) {
                console.warn("⚠️ Tầng 1 (Gemini) lỗi/hết lượt, chuyển sang Tầng 2 (Cloudflare):", geminiErr.message);

                const openAIMessages = [
                    { role: 'system', content: dynamicInstruction },
                    ...history
                        .filter(m => m && m.text)
                        .map(m => ({
                            role: m.role === 'assistant' ? 'assistant' : 'user',
                            content: m.text
                        }))
                ];

                try {
                    if (!process.env.CF_ACCOUNT_ID || !process.env.CF_API_TOKEN) {
                        throw new Error("Chưa cài CF_ACCOUNT_ID hoặc CF_API_TOKEN");
                    }

                    replyText = await callOpenAICompatible(
                        `https://api.cloudflare.com/client/v4/accounts/${process.env.CF_ACCOUNT_ID}/ai/v1/chat/completions`,
                        process.env.CF_API_TOKEN,
                        "@cf/meta/llama-3.1-8b-instruct-fp8-fast",
                        openAIMessages
                    );
                } catch (cfErr) {
                    console.warn("⚠️ Tầng 2 (Cloudflare) lỗi/hết lượt, chuyển sang Tầng 3 (Groq):", cfErr.message);

                    if (!process.env.GROQ_API_KEY) {
                        throw new Error("Cả 3 nguồn AI đều lỗi hoặc thiếu API Key!");
                    }

                    replyText = await callOpenAICompatible(
                        "https://api.groq.com/openai/v1/chat/completions",
                        process.env.GROQ_API_KEY,
                        "qwen/qwen3.8-27b",
                        openAIMessages
                    );
                }
            }

            if (handledByTool) return;

            replyText = replyText.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
            replyText = replyText.replace(/\[Người nhắn:[^\]]+\]:?\s*/gi, '').trim();
            history.push({ role: 'assistant', text: replyText });

            const sendMatch = replyText.match(/\[SEND_CHANNEL:(\d+)\|([^\]]+)\]/);
            if (sendMatch) {
                if (!message.member?.permissions?.has(PermissionFlagsBits.Administrator)) {
                    return message.reply("Tính năng nhờ tui nhắn sang kênh khác chỉ dành cho Admin thôi nha!");
                }
                const channelId = sendMatch[1];
                const contentToSend = sendMatch[2].trim();
                const targetChannel = await client.channels.fetch(channelId).catch(() => null);

                if (targetChannel && targetChannel.isSendable()) {
                    await targetChannel.send(contentToSend);
                    return message.reply(`✅ Tui đã nhắn sang <#${channelId}> nội dung: *"${contentToSend}"* rồi nha!`);
                } else {
                    return message.reply("❌ Tui không tìm thấy kênh đó hoặc chưa được cấp quyền nhắn tin bên kênh kia!");
                }
            }

            const modMatch = replyText.match(/\[(MUTE|UNMUTE|BAN|UNBAN):<@!?(\d+)>\|([^\]]+)\]|\[(MUTE|UNMUTE|BAN|UNBAN):(\d+)\|([^\]]+)\]/);
            if (modMatch) {
                if (!OWNER_IDS.includes(message.author.id)) {
                    return message.reply("Quyền này chỉ mình chủ nhân mới sai tui được thôi nha! 🙅‍♀️");
                }
                const action = modMatch[1] || modMatch[4];
                const targetId = modMatch[2] || modMatch[5];
                const info = modMatch[3] || modMatch[6];

                if (action === "UNBAN") {
                    await message.guild.members.unban(targetId, info.trim()).catch(() => null);
                    return message.reply(`🕊️ Đã gỡ ban cho ID **${targetId}** (${info.trim()})!`);
                }

                const target = await message.guild.members.fetch(targetId).catch(() => null);
                if (!target) return message.reply("❌ Tui không tìm thấy người này trong server!");

                if (!target.moderatable) {
                    return message.reply(`❌ Tui không thao tác được với <@${targetId}> vì role của người này đang cao hơn hoặc bằng role **Láu cá**!`);
                }

                if (action === "MUTE") {
                    const [mins, reason = "Chủ nhân yêu cầu"] = info.split("|");
                    const durationMins = Math.min(parseInt(mins) || 10, 40320);
                    await target.timeout(durationMins * 60000, reason.trim());
                    return message.reply(`🔇 Đã khóa mõm <@${targetId}> **${durationMins} phút** (${reason.trim()})!`);
                }

                if (action === "UNMUTE") {
                    await target.timeout(null, info.trim());
                    return message.reply(`🔊 Đã gỡ hạn chế (mở khóa mõm) cho <@${targetId}> (${info.trim()})!`);
                }

                await target.ban({ reason: info.trim() });
                return message.reply(`🔨 Đã tiễn <@${targetId}> bay màu khỏi server (${info.trim()})!`);
            }

            const stickerMatch = replyText.match(/(?:\[|<)STICKER:(\d+)(?:\]|>)/i);
            let stickerIds = [];
            if (stickerMatch) {
                const foundId = stickerMatch[1];
                if (message.guild && message.guild.stickers.cache.has(foundId)) {
                    stickerIds = [foundId];
                }
                replyText = replyText.replace(/(?:\[|<)STICKER:\d+(?:\]|>)/gi, '');
            }

            replyText = replyText.replace(/(?:\[|<)STICKER:[^\]>]*(\]|>)/gi, '').replace(/\[\s*\]/g, '').trim();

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
            console.error("❌ Cả 3 tầng AI đều thất bại:", error);
            await message.reply("Não tui đang quá tải cả 3 đường truyền luôn rồi, đợi xíu nhắn lại nha! 😵‍💫");
        }
    });
};
