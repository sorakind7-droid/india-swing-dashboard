const OpenAI = require('openai');

const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

async function generateSignal(stockData, newsHeadlines) {
  try {
    const relevantNews = newsHeadlines
      .filter(h =>
        h.toLowerCase().includes(stockData.name?.toLowerCase().split(' ')[0]) ||
        h.toLowerCase().includes(stockData.sector?.toLowerCase()) ||
        h.toLowerCase().includes('nifty') ||
        h.toLowerCase().includes('sensex') ||
        h.toLowerCase().includes('market') ||
        h.toLowerCase().includes('rbi') ||
        h.toLowerCase().includes('fii') ||
        h.toLowerCase().includes('rupee')
      )
      .slice(0, 8);

    const allNews = relevantNews.length > 0
      ? relevantNews
      : newsHeadlines.slice(0, 5);

    const prompt = `You are an expert Indian swing trader with 20 years experience on NSE/BSE.
Analyze this stock and generate a swing trading signal.

STOCK DATA:
- Name: ${stockData.name}
- Symbol: ${stockData.symbol}
- Sector: ${stockData.sector}
- Market Cap: ${stockData.cap}
- Current Price: ₹${stockData.price}
- Day Change: ${parseFloat(stockData.change || 0).toFixed(2)}%
- Volume: ${stockData.volume?.toLocaleString()}
- Day High: ₹${stockData.high}
- Day Low: ₹${stockData.low}
- 52 Week High: ₹${stockData.high52w}
- 52 Week Low: ₹${stockData.low52w}

RELEVANT NEWS HEADLINES:
${allNews.map((h, i) => `${i + 1}. ${h}`).join('\n')}

INSTRUCTIONS:
- Generate a swing trade signal for 3-10 day horizon
- Entry, Stop Loss and Targets must be realistic based on current price
- Stop Loss should be 3-5% below entry for BUY signals
- Target 1 should be 5-8% above entry for BUY signals
- Target 2 should be 10-15% above entry for BUY signals
- For SELL signals reverse the above
- Score 0-100 based on conviction level
- Only give BUY if genuinely bullish with clear catalyst
- Only give SELL if genuinely bearish with clear reason
- Give HOLD if stock is range bound or unclear direction
- Give AVOID if stock has high risk or negative news

Respond ONLY with a valid JSON object. No explanation. No markdown. Just JSON:
{
  "signal": "BUY",
  "score": 75,
  "entry_price": 1350,
  "stop_loss": 1295,
  "target1": 1430,
  "target2": 1520,
  "horizon": "5-8 days",
  "news_sentiment": "POSITIVE",
  "reasoning": "One clear sentence explaining the signal",
  "why": ["reason 1", "reason 2", "reason 3"],
  "threats": ["risk 1", "risk 2"]
}`;

    const completion = await client.chat.completions.create({
      model: 'google/gemma-4-26b-a4b-it:free',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 300,
    });

    const responseText = completion.choices[0].message.content.trim();
    const cleanJson = responseText
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    return JSON.parse(cleanJson);

  } catch (err) {
    console.error(`AI signal generation failed for ${stockData.name}:`, err.message);
    return null;
  }
}

module.exports = { generateSignal };