const axios = require('axios');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';

/**
 * Call local Ollama instance.
 */
async function callOllama(prompt, model = 'mistral') {
  const res = await axios.post(
    `${OLLAMA_URL}/api/generate`,
    { model, prompt, stream: false },
    { timeout: 120000 }
  );
  return res.data.response?.trim() || '';
}

/**
 * Fallback: HuggingFace Inference API (free tier).
 * Only used if Ollama is unreachable.
 */
async function callHuggingFace(prompt) {
  const HF_TOKEN = process.env.HF_TOKEN;
  const MODEL = 'mistralai/Mistral-7B-Instruct-v0.2';

  const res = await axios.post(
    `https://api-inference.huggingface.co/models/${MODEL}`,
    { inputs: prompt, parameters: { max_new_tokens: 800, temperature: 0.3 } },
    {
      headers: HF_TOKEN ? { Authorization: `Bearer ${HF_TOKEN}` } : {},
      timeout: 60000,
    }
  );

  const output = res.data;
  if (Array.isArray(output) && output[0]?.generated_text) {
    // Strip the prompt from the output
    return output[0].generated_text.replace(prompt, '').trim();
  }
  return typeof output === 'string' ? output.trim() : JSON.stringify(output);
}

/**
 * Main LLM caller — tries Ollama first, falls back to HuggingFace.
 */
async function callLLM(prompt, model) {
  const chosenModel = model || process.env.LLM_MODEL || 'mistral';

  try {
    console.log(`Calling Ollama with model: ${chosenModel}`);
    const result = await callOllama(prompt, chosenModel);
    console.log('Ollama response received, length:', result.length);
    return result;
  } catch (ollamaErr) {
    console.warn('Ollama unavailable, falling back to HuggingFace:', ollamaErr.message);
    try {
      return await callHuggingFace(prompt);
    } catch (hfErr) {
      console.error('HuggingFace also failed:', hfErr.message);
      return 'I was unable to generate a response at this time. Please ensure Ollama is running locally (ollama serve) or configure a HuggingFace token.';
    }
  }
}

module.exports = { callLLM };