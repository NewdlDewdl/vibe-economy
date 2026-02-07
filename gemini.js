const { GoogleGenerativeAI } = require("@google/generative-ai");

// Init Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro-latest" });

// Vibe Analysis
async function analyzeVibe(chatHistory) {
    const prompt = `
    Analyze the "vibe" of this chat history. 
    Output JSON: { "score": 0-100, "mood": "string", "roast": "short witty comment", "intervention_needed": boolean }
    
    History:
    ${JSON.stringify(chatHistory)}
    `;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return JSON.parse(response.text().replace(/```json/g, "").replace(/```/g, ""));
}

// App Generation (The "Studio" part)
async function generateAppSpec(userPrompt) {
    const prompt = `
    You are an autonomous app architect. 
    User wants: "${userPrompt}"
    
    Output a full implementation plan in JSON:
    {
      "name": "App Name",
      "tagline": "Catchy tagline",
      "files": [
        { "path": "index.html", "content": "..." },
        { "path": "style.css", "content": "..." },
        { "path": "app.js", "content": "..." }
      ],
      "deployment_config": "digitalocean-app-spec"
    }
    `;
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return JSON.parse(response.text().replace(/```json/g, "").replace(/```/g, ""));
}

module.exports = { analyzeVibe, generateAppSpec };
