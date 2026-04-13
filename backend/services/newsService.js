const RssParser = require('rss-parser');
const parser = new RssParser({
  timeout: 10000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
  }
});

const RSS_FEEDS = [
  'https://www.moneycontrol.com/rss/latestnews.xml',
  'https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms',
];

async function getNewsHeadlines() {
  const headlines = [];

  for (const feedUrl of RSS_FEEDS) {
    try {
      const feed = await parser.parseURL(feedUrl);
      const items = feed.items.slice(0, 15).map(item => item.title);
      headlines.push(...items);
      console.log(`Fetched ${items.length} headlines from ${feedUrl}`);
    } catch (err) {
      console.error(`Failed to fetch feed ${feedUrl}:`, err.message);
    }
  }

  console.log(`Total headlines fetched: ${headlines.length}`);
  return headlines;
}

module.exports = { getNewsHeadlines };