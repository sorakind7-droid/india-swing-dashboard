const OpenAI = require('openai');
const RssParser = require('rss-parser');

const client = new OpenAI({
  baseURL: 'https://openrouter.ai/api/v1',
  apiKey: process.env.OPENROUTER_API_KEY,
});

const parser = new RssParser({ timeout: 8000, headers: { 'User-Agent': 'Mozilla/5.0' } });

async function fetchStockSpecificNews(stockData) {
  const results = [];
  const companyName = stockData.name.split(' ')[0];
  const symbol = stockData.symbol.replace('.NS', '');

  const feeds = [
    'https://www.moneycontrol.com/rss/latestnews.xml',
    'https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms',
  ];

  for (const feedUrl of feeds) {
    try {
      const feed = await parser.parseURL(feedUrl);
      const items = feed.items
        .filter(item =>
          item.title?.toLowerCase().includes(companyName.toLowerCase()) ||
          item.title?.toLowerCase().includes(symbol.toLowerCase()) ||
          item.title?.toLowerCase().includes(stockData.sector?.toLowerCase())
        )
        .slice(0, 5)
        .map(item => ({
          title: item.title,
          url: item.link || item.guid || feedUrl,
          source: feed.title || feedUrl,
          date: item.pubDate || 'Recent',
        }));
      results.push(...items);
    } catch (err) {}
  }

  if (results.length < 3) {
    try {
      const feed = await parser.parseURL('https://www.moneycontrol.com/rss/latestnews.xml');
      const general = feed.items
        .filter(item =>
          item.title?.toLowerCase().includes(stockData.sector?.toLowerCase()) ||
          item.title?.toLowerCase().includes('nifty') ||
          item.title?.toLowerCase().includes('market') ||
          item.title?.toLowerCase().includes('rbi')
        )
        .slice(0, 5)
        .map(item => ({
          title: item.title,
          url: item.link || item.guid || '#',
          source: 'MoneyControl',
          date: item.pubDate || 'Recent',
        }));
      results.push(...general);
    } catch (err) {}
  }

  return results.slice(0, 10);
}

