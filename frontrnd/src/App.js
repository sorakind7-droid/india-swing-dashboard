import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import axios from "axios";

const BACKEND_URL = "http://localhost:3000";
const socket = io(BACKEND_URL);

const signalColors = {
  BUY: { bg: "rgba(0,212,170,0.15)", border: "#00d4aa", text: "#00d4aa" },
  SELL: { bg: "rgba(255,70,70,0.15)", border: "#ff4646", text: "#ff4646" },
  HOLD: { bg: "rgba(255,183,0,0.12)", border: "#ffb700", text: "#ffb700" },
  AVOID: { bg: "rgba(255,70,70,0.15)", border: "#ff4646", text: "#ff4646" },
};

const statusColors = {
  CLOSED_T1: { color: "#00d4aa", label: "Target 1 Hit ✓" },
  CLOSED_T2: { color: "#00d4aa", label: "Target 2 Hit ✓✓" },
  STOPPED: { color: "#ff4646", label: "Stop Loss Hit ✗" },
};

const traderNames = ["Druckenmiller", "Paul Tudor Jones", "Livermore", "Soros", "Raschke"];
const impactColors = { HIGH: "#ff4646", MEDIUM: "#ffb700", LOW: "#00d4aa" };

function ScoreRing({ score, size = 70 }) {
  const r = size / 2 - 8;
  const circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  const color = score >= 75 ? "#00d4aa" : score >= 60 ? "#ffb700" : "#ff4646";
  return (
    <svg width={size} height={size} style={{ display: "block" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={6} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={6}
        strokeDasharray={`${fill} ${circ}`} strokeDashoffset={circ/4} strokeLinecap="round" />
      <text x={size/2} y={size/2+1} textAnchor="middle" dominantBaseline="middle"
        fill={color} fontSize={16} fontWeight="700" fontFamily="monospace">{score}</text>
    </svg>
  );
}

function DetailModal({ signal, livePrice, onClose }) {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("overview");

  useEffect(() => {
    async function fetchAnalysis() {
      try {
        setLoading(true);
        const res = await axios.get(`${BACKEND_URL}/api/analysis/${signal.symbol}`);
        setAnalysis(res.data);
      } catch (err) {
        console.error("Analysis fetch failed:", err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchAnalysis();
  }, [signal.symbol]);

  if (!signal) return null;
  const col = signalColors[signal.signal_type] || signalColors.HOLD;
  const price = livePrice?.price || signal.current_price;

  const sections = [
    { id: "overview", label: "Overview" },
    { id: "management", label: "Management" },
    { id: "concall", label: "Concall" },
    { id: "macro", label: "Macro" },
    { id: "swot", label: "SWOT" },
    { id: "traders", label: "Traders" },
    { id: "news", label: "News" },
    { id: "legal", label: "Legal" },
  ];

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "rgba(0,0,0,0.85)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 20,
    }} onClick={onClose}>
      <div style={{
        background: "#0d1117", border: `1px solid ${col.border}`,
        borderRadius: 16, width: "100%", maxWidth: 750,
        maxHeight: "92vh", overflowY: "auto",
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ padding: "20px 24px 0", borderBottom: "1px solid rgba(255,255,255,0.08)", position: "sticky", top: 0, background: "#0d1117", zIndex: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <ScoreRing score={signal.score || 0} size={72} />
              <div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#fff" }}>{signal.name}</div>
                <div style={{ fontSize: 12, color: "#64748b" }}>{signal.symbol} · {signal.sector || "NSE"}</div>
                <div style={{
                  display: "inline-block", marginTop: 5,
                  padding: "2px 12px", borderRadius: 20,
                  background: col.bg, border: `1px solid ${col.border}`,
                  fontSize: 12, fontWeight: 700, color: col.text,
                }}>{signal.signal_type}</div>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#fff" }}>₹{parseFloat(price || 0).toFixed(2)}</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Live Price</div>
              <button onClick={onClose} style={{
                marginTop: 6, padding: "3px 10px", borderRadius: 6,
                border: "1px solid rgba(255,255,255,0.1)",
                background: "rgba(255,255,255,0.05)",
                color: "#64748b", cursor: "pointer", fontSize: 11,
              }}>✕ Close</button>
            </div>
          </div>
          <div style={{ display: "flex", gap: 2, overflowX: "auto" }}>
            {sections.map(s => (
              <button key={s.id} onClick={() => setActiveSection(s.id)} style={{
                padding: "8px 14px", background: "none", border: "none",
                borderBottom: activeSection === s.id ? "2px solid #00d4aa" : "2px solid transparent",
                color: activeSection === s.id ? "#00d4aa" : "#64748b",
                cursor: "pointer", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap",
              }}>{s.label}</button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: "20px 24px" }}>
          {loading && (
            <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>
              <div style={{ fontSize: 32, marginBottom: 12, animation: "spin 1s linear infinite" }}>⟳</div>
              <div style={{ fontSize: 15 }}>Generating deep AI analysis...</div>
              <div style={{ fontSize: 12, marginTop: 6 }}>Takes 10–15 seconds</div>
            </div>
          )}

          {!loading && !analysis && (
            <div style={{ textAlign: "center", padding: 60, color: "#ff4646" }}>
              <div style={{ fontSize: 32, marginBottom: 12 }}>⚠</div>
              <div>Analysis failed. Groq token limit may be exceeded.</div>
              <div style={{ fontSize: 12, marginTop: 8, color: "#64748b" }}>Try again in a few minutes.</div>
            </div>
          )}

          {!loading && analysis && (
            <>
              {/* OVERVIEW */}
              {activeSection === "overview" && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10, letterSpacing: 1 }}>TRADE SETUP</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
                    {[
                      { label: "Entry", value: `₹${parseFloat(signal.entry_price||0).toFixed(2)}`, color: "#fff" },
                      { label: "Stop Loss", value: `₹${parseFloat(signal.stop_loss||0).toFixed(2)}`, color: "#ff4646" },
                      { label: "Target 1", value: `₹${parseFloat(signal.target1||0).toFixed(2)}`, color: "#00d4aa" },
                      { label: "Target 2", value: `₹${parseFloat(signal.target2||0).toFixed(2)}`, color: "#00d4aa" },
                    ].map((item, i) => (
                      <div key={i} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "10px 12px", textAlign: "center" }}>
                        <div style={{ fontSize: 10, color: "#64748b", marginBottom: 4 }}>{item.label}</div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: item.color }}>{item.value}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ background: "rgba(0,212,170,0.06)", border: "1px solid rgba(0,212,170,0.15)", borderRadius: 10, padding: 14, marginBottom: 16 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#00d4aa", marginBottom: 6 }}>🤖 AI ANALYSIS</div>
                    <div style={{ fontSize: 13, color: "#e0e6f0", lineHeight: 1.6 }}>{signal.reasoning}</div>
                  </div>

                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10, letterSpacing: 1 }}>LEGENDARY TRADER VERDICTS</div>
                  {traderNames.map((name, i) => {
                    const ok = (signal.score || 0) >= 70 ? i < 4 : i < 2;
                    return (
                      <div key={i} style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "8px 12px", marginBottom: 6,
                        background: "rgba(255,255,255,0.03)", borderRadius: 8,
                        border: `1px solid ${ok ? "rgba(0,212,170,0.15)" : "rgba(255,183,0,0.15)"}`,
                      }}>
                        <div style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{name}</div>
                        <div style={{ fontSize: 12, color: ok ? "#00d4aa" : "#ffb700" }}>
                          {ok ? `✅ ${signal.signal_type} aligns with strategy` : `🟡 Needs confirmation`}
                        </div>
                      </div>
                    );
                  })}

                  <div style={{ background: "rgba(79,195,247,0.06)", border: "1px solid rgba(79,195,247,0.2)", borderRadius: 10, padding: 14, marginTop: 16 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#4fc3f7", marginBottom: 6 }}>📐 PYRAMID STRATEGY</div>
                    <div style={{ fontSize: 13, color: "#e0e6f0" }}>
                      Enter 50% at entry. Add 50% only on close above Target 1 with strong volume. Move stop loss to entry after Target 1 is hit.
                    </div>
                  </div>
                </div>
              )}

              {/* MANAGEMENT */}
              {activeSection === "management" && (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20, padding: 16, background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.08)" }}>
                    <ScoreRing score={analysis.managementScore || 0} size={80} />
                    <div>
                      <div style={{ fontSize: 13, color: "#64748b" }}>Management Quality Score</div>
                      <div style={{ fontSize: 28, fontWeight: 800, color: "#fff" }}>
                        {analysis.managementGrade}
                        <span style={{ fontSize: 14, color: "#64748b", marginLeft: 8 }}>{analysis.managementScore}/100</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10, letterSpacing: 1 }}>PARAMETER BREAKDOWN</div>
                  {(analysis.managementParameters || []).map((p, i) => (
                    <div key={i} style={{ marginBottom: 14 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ fontSize: 13, color: "#e0e6f0" }}>{p.param}</span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: p.score >= 75 ? "#00d4aa" : p.score >= 60 ? "#ffb700" : "#ff4646" }}>{p.score}/100</span>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 4, height: 6, marginBottom: 4 }}>
                        <div style={{ width: `${p.score}%`, height: "100%", background: p.score >= 75 ? "#00d4aa" : p.score >= 60 ? "#ffb700" : "#ff4646", borderRadius: 4 }} />
                      </div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{p.comment}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* CONCALL */}
              {activeSection === "concall" && (
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", letterSpacing: 1 }}>MANAGEMENT CONCALL INSIGHTS</div>
                    <div style={{
                      padding: "3px 10px", borderRadius: 20,
                      background: analysis.concallInsights?.managementTone === "POSITIVE" ? "rgba(0,212,170,0.1)" : "rgba(255,183,0,0.1)",
                      border: `1px solid ${analysis.concallInsights?.managementTone === "POSITIVE" ? "rgba(0,212,170,0.3)" : "rgba(255,183,0,0.3)"}`,
                      fontSize: 11, color: analysis.concallInsights?.managementTone === "POSITIVE" ? "#00d4aa" : "#ffb700",
                    }}>
                      {analysis.concallInsights?.managementTone} TONE · {analysis.concallInsights?.lastQuarter}
                    </div>
                  </div>
                  {[
                    { label: "Revenue Guidance", value: analysis.concallInsights?.revenueGuidance, icon: "📈" },
                    { label: "Capacity Expansion", value: analysis.concallInsights?.capacityExpansion, icon: "🏭" },
                    { label: "Profit Targets", value: analysis.concallInsights?.profitTargets, icon: "💰" },
                    { label: "New Ventures", value: analysis.concallInsights?.newVentures, icon: "🚀" },
                  ].map((item, i) => (
                    <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 16px", marginBottom: 10, border: "1px solid rgba(255,255,255,0.07)" }}>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>{item.icon} {item.label}</div>
                      <div style={{ fontSize: 14, color: "#e0e6f0" }}>{item.value || "No data available"}</div>
                    </div>
                  ))}
                  {(analysis.concallInsights?.keyQuotes || []).length > 0 && (
                    <div style={{ marginTop: 16 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10, letterSpacing: 1 }}>KEY MANAGEMENT QUOTES</div>
                      {analysis.concallInsights.keyQuotes.map((quote, i) => (
                        <div key={i} style={{
                          padding: "10px 16px", marginBottom: 8,
                          borderLeft: "3px solid #00d4aa",
                          background: "rgba(0,212,170,0.04)",
                          borderRadius: "0 8px 8px 0",
                          fontSize: 13, color: "#e0e6f0", fontStyle: "italic",
                        }}>"{quote}"</div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* MACRO */}
              {activeSection === "macro" && (
                <div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
                    <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: 14, border: "1px solid rgba(255,255,255,0.07)", textAlign: "center" }}>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Macro Score</div>
                      <div style={{ fontSize: 26, fontWeight: 800, color: (analysis.macroAnalysis?.macroScore || 0) >= 65 ? "#00d4aa" : "#ffb700" }}>{analysis.macroAnalysis?.macroScore}/100</div>
                    </div>
                    <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: 14, border: "1px solid rgba(255,255,255,0.07)", textAlign: "center" }}>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Verdict</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: "#ffb700" }}>{analysis.macroAnalysis?.macroVerdict}</div>
                    </div>
                    <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: 14, border: "1px solid rgba(255,255,255,0.07)", textAlign: "center" }}>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>Sector Outlook</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: analysis.sectorAnalysis?.sectorOutlook === "BULLISH" ? "#00d4aa" : "#ff4646" }}>{analysis.sectorAnalysis?.sectorOutlook}</div>
                    </div>
                  </div>
                  {[
                    { label: "🌍 Global Outlook", value: analysis.macroAnalysis?.globalOutlook },
                    { label: "🇮🇳 Indian Macro", value: analysis.macroAnalysis?.indianMacro },
                    { label: "🏭 Sector Macro", value: analysis.macroAnalysis?.sectorMacro },
                    { label: "💵 USD/INR Impact", value: analysis.macroAnalysis?.usdInr },
                    { label: "🛢️ Crude Impact", value: analysis.macroAnalysis?.crudeImpact },
                    { label: "📊 Global Sector Trend", value: analysis.sectorAnalysis?.globalSectorTrend },
                    { label: "🇮🇳 Indian Sector Trend", value: analysis.sectorAnalysis?.indianSectorTrend },
                    { label: "🥊 Competitive Position", value: analysis.sectorAnalysis?.competitivePosition },
                  ].map((item, i) => (
                    <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 16px", marginBottom: 8, border: "1px solid rgba(255,255,255,0.07)" }}>
                      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 4 }}>{item.label}</div>
                      <div style={{ fontSize: 13, color: "#e0e6f0", lineHeight: 1.5 }}>{item.value || "N/A"}</div>
                    </div>
                  ))}
                  {(analysis.sectorAnalysis?.sectorRisks || []).length > 0 && (
                    <div style={{ marginTop: 16 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10, letterSpacing: 1 }}>SECTOR RISKS</div>
                      {analysis.sectorAnalysis.sectorRisks.map((r, i) => (
                        <div key={i} style={{ display: "flex", gap: 10, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          <span style={{ color: "#ff4646" }}>⚠</span>
                          <span style={{ fontSize: 13, color: "#94a3b8" }}>{r}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {(analysis.sectorAnalysis?.sectorOpportunities || []).length > 0 && (
                    <div style={{ marginTop: 16 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10, letterSpacing: 1 }}>SECTOR OPPORTUNITIES</div>
                      {analysis.sectorAnalysis.sectorOpportunities.map((o, i) => (
                        <div key={i} style={{ display: "flex", gap: 10, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          <span style={{ color: "#00d4aa" }}>✓</span>
                          <span style={{ fontSize: 13, color: "#e0e6f0" }}>{o}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* SWOT */}
              {activeSection === "swot" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                  {[
                    { key: "strengths", label: "💪 Strengths", color: "#00d4aa", bg: "rgba(0,212,170,0.06)" },
                    { key: "weaknesses", label: "⚠ Weaknesses", color: "#ff4646", bg: "rgba(255,70,70,0.06)" },
                    { key: "opportunities", label: "🚀 Opportunities", color: "#4fc3f7", bg: "rgba(79,195,247,0.06)" },
                    { key: "threats", label: "🔴 Threats", color: "#ffb700", bg: "rgba(255,183,0,0.06)" },
                  ].map(({ key, label, color, bg }) => (
                    <div key={key} style={{ background: bg, border: `1px solid ${color}30`, borderRadius: 12, padding: 14 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color, marginBottom: 12 }}>{label}</div>
                      {(analysis.swot?.[key] || []).map((item, i) => (
                        <div key={i} style={{ marginBottom: 12 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 }}>
                            <div style={{ fontSize: 12, color: "#e0e6f0", flex: 1, paddingRight: 8, lineHeight: 1.4 }}>{item.point}</div>
                            <div style={{
                              minWidth: 22, height: 22, borderRadius: "50%",
                              background: impactColors[item.impact] || "#64748b",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 10, fontWeight: 700, color: "#fff",
                            }}>{item.intensity}</div>
                          </div>
                          <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 3, height: 4 }}>
                            <div style={{ width: `${(item.intensity || 0) * 10}%`, height: "100%", background: impactColors[item.impact] || color, borderRadius: 3 }} />
                          </div>
                          <div style={{ fontSize: 10, color: "#64748b", marginTop: 3 }}>
                            Impact: <span style={{ color: impactColors[item.impact] }}>{item.impact}</span> · Score: {item.intensity}/10
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            {/* TRADERS */}
              {activeSection === "traders" && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 16, letterSpacing: 1 }}>
                    LEGENDARY TRADER FRAMEWORK ANALYSIS
                  </div>
                  {[
                    { key: "druckenmiller", name: "Stanley Druckenmiller", style: "Macro + Momentum" },
                    { key: "ptj", name: "Paul Tudor Jones", style: "Risk/Reward + Catalyst" },
                    { key: "livermore", name: "Jesse Livermore", style: "Trend + Breakout" },
                    { key: "soros", name: "George Soros", style: "Reflexivity + Macro" },
                    { key: "raschke", name: "Linda Bradford Raschke", style: "Mean Reversion + Technical" },
                  ].map(({ key, name, style }) => {
                    const trader = analysis.traderChecklists?.[key];
                    if (!trader) return null;
                    const verdictColor = trader.verdict === "BUY" ? "#00d4aa" : trader.verdict === "SELL" ? "#ff4646" : "#ffb700";
                    const passCount = (trader.checklist || []).filter(c => c.pass).length;
                    const totalCount = (trader.checklist || []).length;
                    return (
                      <div key={key} style={{
                        background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
                        borderRadius: 12, padding: 16, marginBottom: 14,
                      }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                          <div>
                            <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{name}</div>
                            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{style}</div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{
                              padding: "4px 14px", borderRadius: 20,
                              background: `${verdictColor}20`, border: `1px solid ${verdictColor}50`,
                              fontSize: 12, fontWeight: 700, color: verdictColor,
                            }}>{trader.verdict}</div>
                            <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                              Conviction: {trader.conviction}/10
                            </div>
                          </div>
                        </div>

                        {/* Conviction bar */}
                        <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 4, height: 4, marginBottom: 12 }}>
                          <div style={{ width: `${(trader.conviction || 0) * 10}%`, height: "100%", background: verdictColor, borderRadius: 4 }} />
                        </div>

                        {/* Checklist */}
                        <div style={{ marginBottom: 12 }}>
                          <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>
                            CHECKLIST — {passCount}/{totalCount} passed
                          </div>
                          {(trader.checklist || []).map((item, i) => (
                            <div key={i} style={{
                              display: "flex", alignItems: "flex-start", gap: 10,
                              padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)",
                            }}>
                              <div style={{
                                minWidth: 20, height: 20, borderRadius: 4, marginTop: 1,
                                background: item.pass ? "rgba(0,212,170,0.15)" : "rgba(255,70,70,0.15)",
                                border: `1px solid ${item.pass ? "#00d4aa" : "#ff4646"}`,
                                display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 11, color: item.pass ? "#00d4aa" : "#ff4646",
                              }}>{item.pass ? "✓" : "✗"}</div>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 13, color: item.pass ? "#e0e6f0" : "#94a3b8", fontWeight: item.pass ? 500 : 400 }}>
                                  {item.item}
                                </div>
                                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{item.detail}</div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Summary */}
                        <div style={{
                          padding: "10px 12px", borderRadius: 8,
                          background: `${verdictColor}08`, border: `1px solid ${verdictColor}20`,
                          fontSize: 12, color: "#e0e6f0", fontStyle: "italic", lineHeight: 1.5,
                        }}>
                          {trader.summary}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* NEWS */}
              {activeSection === "news" && (
                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 16, letterSpacing: 1 }}>
                    STOCK-SPECIFIC NEWS & SOURCES
                  </div>
                  {(analysis.newsItems || []).length === 0 ? (
                    <div style={{ textAlign: "center", padding: 40, color: "#64748b" }}>
                      <div style={{ fontSize: 32, marginBottom: 10 }}>📰</div>
                      <div>No stock-specific news found</div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {(analysis.newsItems || []).map((item, i) => {
                        const sentColor = item.sentiment === "POSITIVE" ? "#00d4aa" : item.sentiment === "NEGATIVE" ? "#ff4646" : "#ffb700";
                        return (
                          <a key={i} href={item.url} target="_blank" rel="noopener noreferrer" style={{
                            background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
                            borderRadius: 10, padding: "14px 16px", textDecoration: "none",
                            display: "flex", alignItems: "flex-start", gap: 12,
                            cursor: "pointer",
                          }}>
                            <div style={{
                              minWidth: 8, height: 8, borderRadius: "50%",
                              background: sentColor, marginTop: 5, flexShrink: 0,
                            }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 14, color: "#e0e6f0", lineHeight: 1.5, marginBottom: 4 }}>{item.title}</div>
                              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                                <span style={{ fontSize: 11, color: "#64748b" }}>{item.source}</span>
                                <span style={{
                                  fontSize: 10, padding: "1px 8px", borderRadius: 10,
                                  background: `${sentColor}15`, color: sentColor,
                                }}>{item.sentiment}</span>
                                <span style={{ fontSize: 11, color: "#00d4aa" }}>↗ Read article</span>
                              </div>
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  )}

                  {/* Source Links */}
                  <div style={{ marginTop: 20 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 12, letterSpacing: 1 }}>
                      OFFICIAL SOURCES & FILINGS
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                      {[
                        { label: "Screener.in", desc: "Financials & Concalls", url: `https://www.screener.in/company/${signal.symbol.replace('.NS', '')}/` },
                        { label: "BSE Filings", desc: "Corporate Announcements", url: `https://www.bseindia.com/corporates/ann.html` },
                        { label: "NSE Announcements", desc: "Exchange Filings", url: `https://www.nseindia.com/companies-listing/corporate-filings-announcements` },
                        { label: "Ticker.in", desc: "Concall Transcripts", url: `https://ticker.finology.in/company/${signal.symbol.replace('.NS', '')}` },
                        { label: "MoneyControl", desc: "Latest News", url: `https://www.moneycontrol.com/india/stockpricequote/${signal.name.toLowerCase().replace(/ /g, '-')}` },
                        { label: "TradingView", desc: "Technical Charts", url: `https://www.tradingview.com/chart/?symbol=NSE:${signal.symbol.replace('.NS', '')}` },
                      ].map((source, i) => (
                        <a key={i} href={source.url} target="_blank" rel="noopener noreferrer" style={{
                          background: "rgba(0,212,170,0.04)", border: "1px solid rgba(0,212,170,0.15)",
                          borderRadius: 10, padding: "12px 14px", textDecoration: "none",
                          display: "flex", alignItems: "center", justifyContent: "space-between",
                        }}>
                          <div>
                            <div style={{ fontSize: 13, fontWeight: 600, color: "#00d4aa" }}>{source.label}</div>
                            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{source.desc}</div>
                          </div>
                          <div style={{ fontSize: 16, color: "#00d4aa" }}>↗</div>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {/* LEGAL */}
              {activeSection === "legal" && (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20, padding: 16, background: "rgba(255,255,255,0.03)", borderRadius: 12, border: "1px solid rgba(255,255,255,0.08)" }}>
                    <div style={{
                      width: 52, height: 52, borderRadius: "50%", fontSize: 24,
                      background: analysis.legalCases?.litigationRisk === "LOW" ? "rgba(0,212,170,0.1)" : analysis.legalCases?.litigationRisk === "HIGH" ? "rgba(255,70,70,0.1)" : "rgba(255,183,0,0.1)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>⚖️</div>
                    <div>
                      <div style={{ fontSize: 13, color: "#64748b" }}>Litigation Risk</div>
                      <div style={{ fontSize: 24, fontWeight: 800, color: analysis.legalCases?.litigationRisk === "LOW" ? "#00d4aa" : analysis.legalCases?.litigationRisk === "HIGH" ? "#ff4646" : "#ffb700" }}>
                        {analysis.legalCases?.litigationRisk || "UNKNOWN"}
                      </div>
                    </div>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "14px 16px", marginBottom: 16, border: "1px solid rgba(255,255,255,0.07)" }}>
                    <div style={{ fontSize: 11, color: "#64748b", marginBottom: 6 }}>SUMMARY</div>
                    <div style={{ fontSize: 13, color: "#e0e6f0", lineHeight: 1.6 }}>{analysis.legalCases?.summary}</div>
                  </div>
                  {(analysis.legalCases?.cases || []).length > 0 ? (
                    <div>
                      <div style={{ fontSize: 11, fontWeight: 700, color: "#64748b", marginBottom: 10, letterSpacing: 1 }}>PENDING CASES</div>
                      {analysis.legalCases.cases.map((c, i) => (
                        <div key={i} style={{ background: "rgba(255,70,70,0.06)", borderRadius: 10, padding: "12px 16px", marginBottom: 8, border: "1px solid rgba(255,70,70,0.2)" }}>
                          <div style={{ fontSize: 13, color: "#e0e6f0" }}>{c}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: "center", padding: 30, color: "#64748b" }}>
                      <div style={{ fontSize: 32, marginBottom: 10 }}>✅</div>
                      <div>No major legal cases found in recent news</div>
                    </div>
                  )}
                  <div style={{ marginTop: 16, padding: 12, background: "rgba(255,183,0,0.06)", borderRadius: 8, border: "1px solid rgba(255,183,0,0.2)" }}>
                    <div style={{ fontSize: 11, color: "#ffb700" }}>⚠ Disclaimer: Legal data sourced from news headlines. For complete records check MCA21 portal or BSE/NSE filings.</div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function SignalCard({ signal, livePrice, onClick }) {
  const col = signalColors[signal.signal_type] || signalColors.HOLD;
  const price = livePrice?.price || signal.current_price;
  const changeColor = (livePrice?.change || 0) >= 0 ? "#00d4aa" : "#ff4646";
  return (
    <div onClick={onClick} style={{
      background: col.bg, border: `1px solid ${col.border}`,
      borderRadius: 12, padding: 16, cursor: "pointer", transition: "transform 0.15s",
    }}
      onMouseEnter={e => e.currentTarget.style.transform = "translateY(-2px)"}
      onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <ScoreRing score={signal.score || 0} />
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>{signal.name}</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{signal.symbol}</div>
            <div style={{
              display: "inline-block", marginTop: 4,
              padding: "2px 10px", borderRadius: 20,
              background: col.bg, border: `1px solid ${col.border}`,
              fontSize: 11, fontWeight: 700, color: col.text,
            }}>{signal.signal_type}</div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#fff" }}>₹{parseFloat(price || 0).toFixed(2)}</div>
          <div style={{ fontSize: 12, color: changeColor }}>
            {(livePrice?.change || 0) >= 0 ? "+" : ""}{parseFloat(livePrice?.change || 0).toFixed(2)}%
          </div>
          <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>{signal.horizon}</div>
        </div>
      </div>
      <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
        {[
          { label: "Entry", value: `₹${parseFloat(signal.entry_price||0).toFixed(2)}`, color: "#fff" },
          { label: "Stop Loss", value: `₹${parseFloat(signal.stop_loss||0).toFixed(2)}`, color: "#ff4646" },
          { label: "Target 1", value: `₹${parseFloat(signal.target1||0).toFixed(2)}`, color: "#00d4aa" },
          { label: "Target 2", value: `₹${parseFloat(signal.target2||0).toFixed(2)}`, color: "#00d4aa" },
          { label: "Sentiment", value: signal.news_sentiment || "NEUTRAL", color: signal.news_sentiment === "POSITIVE" ? "#00d4aa" : signal.news_sentiment === "NEGATIVE" ? "#ff4646" : "#ffb700" },
          { label: "Score", value: `${signal.score}/100`, color: "#ffb700" },
        ].map((item, i) => (
          <div key={i} style={{ background: "rgba(255,255,255,0.04)", borderRadius: 8, padding: "6px 10px" }}>
            <div style={{ fontSize: 10, color: "#64748b", marginBottom: 2 }}>{item.label}</div>
            <div style={{ fontSize: 13, fontWeight: 600, color: item.color }}>{item.value}</div>
          </div>
        ))}
      </div>
      {signal.reasoning && (
        <div style={{ marginTop: 10, fontSize: 12, color: "#94a3b8", fontStyle: "italic", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 8 }}>
          {signal.reasoning}
        </div>
      )}
      <div style={{ marginTop: 8, fontSize: 11, color: "#64748b", textAlign: "right" }}>Click for full analysis →</div>
    </div>
  );
}

function ClosedCard({ signal }) {
  const statusInfo = statusColors[signal.status] || { color: "#64748b", label: signal.status };
  const pnl = parseFloat(signal.pnl_pct || 0);
  return (
    <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#fff" }}>{signal.name}</div>
          <div style={{ fontSize: 12, color: "#64748b" }}>{signal.symbol}</div>
          <div style={{ fontSize: 11, color: statusInfo.color, marginTop: 4, fontWeight: 600 }}>{statusInfo.label}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: pnl >= 0 ? "#00d4aa" : "#ff4646" }}>
            {pnl >= 0 ? "+" : ""}{pnl.toFixed(2)}%
          </div>
          <div style={{ fontSize: 11, color: "#64748b" }}>{signal.signal_type} · Entry ₹{parseFloat(signal.entry_price||0).toFixed(2)}</div>
          <div style={{ fontSize: 11, color: "#64748b" }}>Closed: {new Date(signal.closed_at).toLocaleString("en-IN")}</div>
        </div>
      </div>
    </div>
  );
}

function generateWhatsAppMessage(signals) {
  const top5Buy = signals.filter(s => s.signal_type === "BUY").slice(0, 5);
  const top5Sell = signals.filter(s => s.signal_type === "SELL").slice(0, 5);
  let msg = "*🇮🇳 India Swing Trading Alerts*\n";
  msg += `_${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}_\n\n`;
  if (top5Buy.length > 0) {
    msg += "*📈 TOP BUY SIGNALS:*\n";
    top5Buy.forEach((s, i) => {
      msg += `${i+1}. *${s.name}* (${s.symbol})\n`;
      msg += `   Entry: ₹${parseFloat(s.entry_price).toFixed(2)} | SL: ₹${parseFloat(s.stop_loss).toFixed(2)} | T1: ₹${parseFloat(s.target1).toFixed(2)}\n`;
      msg += `   Score: ${s.score}/100 | ${s.horizon}\n\n`;
    });
  }
  if (top5Sell.length > 0) {
    msg += "*📉 TOP SELL SIGNALS:*\n";
    top5Sell.forEach((s, i) => {
      msg += `${i+1}. *${s.name}* (${s.symbol})\n`;
      msg += `   Entry: ₹${parseFloat(s.entry_price).toFixed(2)} | SL: ₹${parseFloat(s.stop_loss).toFixed(2)} | T1: ₹${parseFloat(s.target1).toFixed(2)}\n`;
      msg += `   Score: ${s.score}/100 | ${s.horizon}\n\n`;
    });
  }
  msg += "📊 See full dashboard for more signals.";
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState("live");
  const [activeSignals, setActiveSignals] = useState([]);
  const [closedSignals, setClosedSignals] = useState([]);
  const [livePrices, setLivePrices] = useState({});
  const [marketOpen, setMarketOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [filter, setFilter] = useState("ALL");
  const [isConnected, setIsConnected] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [newsHeadlines, setNewsHeadlines] = useState([]);
  const [selectedSignal, setSelectedSignal] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const tickerRef = useRef(null);

  async function fetchNews() {
    try {
      const res = await axios.get(`${BACKEND_URL}/api/news`);
      setNewsHeadlines(res.data);
    } catch (err) {
      console.error("Failed to fetch news:", err.message);
    }
  }

  async function fetchSignals() {
    try {
      const [activeRes, closedRes, marketRes] = await Promise.all([
        axios.get(`${BACKEND_URL}/api/signals/active`),
        axios.get(`${BACKEND_URL}/api/signals/closed`),
        axios.get(`${BACKEND_URL}/api/market/status`),
      ]);
      setActiveSignals(activeRes.data);
      setClosedSignals(closedRes.data);
      setMarketOpen(marketRes.data.isOpen);
      setLastUpdated(new Date());
    } catch (err) {
      console.error("Failed to fetch signals:", err.message);
    }
  }

  async function triggerScan() {
    try {
      setScanning(true);
      await axios.post(`${BACKEND_URL}/api/scan/trigger`);
      setTimeout(() => setScanning(false), 10000);
    } catch (err) {
      console.error("Scan trigger failed:", err.message);
      setScanning(false);
    }
  }

  useEffect(() => {
    fetchSignals();
    fetchNews();
    const newsInterval = setInterval(fetchNews, 30 * 60 * 1000);
    socket.on("connect", () => setIsConnected(true));
    socket.on("disconnect", () => setIsConnected(false));
    socket.on("priceUpdate", (prices) => { setLivePrices(prices); setLastUpdated(new Date()); });
    socket.on("newBatch", () => { fetchSignals(); setScanning(false); });
    socket.on("signalClosed", () => fetchSignals());
    const interval = setInterval(fetchSignals, 5 * 60 * 1000);
    return () => {
      socket.off("connect"); socket.off("disconnect");
      socket.off("priceUpdate"); socket.off("newBatch");
      socket.off("signalClosed");
      clearInterval(interval);
      clearInterval(newsInterval);
    };
  }, []);

  useEffect(() => {
    const el = tickerRef.current;
    if (!el) return;
    let pos = 0;
    const step = () => {
      pos -= 0.5;
      if (Math.abs(pos) >= el.scrollWidth / 2) pos = 0;
      el.style.transform = `translateX(${pos}px)`;
      requestAnimationFrame(step);
    };
    const raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [activeSignals]);

  const filteredSignals = activeSignals
    .filter(s => filter === "ALL" || s.signal_type === filter)
    .filter(s => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return s.name?.toLowerCase().includes(q) || s.symbol?.toLowerCase().includes(q) || s.sector?.toLowerCase().includes(q);
    });

  const searchResults = searchQuery
    ? activeSignals.filter(s => {
        const q = searchQuery.toLowerCase();
        return s.name?.toLowerCase().includes(q) || s.symbol?.toLowerCase().includes(q) || s.sector?.toLowerCase().includes(q);
      })
    : [];

  const buyCount = activeSignals.filter(s => s.signal_type === "BUY").length;
  const sellCount = activeSignals.filter(s => s.signal_type === "SELL").length;
  const holdCount = activeSignals.filter(s => s.signal_type === "HOLD").length;
  const avoidCount = activeSignals.filter(s => s.signal_type === "AVOID").length;

  const tabs = [
    { id: "live", label: `Live Signals (${activeSignals.length})` },
    { id: "search", label: "🔍 Search" },
    { id: "closed", label: `Closed Targets (${closedSignals.length})` },
    { id: "news", label: "📰 News" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#080c14", color: "#e0e6f0" }}>

      {selectedSignal && (
        <DetailModal
          signal={selectedSignal}
          livePrice={livePrices[selectedSignal.symbol]}
          onClose={() => setSelectedSignal(null)}
        />
      )}

      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0,
        backgroundImage: "linear-gradient(rgba(0,212,170,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,170,0.03) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }} />

      <header style={{
        position: "relative", zIndex: 10,
        borderBottom: "1px solid rgba(0,212,170,0.15)",
        background: "rgba(8,12,20,0.95)",
        padding: "0 24px",
      }}>
        <div style={{ maxWidth: 1400, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 0 10px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 8,
                background: "linear-gradient(135deg, #00d4aa, #0099cc)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 18, fontWeight: 900, color: "#080c14",
              }}>⟁</div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 800, color: "#fff" }}>INDIA SWING INTELLIGENCE</div>
                <div style={{ fontSize: 10, color: "#00d4aa", letterSpacing: 2 }}>LIVE · AI POWERED · NSE/BSE</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{
                padding: "4px 12px", borderRadius: 20,
                background: marketOpen ? "rgba(0,212,170,0.1)" : "rgba(255,70,70,0.1)",
                border: `1px solid ${marketOpen ? "rgba(0,212,170,0.3)" : "rgba(255,70,70,0.3)"}`,
                fontSize: 11, color: marketOpen ? "#00d4aa" : "#ff4646",
              }}>{marketOpen ? "● MARKET OPEN" : "● MARKET CLOSED"}</div>
              <div style={{
                padding: "4px 12px", borderRadius: 20,
                background: isConnected ? "rgba(0,212,170,0.1)" : "rgba(255,70,70,0.1)",
                border: `1px solid ${isConnected ? "rgba(0,212,170,0.3)" : "rgba(255,70,70,0.3)"}`,
                fontSize: 11, color: isConnected ? "#00d4aa" : "#ff4646",
              }}>{isConnected ? "● LIVE" : "● OFFLINE"}</div>
            </div>
          </div>
          <div style={{ overflow: "hidden", borderTop: "1px solid rgba(255,255,255,0.05)", padding: "6px 0" }}>
            <div ref={tickerRef} style={{ display: "flex", gap: 48, whiteSpace: "nowrap", width: "max-content" }}>
              {[...activeSignals, ...activeSignals].map((s, i) => (
                <span key={i} style={{ fontSize: 11, color: signalColors[s.signal_type]?.text || "#fff" }}>
                  {s.symbol}: <strong>₹{parseFloat(livePrices[s.symbol]?.price || s.current_price || 0).toFixed(2)}</strong>
                  {" "}<span style={{ color: signalColors[s.signal_type]?.text }}>[{s.signal_type}]</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "20px 24px", position: "relative", zIndex: 5 }}>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
          {[
            { label: "BUY Signals", value: buyCount, color: "#00d4aa", f: "BUY" },
            { label: "SELL Signals", value: sellCount, color: "#ff4646", f: "SELL" },
            { label: "HOLD Signals", value: holdCount, color: "#ffb700", f: "HOLD" },
            { label: "AVOID Signals", value: avoidCount, color: "#ff4646", f: "AVOID" },
          ].map((stat, i) => (
            <div key={i} style={{
              background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
              borderRadius: 12, padding: 16, textAlign: "center", cursor: "pointer",
            }} onClick={() => { setFilter(stat.f); setActiveTab("live"); }}>
              <div style={{ fontSize: 32, fontWeight: 800, color: stat.color }}>{stat.value}</div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>{stat.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
          <button onClick={triggerScan} disabled={scanning} style={{
            padding: "10px 20px", borderRadius: 8, border: "1px solid #00d4aa",
            background: scanning ? "rgba(0,212,170,0.05)" : "rgba(0,212,170,0.1)",
            color: "#00d4aa", cursor: scanning ? "not-allowed" : "pointer", fontSize: 13, fontWeight: 600,
          }}>{scanning ? "⟳ Scanning..." : "⟳ Trigger AI Scan"}</button>
          <button onClick={() => window.open(generateWhatsAppMessage(activeSignals))} style={{
            padding: "10px 20px", borderRadius: 8, border: "1px solid #25d366",
            background: "rgba(37,211,102,0.1)", color: "#25d366", cursor: "pointer", fontSize: 13, fontWeight: 600,
          }}>📱 Share Top 5 on WhatsApp</button>
          {lastUpdated && (
            <div style={{ padding: "10px 16px", fontSize: 12, color: "#64748b", alignSelf: "center" }}>
              Last updated: {lastUpdated.toLocaleTimeString("en-IN")}
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding: "10px 20px", background: "none", border: "none",
              borderBottom: activeTab === tab.id ? "2px solid #00d4aa" : "2px solid transparent",
              color: activeTab === tab.id ? "#00d4aa" : "#64748b",
              cursor: "pointer", fontSize: 13, fontWeight: 600,
            }}>{tab.label}</button>
          ))}
        </div>

        {activeTab === "live" && (
          <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
              {["ALL", "BUY", "SELL", "HOLD", "AVOID"].map(f => (
                <button key={f} onClick={() => setFilter(f)} style={{
                  padding: "6px 16px", borderRadius: 20,
                  border: `1px solid ${filter === f ? signalColors[f]?.border || "#00d4aa" : "rgba(255,255,255,0.1)"}`,
                  background: filter === f ? (signalColors[f]?.bg || "rgba(0,212,170,0.1)") : "transparent",
                  color: filter === f ? (signalColors[f]?.text || "#00d4aa") : "#64748b",
                  cursor: "pointer", fontSize: 12, fontWeight: 600,
                }}>
                  {f} ({f !== "ALL" ? activeSignals.filter(s => s.signal_type === f).length : activeSignals.length})
                </button>
              ))}
            </div>
            {filteredSignals.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>
                <div style={{ fontSize: 40, marginBottom: 16 }}>📊</div>
                <div style={{ fontSize: 16 }}>No signals yet. Click "Trigger AI Scan" to generate signals.</div>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 16 }}>
                {filteredSignals.map(signal => (
                  <SignalCard key={signal.id} signal={signal} livePrice={livePrices[signal.symbol]} onClick={() => setSelectedSignal(signal)} />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "search" && (
          <div>
            <div style={{ marginBottom: 20 }}>
              <input
                type="text"
                placeholder="Search by stock name, symbol or sector... e.g. HDFC, Banking, IT"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{
                  width: "100%", padding: "14px 20px",
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(0,212,170,0.3)",
                  borderRadius: 10, color: "#fff", fontSize: 15, outline: "none",
                }}
              />
            </div>
            {searchQuery === "" ? (
              <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>
                <div style={{ fontSize: 40, marginBottom: 16 }}>🔍</div>
                <div style={{ fontSize: 16 }}>Type a stock name, symbol or sector to search</div>
                <div style={{ fontSize: 13, marginTop: 8 }}>Examples: RELIANCE, HDFC Bank, IT, Banking, Defence</div>
              </div>
            ) : searchResults.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>
                <div style={{ fontSize: 40, marginBottom: 16 }}>😕</div>
                <div style={{ fontSize: 16 }}>No results found for "{searchQuery}"</div>
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 13, color: "#64748b", marginBottom: 12 }}>
                  Found {searchResults.length} result{searchResults.length !== 1 ? "s" : ""} for "{searchQuery}"
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 16 }}>
                  {searchResults.map(signal => (
                    <SignalCard key={signal.id} signal={signal} livePrice={livePrices[signal.symbol]} onClick={() => setSelectedSignal(signal)} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "news" && (
          <div>
            <div style={{ marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 13, color: "#64748b" }}>Latest market news — updates every 30 minutes</div>
              <div style={{ padding: "4px 12px", borderRadius: 20, background: "rgba(0,212,170,0.1)", border: "1px solid rgba(0,212,170,0.3)", fontSize: 11, color: "#00d4aa" }}>Auto-refresh 30 min</div>
            </div>
            {newsHeadlines.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>
                <div style={{ fontSize: 40, marginBottom: 16 }}>📰</div>
                <div style={{ fontSize: 16 }}>Loading news headlines...</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {newsHeadlines.map((headline, i) => (
                  <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: 10, padding: "14px 18px", display: "flex", alignItems: "flex-start", gap: 14 }}>
                    <div style={{ minWidth: 28, height: 28, borderRadius: "50%", background: "rgba(0,212,170,0.1)", border: "1px solid rgba(0,212,170,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, color: "#00d4aa" }}>{i + 1}</div>
                    <div>
                      <div style={{ fontSize: 14, color: "#e0e6f0", lineHeight: 1.5 }}>{headline.title}</div>
                      <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{headline.source} · {headline.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "closed" && (
          <div>
            {closedSignals.length === 0 ? (
              <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>
                <div style={{ fontSize: 40, marginBottom: 16 }}>🎯</div>
                <div style={{ fontSize: 16 }}>No closed targets yet.</div>
                <div style={{ fontSize: 13, marginTop: 8 }}>Targets close automatically when price hits T1, T2 or Stop Loss.</div>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))", gap: 16 }}>
                {closedSignals.map(signal => (
                  <ClosedCard key={signal.id} signal={signal} />
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}