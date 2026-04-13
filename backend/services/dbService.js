const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Test connection
pool.connect((err, client, release) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Database connected successfully');
    release();
  }
});

// Save a new signal
async function saveSignal(signal) {
  const query = `
    INSERT INTO signals 
    (symbol, name, signal_type, score, entry_price, stop_loss, 
     target1, target2, current_price, horizon, reasoning, 
     news_sentiment, batch_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
    RETURNING id
  `;
  const values = [
    signal.symbol,
    signal.name,
    signal.signal_type,
    signal.score,
    signal.entry_price,
    signal.stop_loss,
    signal.target1,
    signal.target2,
    signal.current_price,
    signal.horizon,
    signal.reasoning,
    signal.news_sentiment,
    signal.batch_id
  ];
  const result = await pool.query(query, values);
  return result.rows[0];
}

// Get all active signals
async function getActiveSignals(symbol = null) {
  let query = `SELECT * FROM signals WHERE status = 'ACTIVE'`;
  const values = [];
  if (symbol) {
    query += ` AND symbol = $1`;
    values.push(symbol);
  }
  query += ` ORDER BY created_at DESC`;
  const result = await pool.query(query, values);
  return result.rows;
}

// Get all closed signals
async function getClosedSignals() {
  const query = `
    SELECT * FROM signals 
    WHERE status != 'ACTIVE' 
    ORDER BY closed_at DESC
  `;
  const result = await pool.query(query);
  return result.rows;
}

// Close a signal when target or stop loss is hit
async function closeSignal(id, status, pnl) {
  const query = `
    UPDATE signals 
    SET status = $1, pnl_pct = $2, closed_at = NOW()
    WHERE id = $3
  `;
  await pool.query(query, [status, pnl, id]);
}

// Update price cache
async function updatePriceCache(symbol, priceData) {
  const query = `
    INSERT INTO price_cache (symbol, price, change_pct, volume, updated_at)
    VALUES ($1, $2, $3, $4, NOW())
    ON CONFLICT (symbol) 
    DO UPDATE SET price = $2, change_pct = $3, volume = $4, updated_at = NOW()
  `;
  await pool.query(query, [
    symbol,
    priceData.price,
    priceData.change,
    priceData.volume
  ]);
}

// Get price from cache
async function getPriceCache(symbol) {
  const query = `SELECT * FROM price_cache WHERE symbol = $1`;
  const result = await pool.query(query, [symbol]);
  return result.rows[0] || null;
}

// Save a scan batch record
async function saveBatch(batchId, stocksScanned, signalsGenerated) {
  const query = `
    INSERT INTO scan_batches (id, stocks_scanned, signals_generated)
    VALUES ($1, $2, $3)
  `;
  await pool.query(query, [batchId, stocksScanned, signalsGenerated]);
}

// Get all signals for history tab
async function getAllSignals() {
  const query = `SELECT * FROM signals ORDER BY created_at DESC LIMIT 500`;
  const result = await pool.query(query);
  return result.rows;
}

module.exports = {
  saveSignal,
  getActiveSignals,
  getClosedSignals,
  closeSignal,
  updatePriceCache,
  getPriceCache,
  saveBatch,
  getAllSignals
};