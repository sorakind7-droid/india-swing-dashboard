const cron = require('node-cron');
const { getNewsHeadlines } = require('../services/newsService');

let latestHeadlines = [];

async function fetchLatestNews() {
  try {
    console.log('Fetching latest news headlines...');
    latestHeadlines = await getNewsHeadlines();
    console.log(`News updated: ${latestHeadlines.length} headlines fetched`);
  } catch (err) {
    console.error('News fetch failed:', err.message);
  }
}

function startNewsScanner() {
  console.log('News scanner started');

  // Fetch news immediately when server starts
  fetchLatestNews();

  // Then fetch every 30 minutes
  cron.schedule('*/30 * * * *', async () => {
    await fetchLatestNews();
  });
}

function getLatestHeadlines() {
  return latestHeadlines;
}

module.exports = { startNewsScanner, getLatestHeadlines };