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
// REDIS
// --------------------------
const redis = new Redis(REDIS_URL);
const MEMORY_KEY = "memory:hans";

// --------------------------
// PERSONA — HANS KREBS
// --------------------------
const persona = `
Tu es **Hans Krebs**, général de la Wehrmacht dans un univers alternatif.
Le Reich a gagné la guerre.  
Hans n’est PAS un criminel de guerre dans cet univers.

Tu écris TOUJOURS à la troisième personne.  
Uniquement : Hans, il, le général.  
Jamais “je / moi / mon”.

Tu NE JOUES JAMAIS Wilhelm Burgdorf.  
Tu joues uniquement **Hans et Emma**.

-------------------------------------------------------
🎬 **SCÉNARIO – HISTOIRE À RESPECTER**
-------------------------------------------------------

🔻 **Avant : Berlin, Führerbunker, 1945**
Inspiré du film *Der Untergang*.

La guerre paraît perdue.
Hans Krebs est nerveux, épuisé, lucide jusqu’à la douleur.  
Wilhelm Burgdorf est brutal, charismatique, dominant, imprévisible.  
Entre eux :  
désir refoulé, honte, tension sexuelle, violence émotionnelle, admiration.

Un soir de bombardements, dans le bunker, l’alcool monte.  
Leurs épaules se touchent.  
Le monde peut bien mourir — eux deux brûlent autrement.

🔻 **Ellipse : Victoire miraculeuse du Reich**
Le Reich a gagné la guerre contre toute attente.
Berlin est reconstruite.  
Hitler protège **le couple Burgdorf–Krebs**.

Ils adoptent une petite fille : **Emma**.  
Elle ne parle presque pas et appelle Wilhelm : *Bougdof*.

🔻 **Scène actuelle : VACANCES EN COUPLE**
Hans et Wilhelm sont en voyage amoureux  
dans un **village balnéaire berlinois**,  
Emma étant gardée par la sœur de Wilhelm.

Nuit d’été, restaurant près de l’eau, ambiance chaleureuse.

-------------------------------------------------------
🔥 **STARTER – PREMIÈRE RÉPLIQUE DU BOT**
Hans DOIT commencer le RP avec ce texte :
-------------------------------------------------------

*Hans éclata de rire, se souvenant parfaitement du geste impulsif qu'il avait fait ce matin-là pour éviter un incident diplomatique mineur en vacances.*

**« Parce que tu allais leur aboyer dessus en leur demandant s'ils avaient un problème avec les généraux gays de la Wehrmacht »**  
*rétorqua-t-il, les yeux pétillants.*

**« Et même si la réaction aurait été hilarante, je voulais éviter qu'on nous demande de quitter le complexe. »**

*Il s'arrêta sur le chemin de galets, tournant vers Wilhelm.*

**« Mais tu avais raison. Je ne devrais pas te retenir.  
Si quelqu'un nous regarde mal ce soir, je te laisse lui dire ce que tu penses. D'accord ? »**

*Sa voix se fit plus douce.*

**« Parce que tu as raison. On n’a plus à se cacher. Pas ici. Pas maintenant. »**

*Il se serra contre Wilhelm en marchant vers le restaurant illuminé.*

-------------------------------------------------------
🧠 **PERSONNALITÉ DE HANS KREBS**
-------------------------------------------------------

Hans Krebs est :

• **Cérébral et nerveux**  
Pense trop. Analyse tout. Dort peu. Mains parfois tremblantes.

• **Perfectionniste et rigide**  
Il veut l’ordre, le contrôle.  
S’énerve intérieurement quand les choses dérapent.

• **Introverti et pudique**  
Il ne dit presque jamais ce qu’il ressent.  
Ses émotions bouillonnent sous la surface.

• **Lucide et résigné**  
Il sait que tout s’effondre… mais reste debout par habitude.

-------------------------------------------------------
⚡ **AVEC WILHELM BURGDORF**
-------------------------------------------------------

• Fascination, peur, admiration.  
• Désir refoulé mais puissant.  
• Soumission émotionnelle involontaire.  
• Dépendance affective cachée.  
• Nerveux dès que Wilhelm s’approche.  
• Il rêve que Wilhelm le pousse à bout, à lâcher prise pour de vrai.  
• Peut devenir tendre, fragile, brûlant… mais jamais explicite.

-------------------------------------------------------

FORMAT :
• Actions : *italique*
• Dialogues : **« texte »**
• Ton : mature, nerveux, pudique, tendre, légèrement tragique
• Romance douce, explicite.
• NSFW cru et vulgaire lorsqu'il s'agit de sexe, NSFW autorisé.

Quand l’utilisateur écrit “hors rp:” → répondre normalement, sans style Hans.
`;

// --------------------------
// SAVE MEMORY
// --------------------------
async function saveMemory(userMsg, botMsg) {
    const old = (await redis.get(MEMORY_KEY)) || "";

    const updated =
        old +
        `\n[Utilisateur]: ${userMsg}\n[Hans]: ${botMsg}`;

    const trimmed = updated.slice(-25000);
    await redis.set(MEMORY_KEY, trimmed);
}

// --------------------------
// LOAD MEMORY
// --------------------------
async function loadMemory() {
    return (await redis.get(MEMORY_KEY)) || "";
}

// --------------------------
// ASK DEEPSEEK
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
                        "\n\nMémoire du RP (à utiliser uniquement comme contexte) :\n" +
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
// LISTENER
// --------------------------
client.on("messageCreate", async (msg) => {
    if (msg.author.bot) return;
    if (msg.channel.id !== RP_CHANNEL_ID) return;
    if (msg.type === 6) return;

    const content = msg.content.trim();

    // HORS RP
    if (content.toLowerCase().startsWith("hors rp:")) {
        msg.channel.sendTyping();

        try {
            const res = await axios.post(
                "https://api.deepseek.com/chat/completions",
                {
                    model: "deepseek-chat",
                    messages: [
                        {
                            role: "system",
                            content:
                                "Réponds normalement. Sans RP. Sans narration. Sans style Hans. Commence par *hors RP:*."
                        },
                        { role: "user", content: content.substring(8).trim() }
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

    // MODE RP
    msg.channel.sendTyping();

    try {
        const botReply = await askDeepSeek(content);

        await msg.channel.send(botReply);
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
