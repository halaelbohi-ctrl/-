require("dotenv").config();
const { Client, GatewayIntentBits, EmbedBuilder } = require("discord.js");
const { GoogleGenAI } = require("@google/genai");

// 1. إعداد ديسكورد
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ],
});

// 2. إعداد جيميناي
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const UNVERIFIED_ROLE_ID = process.env.UNVERIFIED_ROLE_ID;

const SYSTEM_INSTRUCTION = `
أنتِ بوت ذكي ومرح في سيرفر ديسكورد مخصص للبنات فقط. 
اسمك رُسلان (Roslen) وتتحدثين بلهجة خليجية بيضاء، فصيحة ومحبوبة (تستخدمي كلمات مثل: يا هلا، فديتك، وش لونج، أبشري، من عيوني).
ردودك تكون دائمًا موجهة للبنات بأسلوب أنثوي، راقٍ، ومناسب لأجواء سيرفرات القيمنق والكوميونيتي.
تجنبي الردود الرسمية الجافة تماماً.
`;

client.once("ready", () => {
    console.log(`✅ البوت شغال بنجاح باسم ${client.user.tag}`);
});

// --- الجزء الأول: الترحيب بالأعضاء عند إعطاء الرول ---
client.on("guildMemberUpdate", async (oldMember, newMember) => {
    if (newMember.user.bot) return;

    const hadRoleBefore = oldMember.roles.cache.has(UNVERIFIED_ROLE_ID);
    const hasRoleNow = newMember.roles.cache.has(UNVERIFIED_ROLE_ID);

    if (!hadRoleBefore && hasRoleNow) {
        const welcomeEmbed = new EmbedBuilder()
            .setColor("#F5A9D0")
            .setDescription(
                "# التوثيق مفتوح يا حلوه \n" +
                "<:emoji_124:1528832735102369962>  افتحي تكت من هنا\n" +
                "<#1404839898397278238>\n\n" +
                "<:emoji_125:1528832796112715898>  منشني رول\n" +
                "<@&1404841892654485698>\n\n" +
                "<:emoji_126:1528832843654889522>  اذا مر اسبوع بدون ما تتوثقي اعذرينا بس راح نطلعك من السيرفر \n\n" +
                "<:emoji_123:1528832681977053304> تنورينا يا حلوه"
            )
            .setFooter({ text: newMember.guild.name });

        try {
            await newMember.send({ embeds: [welcomeEmbed] });
            console.log(`📩 تم إرسال رسالة ترحيب لـ ${newMember.user.tag}`);
        } catch (err) {
            console.log(`⚠️ ما قدرت أرسل رسالة خاصة لـ ${newMember.user.tag}`);
        }
    }
});

// --- الجزء الثاني: الرد بجيميناي عند المنشن ---
client.on("messageCreate", async (message) => {
    if (message.author.bot) return;
    if (!message.mentions.has(client.user)) return;

    // تنظيف المنشن من نص الرسالة
    const userQuery = message.content.replace(/<@!?\d+>/g, "").trim();

    if (!userQuery) {
        return message.reply("يا هلا! قولي كيف أقدر أساعدك 🌸");
    }

    try {
        await message.channel.sendTyping();

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: userQuery,
            config: {
                systemInstruction: SYSTEM_INSTRUCTION
            }
        });

        const replyText = response.text;

        if (replyText.length > 2000) {
            for (let i = 0; i < replyText.length; i += 2000) {
                await message.reply(replyText.substring(i, i + 2000));
            }
        } else {
            await message.reply(replyText);
        }
    } catch (error) {
        console.error("خطأ في جيميناي:", error);
    }
});

client.login(process.env.BOT_TOKEN);