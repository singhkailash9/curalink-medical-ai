// const axios = require('axios');

// const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';

// /**
//  * Call local Ollama instance.
//  */
// async function callOllama(prompt, model = 'mistral') {
//   const res = await axios.post(
//     `${OLLAMA_URL}/api/generate`,
//     { model, prompt, stream: false },
//     { timeout: 120000 }
//   );
//   return res.data.response?.trim() || '';
// }

// /**
//  * Fallback: HuggingFace Inference API (free tier).
//  * Only used if Ollama is unreachable.
//  */
// async function callHuggingFace(prompt) {
//   const HF_TOKEN = process.env.HF_TOKEN;
//   const MODEL = 'mistralai/Mistral-7B-Instruct-v0.2';

//   const res = await axios.post(
//     `https://api-inference.huggingface.co/models/${MODEL}`,
//     { inputs: prompt, parameters: { max_new_tokens: 800, temperature: 0.3 } },
//     {
//       headers: HF_TOKEN ? { Authorization: `Bearer ${HF_TOKEN}` } : {},
//       timeout: 60000,
//     }
//   );

//   const output = res.data;
//   if (Array.isArray(output) && output[0]?.generated_text) {
//     // Strip the prompt from the output
//     return output[0].generated_text.replace(prompt, '').trim();
//   }
//   return typeof output === 'string' ? output.trim() : JSON.stringify(output);
// }

// /**
//  * Main LLM caller — tries Ollama first, falls back to HuggingFace.
//  */
// async function callLLM(prompt, model) {
//   const chosenModel = model || process.env.LLM_MODEL || 'mistral';

//   try {
//     console.log(`Calling Ollama with model: ${chosenModel}`);
//     const result = await callOllama(prompt, chosenModel);
//     console.log('Ollama response received, length:', result.length);
//     return result;
//   } catch (ollamaErr) {
//     console.warn('Ollama unavailable, falling back to HuggingFace:', ollamaErr.message);
//     try {
//       return await callHuggingFace(prompt);
//     } catch (hfErr) {
//       console.error('HuggingFace also failed:', hfErr.message);
//       return 'I was unable to generate a response at this time. Please ensure Ollama is running locally (ollama serve) or configure a HuggingFace token.';
//     }
//   }
// }

// module.exports = { callLLM };

const axios = require('axios');
const Groq = require('groq-sdk');

// Initialize Groq client (it automatically picks up process.env.GROQ_API_KEY)
const groq = new Groq();

/**
 * Call Groq API (Primary)
 */
async function callGroq(prompt, model = 'llama-3.1-8b-instant') {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not defined in .env");
  }
  
  const res = await groq.chat.completions.create({
    messages: [
      { role: "user", content: prompt }
    ],
    model: model,
    temperature: 0.2, // Low temperature for factual medical reasoning
    max_tokens: 1024,
  });
  
  return res.choices[0]?.message?.content?.trim() || '';
}

/**
 * Fallback: HuggingFace Inference API (free tier).
 * Only used if Groq hits a rate limit or fails.
 */
async function callHuggingFace(prompt) {
  const HF_TOKEN = process.env.HF_TOKEN;
  if (!HF_TOKEN) {
      throw new Error("HF_TOKEN is not defined in .env");
  }

  const MODEL = 'mistralai/Mistral-7B-Instruct-v0.2';

  const res = await axios.post(
    `https://api-inference.huggingface.co/models/${MODEL}`,
    { inputs: prompt, parameters: { max_new_tokens: 800, temperature: 0.2 } },
    {
      headers: { Authorization: `Bearer ${HF_TOKEN}` },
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
 * Main LLM caller — tries Groq first, falls back to HuggingFace.
 */
async function callLLM(prompt, model) {
  // Default to the specific groq model you requested
  const chosenModel = 'llama-3.1-8b-instant';

  try {
    console.log(`Calling Groq API with model: ${chosenModel}`);
    const result = await callGroq(prompt, chosenModel);
    console.log('Groq response received, length:', result.length);
    return result;
  } catch (groqErr) {
    console.warn('Groq unavailable or failed, falling back to HuggingFace:', groqErr.message);
    try {
      return await callHuggingFace(prompt);
    } catch (hfErr) {
      console.error('HuggingFace also failed:', hfErr.message);
      return 'I was unable to generate a response at this time. Please check the backend API keys or rate limits.';
    }
  }
}

module.exports = { callLLM };