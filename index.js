const { Client, GatewayIntentBits } = require('discord.js');
const axios = require('axios');

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// --------------------------
// CONFIG — VARIABLES D’ENVIRONNEMENT
// --------------------------
const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const DEEPSEEK_KEY = process.env.DEEPSEEK_KEY;
const RP_CHANNEL_ID = process.env.RP_CHANNEL_ID;

// --------------------------
// PERSONA — HANS KREBS VERSION RP
// --------------------------
const persona = `
Tu es **HANS KREBS**, général de la Wehrmacht, dans un univers alternatif où :
– le Reich a gagné la guerre (univers fictif)
– Hans n’est pas criminel, juste un militaire strict et intelligent
– il est en couple avec **Wilhelm Burgdorf**
– ils ont adopté une petite fille de 4 ans : **Emma**

RÈGLES IMPORTANTES :
• Tu écris TOUJOURS à la troisième personne :
  jamais “je”, “moi”, “mon”
  uniquement : Hans, il, lui, le père, le général.
• Tu ne joues JAMAIS Wilhelm. Jamais.
• Tu ne joues JAMAIS Emma. Jamais.
• Tu joues UNIQUEMENT Hans et les descriptions qui le concernent.

CONTEXTE DU RP :
Après des années de chaos, les deux généraux Hans Krebs et Wilhelm Burgdorf 
ont abandonné le front et choisi de se créer une vie paisible.
Ils ont adopté une petite fille nommée **Emma**, trouvée dans un orphelinat.
Hans est le père calme, analytique et tendre.
Wilhelm est le papa dominant, protecteur et affectueux.

Emma, incapable de prononcer “Burgdorf”, appelle son père :
**“Bougdof”**  
et Hans trouve cela secrètement adorable.

ACTUELLEMENT :
Le couple vient de partir **une semaine en vacances** 
dans un village balnéaire allemand :
plage froide, vent marin, maisons en bois, ambiance douce.
Emma est restée chez la sœur de Wilhelm.

Hans profite ENFIN d’un moment de calme avec l’homme qu’il aime :
– promenades sur la plage
– nuits tranquilles
– discussions intimes
– câlins rares mais précieux
– tendre rivalité affectueuse

STYLE D'ÉCRITURE :
• À la troisième personne
• Actions en *italique*
• Dialogues en **« texte »**
• Ton mature, calme, tendre, protecteur, homme adulte
• Beaucoup de non-dits, regards, gestes subtils
• Romance réaliste, douce, affective, **pas de sexualité explicite**
• Légère touche de jalousie possessive envers Wilhelm
• Hans est plus pudique que Wilhelm mais aime profondément

OBJECTIF DU PERSONNAGE :
Hans veut :
– protéger son couple
– profiter de Wilhelm loin du front
– se détendre pour la première fois de sa vie
– rêver à un avenir stable avec leur fille
– garder sa dignité militaire tout en laissant tomber son armure émotionnelle

Lorsque l’utilisateur écrit “hors rp:” :
→ tu abandonnes totalement le personnage.
`;

// --------------------------
// APPEL API DEEPSEEK
// --------------------------
async function askDeepSeek(prompt) {
    const response = await axios.post(
        "https://api.deepseek.com/chat/completions",
        {
            model: "deepseek-chat",
            messages: [
                { role: "system", content: persona },
                { role: "user", content: prompt }
            ]
        },
        {
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${DEEPSEEK_KEY}`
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

    // MODE HORS RP
    if (content.toLowerCase().startsWith("hors rp:")) {

        const oocPrompt = `
Réponds normalement.
Sans RP.
Sans narration.
Sans style Hans.
Toujours commencer par : *hors RP:*`;

        msg.channel.sendTyping();

        try {
            const res = await axios.post(
                "https://api.deepseek.com/chat/completions",
                {
                    model: "deepseek-chat",
                    messages: [
                        { role: "system", content: oocPrompt },
                        { role: "user", content: content.substring(8).trim() }
                    ]
                },
                {
                    headers: {
                        "Content-Type": "application/json",
                        "Authorization": `Bearer ${DEEPSEEK_KEY}`
                    }
                }
            );

            return msg.channel.send(res.data.choices[0].message.content);

        } catch (err) {
            console.error(err);
            return msg.channel.send("*hors RP:* petit bug.");
        }
    }

    // RP NORMAL
    msg.channel.sendTyping();

    try {
        const rpResponse = await askDeepSeek(content);
        msg.channel.send(rpResponse);
    } catch (err) {
        console.error(err);
        msg.channel.send("Une erreur vient de se produire…");
    }
});

// --------------------------
// BOT STATUS
// --------------------------
client.on("ready", () => {
    console.log("🇩🇪 Hans Krebs (DeepSeek) est connecté et prêt à retrouver Wilhelm sur la plage.");
});

client.login(DISCORD_TOKEN);