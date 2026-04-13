require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());

// Import services
const db = require('./services/dbService');

// Import jobs
const { startPriceWatcher } = require('./jobs/priceWatcher');
const { startNewsScanner } = require('./jobs/newsScanner');
const { startHourlyScanner, runHourlyScan, isMarketOpen } = require('./jobs/hourlyScanner');

// ── ROUTES ──────────────────────────────────────────────────────────

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'India Swing Dashboard Backend Running' });
});

// Get all active signals
app.get('/api/signals/active', async (req, res) => {
  try {
    const signals = await db.getActiveSignals();
    res.json(signals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all closed signals
app.get('/api/signals/closed', async (req, res) => {
  try {
    const signals = await db.getClosedSignals();
    res.json(signals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all signals history
app.get('/api/signals/all', async (req, res) => {
  try {
    const signals = await db.getAllSignals();
    res.json(signals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Manually trigger a scan (for testing)
app.post('/api/scan/trigger', async (req, res) => {
  try {
    res.json({ message: 'Scan started' });
    await runHourlyScan(io);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Get deep analysis for a single stock
app.get('/api/analysis/:symbol', async (req, res) => {
  try {
    const { symbol } = req.params;
    const { getDeepAnalysis } = require('./services/deepAnalysisService');
    const { getLatestHeadlines } = require('./jobs/newsScanner');
    const stocks = require('./data/stockUniverse');

    // Find stock info
    const stock = stocks.find(s => s.symbol === symbol);
    if (!stock) return res.status(404).json({ error: 'Stock not found' });

    // Get price from cache
    const priceData = await db.getPriceCache(symbol);

    const stockData = {
      ...stock,
      price: parseFloat(priceData?.price) || 0,
      change: parseFloat(priceData?.change_pct) || 0,
      high52w: 0,
      low52w: 0,
    };

    const headlines = getLatestHeadlines();
    const analysis = await getDeepAnalysis(stockData, headlines);

    if (!analysis) {
      return res.status(500).json({ error: 'Analysis generation failed' });
    }

    res.json(analysis);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// Get market status
app.get('/api/market/status', (req, res) => {
  res.json({ isOpen: isMarketOpen() });
});
// Get latest news headlines
app.get('/api/news', (req, res) => {
  const { getLatestHeadlines } = require('./jobs/newsScanner');
  const headlines = getLatestHeadlines();
  const formatted = headlines.map((title, i) => ({
    title,
    source: i < 15 ? "MoneyControl" : "Economic Times",
    time: "Latest"
  }));
  res.json(formatted);
});
// ── SOCKET.IO ────────────────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log('Frontend connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Frontend disconnected:', socket.id);
  });
});

// ── START JOBS ───────────────────────────────────────────────────────

startNewsScanner();
startPriceWatcher(io);
startHourlyScanner(io);

// ── START SERVER ─────────────────────────────────────────────────────

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}`);
  console.log(`Active signals: http://localhost:${PORT}/api/signals/active`);
  console.log(`Trigger scan: POST http://localhost:${PORT}/api/scan/trigger`);
});