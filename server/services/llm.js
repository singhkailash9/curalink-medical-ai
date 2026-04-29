const axios = require('axios');

const OLLAMA_URL = process.env.OLLAMA_URL || 'https://unmixed-pessimist-sedan.ngrok-free.dev';

async function callLLM(prompt, frontendModel = 'curalink') { 
  try {
    console.log(`[PIPELINE] Routing to Custom GPU: ${frontendModel}`);
    
    const res = await axios.post(
      `${OLLAMA_URL}/api/generate`,
      { 
        model: frontendModel,
        prompt: prompt, 
        stream: false 
      },
      { 
        timeout: 20000,
        headers: {
          'ngrok-skip-browser-warning': 'true',
          'Content-Type': 'application/json'
        }
      }
    );
    
    return res.data.response?.trim() || '';

  } catch (error) {
    console.warn(`[PIPELINE WARNING] GPU unreachable or timed out. Falling back to Groq API!`);
    
    const groqModelMap = {
      'curalink': 'llama-3.1-8b-instant',
      'curatron': 'llama-3.3-70b-versatile'
    };
    
    const fallbackModel = groqModelMap[frontendModel] || 'llama-3.1-8b-instant';

    const groqResponse = await axios.post('https://api.groq.com/openai/v1/chat/completions', {
      model: fallbackModel,
      messages: [{ role: 'user', content: prompt }], 
      temperature: frontendModel === 'curatron' ? 0.1 : 0.3 
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });

    return groqResponse.data.choices[0].message.content?.trim() || '';
  }
}

module.exports = { callLLM };