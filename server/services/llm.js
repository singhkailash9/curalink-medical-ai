const axios = require('axios');

const OLLAMA_URL = process.env.OLLAMA_URL || 'https://unmixed-pessimist-sedan.ngrok-free.dev';

async function callLLM(prompt, frontendModel = 'curalink') { 
  const res = await axios.post(
    `${OLLAMA_URL}/api/generate`,
    { 
      model: frontendModel,
      prompt: prompt, 
      stream: false 
    },
    { 
      timeout: 120000,
      headers: {
        'ngrok-skip-browser-warning': 'true',
        'Content-Type': 'application/json'
      }
    }
  );
  return res.data.response?.trim() || '';
}

module.exports = { callLLM };