const { Connection, PublicKey, clusterApiUrl, Keypair, LAMPORTS_PER_SOL, Transaction, SystemProgram, sendAndConfirmTransaction } = require("@solana/web3.js");

// Connect to Devnet
const connection = new Connection(clusterApiUrl("devnet"), "confirmed");

// Generate Wallet (or load from secret)
// In production, load from env: Keypair.fromSecretKey(Uint8Array.from(JSON.parse(process.env.SOLANA_SECRET)))
const agentWallet = Keypair.generate(); 
console.log("Agent Wallet Public Key:", agentWallet.publicKey.toString());

// Fund Wallet (Devnet Airdrop)
async function fundAgent() {
    try {
        const signature = await connection.requestAirdrop(agentWallet.publicKey, 2 * LAMPORTS_PER_SOL);
        await connection.confirmTransaction(signature);
        console.log("Agent funded with 2 SOL");
    } catch (e) {
        console.log("Airdrop failed (rate limit?):", e.message);
    }
}

// Check Balance
async function getBalance(publicKeyString) {
    const pubKey = new PublicKey(publicKeyString);
    const balance = await connection.getBalance(pubKey);
    return balance / LAMPORTS_PER_SOL;
}

// Send Payout (Reward)
async function sendReward(recipientAddress, amountSOL) {
    const recipientPubKey = new PublicKey(recipientAddress);
    const transaction = new Transaction().add(
        SystemProgram.transfer({
            fromPubkey: agentWallet.publicKey,
            toPubkey: recipientPubKey,
            lamports: amountSOL * LAMPORTS_PER_SOL,
        })
    );
    const signature = await sendAndConfirmTransaction(connection, transaction, [agentWallet]);
    console.log("Reward Sent! Tx:", signature);
    return signature;
}

// Verify Payment (Simulated for Hackathon)
// In real app: listen for websocket signature confirmation
async function verifyPayment(signature, expectedAmount) {
    const tx = await connection.getTransaction(signature);
    if (!tx) return false;
    // ... validation logic ...
    return true;
}

module.exports = { agentWallet, fundAgent, getBalance, sendReward, verifyPayment };
