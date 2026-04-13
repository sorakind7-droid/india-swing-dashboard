const cron = require('node-cron');
const { getPrice } = require('../services/priceService');
const db = require('../services/dbService');
const stocks = require('../data/stockUniverse');

async function checkTargets(symbol, currentPrice, io) {
  try {
    const activeSignals = await db.getActiveSignals(symbol);

    for (const sig of activeSignals) {
      let newStatus = null;
      let pnl = null;

      if (sig.signal_type === 'BUY') {
        if (currentPrice >= sig.target2) {
          newStatus = 'CLOSED_T2';
          pnl = ((sig.target2 - sig.entry_price) / sig.entry_price * 100).toFixed(2);
        } else if (currentPrice >= sig.target1) {
          newStatus = 'CLOSED_T1';
          pnl = ((sig.target1 - sig.entry_price) / sig.entry_price * 100).toFixed(2);
        } else if (currentPrice <= sig.stop_loss) {
          newStatus = 'STOPPED';
          pnl = ((sig.stop_loss - sig.entry_price) / sig.entry_price * 100).toFixed(2);
        }
      }

      if (sig.signal_type === 'SELL') {
        if (currentPrice <= sig.target2) {
          newStatus = 'CLOSED_T2';
          pnl = ((sig.entry_price - sig.target2) / sig.entry_price * 100).toFixed(2);
        } else if (currentPrice <= sig.target1) {
          newStatus = 'CLOSED_T1';
          pnl = ((sig.entry_price - sig.target1) / sig.entry_price * 100).toFixed(2);
        } else if (currentPrice >= sig.stop_loss) {
          newStatus = 'STOPPED';
          pnl = ((sig.entry_price - sig.stop_loss) / sig.entry_price * 100).toFixed(2);
        }
      }

      if (newStatus) {
        await db.closeSignal(sig.id, newStatus, pnl);
        console.log(`Signal closed: ${symbol} - ${newStatus} - PnL: ${pnl}%`);
        io.emit('signalClosed', {
          id: sig.id,
          symbol,
          status: newStatus,
          pnl
        });
      }
    }
  } catch (err) {
    console.error(`Target check failed for ${symbol}:`, err.message);
  }
}

function startPriceWatcher(io) {
  console.log('Price watcher started');

  // Run every 30 seconds
  cron.schedule('*/30 * * * * *', async () => {
    const prices = {};

    for (const stock of stocks) {
      const priceData = await getPrice(stock.symbol);
      if (priceData) {
        prices[stock.symbol] = priceData;
        await db.updatePriceCache(stock.symbol, priceData);
        await checkTargets(stock.symbol, priceData.price, io);
      }
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    // Push all prices to frontend
    io.emit('priceUpdate', prices);
    console.log(`Prices updated for ${Object.keys(prices).length} stocks`);
  });
}

module.exports = { startPriceWatcher };