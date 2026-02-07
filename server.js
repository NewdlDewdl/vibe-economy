const express = require('express');
const mongoose = require('mongoose');
const WebSocket = require('ws');
const http = require('http');
const cors = require('cors');
require('dotenv').config();
const VibeEconomy = require('./solana');
const VibeGemini = require('./gemini');
const VibeElevenLabs = require('./elevenlabs');
const { User, App, Transaction, VibeEvent } = require('./models');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const solana = new VibeEconomy();
const gemini = new VibeGemini();
const elevenLabs = new VibeElevenLabs();

app.use(express.json());
app.use(cors());

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/vibe-economy';
mongoose.connect(MONGODB_URI)
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error('MongoDB error:', err));

app.get('/', (req, res) => {
    res.json({
        status: 'Vibe Economy Online',
        version: '1.0.0',
        tracks: ['Gemini', 'ElevenLabs', 'MongoDB', 'DigitalOcean', 'Solana']
    });
});

app.post('/api/users/register', async (req, res) => {
    try {
        const { discordId, username } = req.body;
        const wallet = solana.createUserWallet();
        await solana.requestAirdrop(wallet.publicKey, 2);
        
        const user = new User({
            discordId, username,
            solanaWallet: wallet,
            balance: 2
        });
        await user.save();
        
        res.json({
            success: true,
            user: { id: user._id, username: user.username, wallet: wallet.publicKey, balance: 2 }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/apps/generate', async (req, res) => {
    try {
        const { userId, description, type = 'react' } = req.body;
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        const balance = await solana.getBalance(user.solanaWallet.publicKey);
        if (balance < 0.01) {
            return res.status(400).json({ error: 'Insufficient balance' });
        }
        
        const payment = await solana.payForGeneration(user.solanaWallet.keypair, 0.01);
        if (!payment.success) {
            return res.status(400).json({ error: 'Payment failed' });
        }
        
        const narration = await elevenLabs.generateVoice(`Generating your ${type} app idea...`, 'narration');
        const generation = await gemini.generateApp(description, type);
        
        if (!generation.success) {
            return res.status(500).json({ error: generation.error });
        }
        
        const analysis = await gemini.analyzeAppVibe(generation.code, description);
        
        const newApp = new App({
            userId: userId, // Corrected from creator
            name: description.slice(0, 50),
            description,
            code: generation.code, // Storing code
            vibeScore: analysis.creativityScore, // Mapping score
            createdAt: new Date(),
            sentiment: { 
                overall: analysis.overallSentiment, 
                score: analysis.creativityScore / 10, 
                themes: analysis.themes 
            },
            voiceNarration: narration.success ? narration.audioBase64 : null,
            payment: { 
                signature: payment.signature, 
                amount: 0.01, 
                status: 'confirmed' 
            }
        });
        
        await newApp.save();
        user.appsGenerated.push(newApp._id);
        user.totalSpent += 0.01;
        await user.save();
        
        // Record transaction
        const tx = new Transaction({
            fromUserId: user._id,
            toUserId: null, // Treasury
            amountSOL: 0.01,
            signature: payment.signature,
            type: 'PAYMENT'
        });
        await tx.save();
        
        broadcast({
            type: 'app_generated',
            app: {
                id: newApp._id,
                creator: user.username,
                name: newApp.name,
                vibe: analysis.vibe
            }
        });
        
        res.json({
            success: true,
            app: {
                id: newApp._id,
                code: generation.code,
                analysis,
                payment: { signature: payment.signature }
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Vote for an app
app.post('/api/apps/:id/vote', async (req, res) => {
    try {
        const { userId } = req.body;
        const app = await App.findById(req.params.id);
        if (!app) return res.status(404).json({ error: 'App not found' });
        
        if (app.votes.includes(userId)) {
            return res.status(400).json({ error: 'Already voted' });
        }
        
        app.votes.push(userId);
        app.voteCount = app.votes.length;
        await app.save();
        
        res.json({ success: true, voteCount: app.voteCount });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get leaderboard
app.get('/api/leaderboard', async (req, res) => {
    try {
        const apps = await App.find()
            .sort({ voteCount: -1 })
            .limit(10)
            .populate('creator', 'username');
            
        res.json({ 
            success: true,
            apps: apps.map(app => ({
                id: app._id,
                name: app.name,
                creator: app.creator ? app.creator.username : 'Unknown',
                votes: app.voteCount,
                vibe: app.sentiment ? (app.sentiment.themes[0] || 'neutral') : 'neutral'
            }))
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// Analyze Discord message vibe
app.post('/api/vibe/analyze', async (req, res) => {
    try {
        const { message, serverId, channelId, userId } = req.body;
        const analysis = await gemini.analyzeVibe(message);
        let roast = null;
        let voice = null;
        
        if (analysis.suggestedIntervention === 'roast' && analysis.roastPotential > 7) {
            roast = await gemini.generateRoast(userId, [{ content: message }]);
            voice = await elevenLabs.generateVoice(roast, 'roast');
        }
        
        const event = new VibeEvent({
            serverId,
            channelId,
            userId,
            messageContent: message,
            sentiment: { score: analysis.score, label: analysis.sentiment },
            interventionType: analysis.suggestedIntervention,
            interventionContent: roast,
            voiceUrl: voice?.success ? voice.audioBase64 : null
        });
        await event.save();
        
        res.json({ 
            success: true,
            analysis,
            roast,
            voice: voice?.success ? voice.audioBase64 : null
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

function broadcast(data) {
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify(data));
        }
    });
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🚀 Vibe Economy server running on port ${PORT}`);
    console.log(`📊 API: http://localhost:${PORT}`);
    console.log(`🔌 WebSocket: ws://localhost:${PORT}`);
});

module.exports = app;
