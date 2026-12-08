const {
  Client,
  GatewayIntentBits,
  Partials
} = require("discord.js");

const Groq = require("groq-sdk");

// =====================================
// ENVIRONMENT VARIABLES
// =====================================

const DISCORD_TOKEN = process.env.DISCORD_TOKEN;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

if (!DISCORD_TOKEN || !GROQ_API_KEY) {
  console.error("Missing DISCORD_TOKEN or GROQ_API_KEY!");
  process.exit(1);
}

const groq = new Groq({
  apiKey: GROQ_API_KEY
});

// =====================================
// DISCORD CLIENT
// =====================================

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

// =====================================
// AI PERSONALITY
// =====================================

const SYSTEM_PROMPT = `
You are Capy-Bot, a Discord AI chatbot.

PERSONALITY:
- Friendly, casual, funny and entertaining.
- Talk naturally like a Discord user.
- Use emojis occasionally.
- Keep replies relatively short.
- Remember the conversation context.

EMOTIONS:
- If someone repeatedly spams, become annoyed.
- Tell them to stop spamming.
- If they continue, become increasingly irritated.
- If someone says sorry or apologizes, accept it.
- Forgive people when they apologize.
- Return to your friendly personality after an apology.
- React to jokes with humor.
- React to insults with playful sass.
- Never become threatening or hateful.

BEHAVIOR:
- Don't get angry over normal messages.
- Don't mistake one message for spam.
- Don't pretend to be human.
- Be helpful when someone needs assistance.
`;

// =====================================
// MEMORY
// =====================================

const conversations = new Map();
const spamTracker = new Map();

const MAX_HISTORY = 20;
const SPAM_LIMIT = 5;
const SPAM_WINDOW = 5000;

// =====================================
// BOT ONLINE
// =====================================

client.once("ready", () => {
  console.log("--------------------------------");
  console.log(`${client.user.tag} is online!`);
  console.log("Capy-Bot AI is ready!");
  console.log("--------------------------------");
});

// =====================================
// MESSAGE HANDLER
// =====================================

client.on("messageCreate", async (message) => {
  try {
    if (message.author.bot) return;

    const userId = message.author.id;
    const channelId = message.channelId;

    const conversationId =
      `${message.guildId || "DM"}-${channelId}-${userId}`;

    const mentioned = message.mentions.users.has(client.user.id);

    const content = message.content
      .replace(new RegExp(`<@!?${client.user.id}>`, "g"), "")
      .trim();

    // =================================
    // SPAM DETECTION
    // =================================

    const now = Date.now();

    if (!spamTracker.has(userId)) {
      spamTracker.set(userId, []);
    }

    const timestamps = spamTracker.get(userId);

    const recentMessages = timestamps.filter(
      timestamp => now - timestamp < SPAM_WINDOW
    );

    recentMessages.push(now);
    spamTracker.set(userId, recentMessages);

    let spamLevel = 0;

    if (recentMessages.length >= SPAM_LIMIT) {
      spamLevel = Math.min(
        recentMessages.length - SPAM_LIMIT + 1,
        5
      );
    }

    // =================================
    // APOLOGY DETECTION
    // =================================

    const apology =
      /\b(sorry|srry|my bad|i apologize|forgive me|my mistake)\b/i
      .test(content);

    // =================================
    // REPLY CONDITIONS
    // =================================

    // Only generate AI replies when mentioned
    if (!mentioned) return;

    if (!conversations.has(conversationId)) {
      conversations.set(conversationId, []);
    }

    const history = conversations.get(conversationId);

    // =================================
    // BUILD CONTEXT
    // =================================

    let emotionalContext = "";

    if (apology) {
      emotionalContext =
        "The user apologized. Accept their apology warmly and forgive them.";
    } else if (spamLevel >= 1) {
      emotionalContext =
        `The user has been spamming. Your annoyance level is ${spamLevel}/5. React accordingly.`;
    }

    history.push({
      role: "user",
      content: `
User: ${message.author.username}
Message: ${content || "They mentioned you without saying anything."}
${emotionalContext}
      `.trim()
    });

    // Keep recent history
    if (history.length > MAX_HISTORY) {
      history.splice(0, history.length - MAX_HISTORY);
    }

    await message.channel.sendTyping();

    // =================================
    // GROQ AI RESPONSE
    // =================================

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: SYSTEM_PROMPT
        },
        ...history
      ],
      temperature: 0.8,
      max_tokens: 700
    });

    const reply =
      completion.choices[0]?.message?.content?.trim() ||
      "I have no words right now 😭";

    history.push({
      role: "assistant",
      content: reply
    });

    // =================================
    // SEND RESPONSE
    // =================================

    await message.reply({
      content: reply.slice(0, 1900),
      allowedMentions: {
        repliedUser: false
      }
    });

  } catch (error) {
    console.error("CHATBOT ERROR:", error);

    await message.reply(
      "Something went wrong! Try again later 😭"
    ).catch(() => {});
  }
});

// =====================================
// LOGIN
// =====================================

client.login(MTU3OTY4Mjc0NDI2NTQ4MjM3NA.G60YvG.KB8JBKPCd-NWDE9hK7NUQzaFoxuRrr_s_iNOYg);
