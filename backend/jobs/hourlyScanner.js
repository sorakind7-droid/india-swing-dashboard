const cron = require('node-cron');
const { generateSignal } = require('../services/aiService');
const { getPrices } = require('../services/priceService');
const db = require('../services/dbService');
const stocks = require('../data/stockUniverse');
const { getLatestHeadlines } = require('./newsScanner');

function isMarketOpen() {
  const now = new Date();
  const ist = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const day = ist.getDay();
  const hours = ist.getHours();
  const minutes = ist.getMinutes();
  const timeInMinutes = hours * 60 + minutes;

  // Monday to Friday only
  if (day === 0 || day === 6) return false;

  // 9:15 AM to 3:30 PM IST
  const marketOpen = 9 * 60 + 15;
  const marketClose = 15 * 60 + 30;

  return timeInMinutes >= marketOpen && timeInMinutes <= marketClose;
}

async function runHourlyScan(io) {
  console.log('Starting hourly AI scan...');

  const batchId = Date.now().toString();
  let signalsGenerated = 0;
  const newSignals = [];

  try {
    const headlines = getLatestHeadlines();
    console.log(`Using ${headlines.length} news headlines for analysis`);

    // Scan stocks in batches of 10 to avoid rate limiting
    for (let i = 0; i < stocks.length; i++) {
      const stock = stocks[i];

      try {
        // Get latest price from cache
        const priceData = await db.getPriceCache(stock.symbol);

        if (!priceData || !priceData.price) {
          console.log(`No price data for ${stock.symbol}, skipping`);
          continue;
        }

        const stockData = {
  ...stock,
  price: parseFloat(priceData.price) || 0,
  change: parseFloat(priceData.change_pct) || 0,
  volume: parseInt(priceData.volume) || 0,
  high: parseFloat(priceData.price) || 0,
  low: parseFloat(priceData.price) || 0,
  high52w: 0,
  low52w: 0,
};

        console.log(`Analyzing ${stock.name} (${i + 1}/${stocks.length})...`);

        const signal = await generateSignal(stockData, headlines);

        if (signal) {
          await db.saveSignal({
            symbol: stock.symbol,
            name: stock.name,
            signal_type: signal.signal,
            score: signal.score,
            entry_price: signal.entry_price,
            stop_loss: signal.stop_loss,
            target1: signal.target1,
            target2: signal.target2,
            current_price: priceData.price,
            horizon: signal.horizon,
            reasoning: signal.reasoning,
            news_sentiment: signal.news_sentiment,
            batch_id: batchId,
          });

          newSignals.push({
            ...signal,
            symbol: stock.symbol,
            name: stock.name,
            sector: stock.sector,
            cap: stock.cap,
            current_price: priceData.price,
            batch_id: batchId,
          });

          signalsGenerated++;
        }

        // Wait 1 second between each stock to avoid Groq rate limits
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (err) {
        console.error(`Failed to scan ${stock.symbol}:`, err.message);
      }
    }

    // Save batch record
    await db.saveBatch(batchId, stocks.length, signalsGenerated);

    // Push new signals to all connected frontends
    io.emit('newBatch', {
      batchId,
      signals: newSignals,
      timestamp: new Date().toISOString(),
    });

    console.log(`Hourly scan complete. ${signalsGenerated} signals generated.`);

  } catch (err) {
    console.error('Hourly scan failed:', err.message);
  }
}

function startHourlyScanner(io) {
  console.log('Hourly scanner started');

  // Run every hour during market hours
  cron.schedule('0 * * * *', async () => {
    if (isMarketOpen()) {
      await runHourlyScan(io);
    } else {
      console.log('Market is closed. Skipping hourly scan.');
    }
  });
}

// Export runHourlyScan so we can trigger it manually for testing
module.exports = { startHourlyScanner, runHourlyScan, isMarketOpen };