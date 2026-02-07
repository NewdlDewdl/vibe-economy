const { Client, GatewayIntentBits } = require('discord.js');
const axios = require('axios');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const API_URL = 'http://localhost:3000';

client.on('ready', () => {
    console.log(`🤖 Vibe Bot logged in as ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;

    const content = message.content.trim();

    // !vibe check
    if (content === '!vibe check') {
        try {
            await message.channel.sendTyping();
            
            // Get recent messages for context
            const recentMessages = await message.channel.messages.fetch({ limit: 10 });
            const messageHistory = Array.from(recentMessages.values())
                .reverse()
                .map(m => m.content)
                .join('\n');

            const response = await axios.post(`${API_URL}/api/vibe/analyze`, {
                message: messageHistory,
                serverId: message.guild.id,
                channelId: message.channel.id,
                userId: message.author.id
            });

            const { analysis, voice } = response.data;
            
            let reply = `📊 **Vibe Check:**\nScore: ${analysis.score}/10\nSentiment: ${analysis.sentiment}\nAction: ${analysis.suggestedIntervention}`;
            
            if (voice) {
                // In a real bot, we'd play this in VC. For now, we attach the file.
                // message.channel.send({ files: [Buffer.from(voice, 'base64')] });
                reply += `\n🎙️ *Voice feedback generated*`;
            }
            
            await message.reply(reply);

        } catch (error) {
            console.error('Vibe check error:', error);
            await message.reply('❌ Failed to check vibe. Is the backend running?');
        }
    }

    // !vibe roast @user
    if (content.startsWith('!vibe roast')) {
        try {
            await message.channel.sendTyping();
            const mentionedUser = message.mentions.users.first();
            const targetId = mentionedUser ? mentionedUser.id : message.author.id;
            const targetName = mentionedUser ? mentionedUser.username : message.author.username;

            // Get target user's recent messages
            const recentMessages = await message.channel.messages.fetch({ limit: 50 });
            const userMessages = Array.from(recentMessages.values())
                .filter(m => m.author.id === targetId)
                .slice(0, 10)
                .map(m => ({ content: m.content }));

            if (userMessages.length === 0) {
                return message.reply('❌ Not enough message history to roast!');
            }

            const response = await axios.post(`${API_URL}/api/vibe/analyze`, {
                message: userMessages.map(m => m.content).join(' '),
                serverId: message.guild.id,
                channelId: message.channel.id,
                userId: targetId
            });

            const { roast, voice } = response.data;

            if (roast) {
                await message.reply(`🔥 **Roast for ${targetName}:** ${roast}`);
            } else {
                await message.reply('😇 No roast needed - the vibe is immaculate!');
            }

        } catch (error) {
            console.error('Roast error:', error);
            await message.reply('❌ Failed to generate roast. Backend might be down.');
        }
    }

    // !vibe help
    if (content === '!vibe help') {
        const helpText = `
**Vibe Engine Commands** 🎭
\`!vibe check\` - Analyze current channel vibe
\`!vibe roast @user\` - Generate AI roast for a user
\`!vibe help\` - Show this help message

Powered by Gemini AI + ElevenLabs + Solana
        `;
        await message.reply(helpText);
    }
});

client.on('error', (error) => {
    console.error('Discord client error:', error);
});

const token = process.env.DISCORD_BOT_TOKEN;
if (!token) {
    console.error('❌ DISCORD_BOT_TOKEN not found in .env');
    process.exit(1);
}

client.login(token);
