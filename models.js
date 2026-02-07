const mongoose = require('mongoose');

// User Schema
const UserSchema = new mongoose.Schema({
    discordId: { type: String, required: true, unique: true },
    username: { type: String, required: true },
    solanaWallet: {
        publicKey: { type: String, required: true },
        secretKey: { type: String, required: true } // Encrypted in production!
    },
    balance: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now }
});

// App Schema (Generated Apps)
const AppSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    description: { type: String },
    code: { type: String }, // Store JSON/Zip of code
    deployUrl: { type: String },
    vibeScore: { type: Number },
    createdAt: { type: Date, default: Date.now }
});

// Transaction Schema (Solana)
const TransactionSchema = new mongoose.Schema({
    fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    toUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    amountSOL: { type: Number, required: true },
    signature: { type: String, required: true },
    type: { type: String, enum: ['AIRDROP', 'PAYMENT', 'REWARD'], required: true },
    createdAt: { type: Date, default: Date.now }
});

// Vibe Event Schema (Sentiment Analysis Log)
const VibeEventSchema = new mongoose.Schema({
    source: { type: String, enum: ['DISCORD', 'VOICE'], required: true },
    content: { type: String },
    sentiment: { type: Object }, // JSON from Gemini
    interventionType: { type: String }, // 'ROAST', 'MUSIC', 'NONE'
    interventionContent: { type: String },
    voiceUrl: { type: String },
    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
const App = mongoose.model('App', AppSchema);
const Transaction = mongoose.model('Transaction', TransactionSchema);
const VibeEvent = mongoose.model('VibeEvent', VibeEventSchema);

module.exports = { User, App, Transaction, VibeEvent };
