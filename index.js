const {
  Client,
  GatewayIntentBits,
  Partials
} = require("discord.js");

const Groq = require("groq-sdk");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

const conversations = new Map();

const SYSTEM_PROMPT = `
You are a friendly Discord AI chatbot.
Talk naturally like a real person.
Be casual, funny, helpful and entertaining.
You can use emojis occasionally.
Keep replies reasonably short.
Remember the conversation context.
Never claim to be human.
`;

client.once("ready", () => {
  console.log(`${client.user.tag} is online!`);
});

client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  // Only respond when mentioned
  if (!message.mentions.has(client.user)) return;

  const userId = message.author.id;

  if (!conversations.has(userId)) {
    conversations.set(userId, []);
  }

  const history = conversations.get(userId);

  const userMessage = message.content
    .replace(new RegExp(`<@!?${client.user.id}>`, "g"), "")
    .trim();

  if (!userMessage) {
    return message.reply("Hey! What's up?");
  }

  history.push({
    role: "user",
    content: userMessage
  });

  // Keep the latest 20 messages
  if (history.length > 20) {
    history.splice(0, history.length - 20);
  }

  try {
    await message.channel.sendTyping();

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
      completion.choices[0]?.message?.content ||
      "I couldn't think of a reply 😭";

    history.push({
      role: "assistant",
      content: reply
    });

    await message.reply(reply.slice(0, 1900));

  } catch (error) {
    console.error("AI ERROR:", error);
    await message.reply("Something went wrong. Try again later!");
  }
});

client.login(process.env.MTU3OTY4Mjc0NDI2NTQ4MjM3NA.G60YvG.KB8JBKPCd-NWDE9hK7NUQzaFoxuRrr_s_iNOYg);
