const axios = require('axios');

async function getPrice(symbol) {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}`;
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json',
      },
      params: {
        interval: '1m',
        range: '1d'
      },
      timeout: 10000
    });

    const result = data.chart.result[0];
    const meta = result.meta;

    return {
      symbol,
      price: meta.regularMarketPrice || 0,
      change: meta.regularMarketChangePercent || 0,
      volume: meta.regularMarketVolume || 0,
      high: meta.regularMarketDayHigh || 0,
      low: meta.regularMarketDayLow || 0,
      open: meta.regularMarketOpen || 0,
      prevClose: meta.previousClose || 0,
      high52w: meta.fiftyTwoWeekHigh || 0,
      low52w: meta.fiftyTwoWeekLow || 0,
    };

  } catch (err) {
    console.error(`Price fetch failed for ${symbol}:`, err.message);
    return null;
  }
}

// Fetch prices for multiple stocks with delay to avoid rate limiting
async function getPrices(symbols) {
  const results = {};
  for (const symbol of symbols) {
    const price = await getPrice(symbol);
    if (price) {
      results[symbol] = price;
    }
    // Wait 300ms between each request to avoid being blocked
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  return results;
}

module.exports = { getPrice, getPrices };