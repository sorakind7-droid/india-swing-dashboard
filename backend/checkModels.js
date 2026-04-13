require('dotenv').config();
const axios = require('axios');

async function listModels() {
  try {
    const response = await axios.get(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`
    );
    const models = response.data.models;
    console.log('Available models:');
    models.forEach(m => {
      if (m.supportedGenerationMethods.includes('generateContent')) {
        console.log('-', m.name);
      }
    });
  } catch (err) {
    console.error('Error:', err.message);
  }
}

listModels();