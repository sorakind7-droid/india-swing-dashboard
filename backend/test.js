require('dotenv').config();
const OpenAI = require('openai');

const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function test() {
  const models = [
    'qwen/qwen3-coder:free',
    'google/gemma-4-31b-it:free',
    'nvidia/nemotron-3-super-120b-a12b:free',
    'openai/gpt-oss-20b:free',
  ];

  for (const model of models) {
    try {
      console.log(`Testing ${model}...`);
      const res = await client.chat.completions.create({
        model,
        messages: [{ role: 'user', content: 'Say hello in one word' }],
        max_tokens: 10,
      });
      console.log(`✅ ${model} WORKS:`, res.choices[0].message.content);
      break;
    } catch (err) {
      console.log(`❌ ${model} FAILED:`, err.message);
    }
  }
}

test();