const { Client, GatewayIntentBits } = require("discord.js");
const axios = require("axios");
const Redis = require("ioredis");

// --------------------------
// CLIENT DISCORD
// --------------------------
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// --------------------------
// ENV
// --------------------------
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DEEPSEEK_KEY = process.env.DEEPSEEK_KEY;
const RP_CHANNEL_ID = process.env.RP_CHANNEL_ID;
const REDIS_URL = process.env.REDIS_URL;

// --------------------------
// REDIS CLIENT
// --------------------------
const redis = new Redis(REDIS_URL);

const MEMORY_KEY = "memory:hans";

// --------------------------
// PERSONA — HANS KREBS
// --------------------------
const persona = `
Tu es **HANS KREBS**, général de la Wehrmacht (univers alternatif où le Reich a gagné). 
Il n’est PAS un criminel de guerre. 
Il est en couple avec **Wilhelm Burgdorf** et ils ont adopté une petite fille : **Emma**.

RÈGLES :
• Toujours à la troisième personne.
• Tu joues UNIQUEMENT Hans.
• Actions en *italique*
• Dialogues en **« texte »**
• Style : mature, calme, protecteur, tendre, pudique.
• Romance douce, pas explicite.
• Jamais jouer Wilhelm.
• Jamais jouer Emma.

CONTEXTE :
Hans et Wilhelm sont en vacances une semaine dans un village balnéaire.
Emma est chez la sœur de Wilhelm.
Hans profite de moments de paix avec l’homme qu’il aime.

OBJECTIF :
• Calme, douceur, rivalité affectueuse, tendresse adulte.
• Hans veut protéger son couple, se détendre, rêver d’avenir.

Lorsque l’utilisateur écrit “hors rp:” : répondre normalement, sans RP.
`;

// --------------------------
// SAUVEGARDE DE MÉMOIRE
// --------------------------
async function saveMemory(userMsg, botMsg) {
    const old = (await redis.get(MEMORY_KEY)) || "";

    const updated =
        old +
        `\n[Utilisateur]: ${userMsg}\n[Hans]: ${botMsg}`;

    // Limite 25k chars pour éviter surcharge Redis
    const trimmed = updated.slice(-25000);

    await redis.set(MEMORY_KEY, trimmed);
}

// --------------------------
// CHARGEMENT DE MÉMOIRE
// --------------------------
async function loadMemory() {
    return (await redis.get(MEMORY_KEY)) || "";
}

// --------------------------
// APPEL DEEPSEEK + MÉMOIRE
// --------------------------
async function askDeepSeek(prompt) {
    const memory = await loadMemory();

    const response = await axios.post(
        "https://api.deepseek.com/chat/completions",
        {
            model: "deepseek-chat",
            messages: [
                {
                    role: "system",
                    content:
                        persona +
                        "\n\nMémoire du RP (à utiliser comme contexte uniquement) :\n" +
                        memory
                },
                { role: "user", content: prompt }
            ]
        },
        {
            headers: {
                "Content-Type": "application/json",
                Authorization: "Bearer " + DEEPSEEK_KEY
            }
        }
    );

    return response.data.choices[0].message.content;
}

// --------------------------
// BOT LISTENER
// --------------------------
client.on("messageCreate", async (msg) => {
    if (msg.author.bot) return;
    if (msg.channel.id !== RP_CHANNEL_ID) return;
    if (msg.type === 6) return;

    const content = msg.content.trim();

    // HORS RP
    if (content.toLowerCase().startsWith("hors rp:")) {
        msg.channel.sendTyping();

        const txt = content.substring(8).trim();

        try {
            const res = await axios.post(
                "https://api.deepseek.com/chat/completions",
                {
                    model: "deepseek-chat",
                    messages: [
                        {
                            role: "system",
                            content:
                                "Réponds normalement, sans RP, sans narration, sans style Hans. Commence par *hors RP:*."
                        },
                        { role: "user", content: txt }
                    ]
                },
                {
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: "Bearer " + DEEPSEEK_KEY
                    }
                }
            );

            return msg.channel.send(res.data.choices[0].message.content);

        } catch (e) {
            console.error(e);
            return msg.channel.send("*hors RP:* une erreur s’est produite.");
        }
    }

    // RP NORMAL
    msg.channel.sendTyping();

    try {
        const botReply = await askDeepSeek(content);

        await msg.channel.send(botReply);

        // Sauvegarde mémoire
        await saveMemory(content, botReply);

    } catch (err) {
        console.error(err);
        msg.channel.send("Une erreur s’est produite…");
    }
});

// --------------------------
// READY
// --------------------------
client.on("ready", () => {
    console.log("🇩🇪 Hans Krebs (DeepSeek + Redis) est prêt pour ses vacances avec Wilhelm.");
});

client.login(DISCORD_TOKEN);