async function getDeepAnalysis(stockData, generalHeadlines) {
  try {
    const stockNews = await fetchStockSpecificNews(stockData);
    const newsContext = stockNews.length > 0
      ? stockNews.map((n, i) => `${i + 1}. ${n.title} [${n.source}]`).join('\n')
      : generalHeadlines.slice(0, 8).map((h, i) => `${i + 1}. ${h}`).join('\n');

    const symbolClean = stockData.symbol.replace('.NS', '');

    const prompt = `You are an Indian equity research analyst. Analyze ${stockData.name} (${stockData.symbol}, ${stockData.sector}, ${stockData.cap}).
Price: Rs.${stockData.price} | 52W High: Rs.${stockData.high52w} | 52W Low: Rs.${stockData.low52w}
News: ${newsContext}

Return ONLY a valid JSON object. No markdown. No extra text. Keep all string values under 15 words:
{"managementScore":72,"managementGrade":"B+","managementParameters":[{"param":"Promoter Holding","score":80,"comment":"specific comment"},{"param":"Pledge %","score":90,"comment":"specific comment"},{"param":"Audit Quality","score":75,"comment":"specific comment"},{"param":"Governance History","score":70,"comment":"specific comment"},{"param":"Guidance Accuracy","score":65,"comment":"specific comment"},{"param":"Capex Execution","score":72,"comment":"specific comment"},{"param":"ROE Trend","score":68,"comment":"specific comment"},{"param":"Mgmt Salary Ratio","score":60,"comment":"specific comment"}],"concallInsights":{"lastQuarter":"Q3 FY26","revenueGuidance":"specific guidance","capacityExpansion":"specific expansion","profitTargets":"specific targets","newVentures":"specific ventures","managementTone":"POSITIVE","keyQuotes":["quote 1","quote 2"],"concallUrl":"https://www.screener.in/company/${symbolClean}/","screenerUrl":"https://www.screener.in/company/${symbolClean}/"},"macroAnalysis":{"globalOutlook":"global macro impact","indianMacro":"Indian macro impact","sectorMacro":"sector macro driver","usdInr":"rupee impact","crudeImpact":"crude impact","macroScore":68,"macroVerdict":"NEUTRAL-POSITIVE"},"sectorAnalysis":{"sectorOutlook":"BULLISH","sectorScore":78,"globalSectorTrend":"global trend","indianSectorTrend":"India trend","competitivePosition":"competitive position","sectorRisks":["risk 1","risk 2"],"sectorOpportunities":["opportunity 1","opportunity 2"]},"swot":{"strengths":[{"point":"specific strength with data","intensity":9,"impact":"HIGH"},{"point":"second strength","intensity":8,"impact":"HIGH"},{"point":"third strength","intensity":7,"impact":"MEDIUM"}],"weaknesses":[{"point":"specific weakness","intensity":6,"impact":"MEDIUM"},{"point":"second weakness","intensity":7,"impact":"HIGH"}],"opportunities":[{"point":"specific opportunity","intensity":9,"impact":"HIGH"},{"point":"second opportunity","intensity":6,"impact":"MEDIUM"}],"threats":[{"point":"specific threat","intensity":7,"impact":"HIGH"},{"point":"second threat","intensity":5,"impact":"LOW"}]},"traderChecklists":{"druckenmiller":{"verdict":"BUY","conviction":8,"checklist":[{"item":"Macro tailwind aligned","pass":true,"detail":"specific detail"},{"item":"Earnings momentum positive","pass":true,"detail":"specific detail"},{"item":"Sector in uptrend","pass":true,"detail":"specific detail"},{"item":"Management credibility high","pass":true,"detail":"specific detail"},{"item":"Risk/Reward minimum 3:1","pass":false,"detail":"specific detail"}],"summary":"Two sentence Druckenmiller assessment"},"ptj":{"verdict":"BUY","conviction":7,"checklist":[{"item":"Asymmetric risk/reward present","pass":true,"detail":"specific detail"},{"item":"Clear catalyst identified","pass":true,"detail":"specific detail"},{"item":"Stop loss technically defined","pass":true,"detail":"specific detail"},{"item":"Position sizing appropriate","pass":true,"detail":"specific detail"},{"item":"Market environment supportive","pass":false,"detail":"specific detail"}],"summary":"Two sentence PTJ assessment"},"livermore":{"verdict":"HOLD","conviction":6,"checklist":[{"item":"Stock in leading sector","pass":true,"detail":"specific detail"},{"item":"Breaking out of base","pass":true,"detail":"specific detail"},{"item":"Volume confirming move","pass":false,"detail":"specific detail"},{"item":"Not extended from base","pass":true,"detail":"specific detail"},{"item":"Nifty trend aligned","pass":true,"detail":"specific detail"}],"summary":"Two sentence Livermore assessment"},"soros":{"verdict":"BUY","conviction":7,"checklist":[{"item":"Reflexivity cycle identified","pass":true,"detail":"specific detail"},{"item":"Market mispricing present","pass":true,"detail":"specific detail"},{"item":"Macro inflection point","pass":false,"detail":"specific detail"},{"item":"Sentiment at extreme","pass":true,"detail":"specific detail"},{"item":"Policy tailwind identified","pass":true,"detail":"specific detail"}],"summary":"Two sentence Soros assessment"},"raschke":{"verdict":"BUY","conviction":8,"checklist":[{"item":"Mean reversion setup present","pass":true,"detail":"specific detail"},{"item":"Not overextended from 20-day EMA","pass":true,"detail":"specific detail"},{"item":"Momentum indicator positive","pass":true,"detail":"specific detail"},{"item":"Clean risk point identified","pass":true,"detail":"specific detail"},{"item":"Pattern confirmed multiple timeframes","pass":false,"detail":"specific detail"}],"summary":"Two sentence Raschke assessment"}},"legalCases":{"hasLitigation":false,"cases":[],"litigationRisk":"LOW","summary":"legal assessment","sources":[{"title":"BSE Filings","url":"https://www.bseindia.com/corporates/ann.html"},{"title":"NSE Announcements","url":"https://www.nseindia.com/companies-listing/corporate-filings-announcements"}]},"newsItems":[{"title":"news 1","url":"https://moneycontrol.com","source":"MoneyControl","sentiment":"POSITIVE"},{"title":"news 2","url":"https://economictimes.com","source":"Economic Times","sentiment":"NEUTRAL"}]}`;

    const completion = await client.chat.completions.create({
      model: 'google/gemma-4-26b-a4b-it:free',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 4000,
    });

    let responseText = '';
    if (completion.choices && completion.choices[0]) {
      responseText = completion.choices[0].message?.content || '';
    }

    console.log('Response preview:', responseText.slice(0, 150));

    const cleanJson = responseText
      .replace(/```json/g, '')
      .replace(/```/g, '')
      .trim();

    const analysis = JSON.parse(cleanJson);

    if (stockNews.length > 0) {
      analysis.newsItems = stockNews.map(n => ({
        title: n.title,
        url: n.url,
        source: n.source,
        sentiment: 'NEUTRAL',
      }));
    }

    return analysis;

  } catch (err) {
    console.error(`Deep analysis failed for ${stockData.name}:`, err.message);
    return null;
  }
}

module.exports = { getDeepAnalysis };
