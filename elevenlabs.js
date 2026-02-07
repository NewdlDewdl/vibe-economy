const fs = require('fs');
const path = require('path');
const { ElevenLabsClient } = require("elevenlabs");

const client = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY });

async function speak(text, mood = "neutral") {
    // Select voice based on mood
    let voiceId = "r5X...G7w"; // Default (Clyde?)
    if (mood === "hype") voiceId = "TxG...9Xb"; // Hype voice
    if (mood === "chill") voiceId = "ErX...2Vn"; // Chill voice
    
    console.log(`Speaking (${mood}): ${text}`);
    
    const audioStream = await client.generate({
        voice: voiceId,
        text: text,
        model_id: "eleven_turbo_v2"
    });
    
    // Save to file for playback
    const fileName = `vibe_check_${Date.now()}.mp3`;
    const filePath = path.join(__dirname, 'public', 'audio', fileName);
    const fileStream = fs.createWriteStream(filePath);
    
    audioStream.pipe(fileStream);
    return fileName; // Return URL/path
}

module.exports = { speak };
