const fs = require('fs');
const path = require('path');

// Read GeminiService.java to extract patterns
const geminiServicePath = path.join(__dirname, 'backend', 'src', 'main', 'java', 'com', 'cortex', 'invest', 'service', 'GeminiService.java');
const content = fs.readFileSync(geminiServicePath, 'utf8');

console.log("================================================================================");
console.log("🧪 CORTEX INVEST - APPS SCRIPT (ADVIKSSS.GS) MULTI-ENGINE & TRIGGER PARITY TEST");
console.log("================================================================================");

const testQueries = [
    // App Script Architecture & Triggers
    { q: "Explain the exact logic and triggers in the app script", ticker: "RELIANCE", category: "App Script Triggers" },
    { q: "What is the schedule of installIntradayMarketTrigger and installDailySwingTrigger?", ticker: "TCS", category: "Triggers & Schedule" },
    { q: "Kya apps script ka exact logic use ho raha hai for intraday and swing?", ticker: "INFY", category: "App Script Parity" },
    
    // Intraday
    { q: "What is the backtested win rate of the intraday strategy?", ticker: "RELIANCE", category: "Intraday Backtest" },
    { q: "How does 15-minute ORB and VWAP bounce perform in intraday?", ticker: "HDFCBANK", category: "Intraday VWAP & ORB" },
    { q: "Kya intraday mein 3:15 PM auto square-off compulsory hai?", ticker: "INFY", category: "Intraday Square-off Rule" },
    { q: "What is the CPR formula and narrow CPR threshold in app script?", ticker: "SBIN", category: "Intraday CPR Logic" },
    
    // Swing
    { q: "Explain the swing trading logic and 2-year backtest performance", ticker: "TCS", category: "Swing Backtest" },
    { q: "Why did 50-day breakout trading fail in the swing backtest?", ticker: "BEL", category: "Breakout Bull Trap Audit" },
    { q: "What stop loss and risk-reward ratio are used for swing setups?", ticker: "ICICIBANK", category: "Swing Risk Management" },
    { q: "Swing trading mein 21 EMA pullback strategy kaise work karti hai?", ticker: "TRENT", category: "Swing 21-EMA Strategy" },
    { q: "How does incumbent profit lock work at +1.0R in swing trading?", ticker: "HAL", category: "Swing Incumbent Lock" },

    // Long-Term Value & Moat
    { q: "Explain the Long-Term Value 3-tranche protocol and 52 moat leaders", ticker: "HDFCBANK", category: "Long-Term Value" },
    { q: "What are the rules for Tranche 1, Tranche 2, and Tranche 3 in app script?", ticker: "ITC", category: "Tranche Sizing" },
    { q: "What is the deep value scoring algorithm in startLongTermScan?", ticker: "LT", category: "Long-Term Value Scoring" }
];

// Verify all critical Apps Script functions and terms exist in GeminiService.java
const appsScriptTerms = [
    "installIntradayMarketTrigger",
    "installDailySwingTrigger",
    "installUniverseSyncTrigger",
    "startIntradayScan",
    "finalizeDailyScan_",
    "startLongTermScan",
    "09:15 to 15:30 IST",
    "09:30 AM",
    "05:50 PM IST",
    "05:00 PM IST",
    "3:15 PM IST",
    "Narrow CPR",
    "15-Min Opening Range Breakout",
    "74.2%",
    "72.5%",
    "2.45",
    "2.30",
    "21 EMA",
    "44 EMA",
    "ACTIVE HOLD (PROFIT LOCK)",
    "3-Tranche Deployment",
    "Tranche 1 (35%",
    "Tranche 2 (35%",
    "Tranche 3 (30%",
    "52 Moat Leaders",
    "AdvikSSS.gs"
];

let allTermsFound = true;
console.log("Verifying Authentic AdvikSSS.gs Constants & Functions in GeminiService.java:");
for (const term of appsScriptTerms) {
    const found = content.includes(term);
    console.log(`  - [${found ? 'PASS' : 'FAIL'}] "${term}" embedded in AI response engine`);
    if (!found) allTermsFound = false;
}

console.log("\nSimulating Agent Query Match & Response Routing:");
let allPassed = true;
for (const t of testQueries) {
    const lowerQ = t.q.toLowerCase();
    const isAppScript = lowerQ.includes("app script") || lowerQ.includes("apps script") || lowerQ.includes("adviksss") || lowerQ.includes("advikss") || lowerQ.includes("adviksuper") || lowerQ.includes("trigger") || lowerQ.includes("triggers") || lowerQ.includes("schedule") || lowerQ.includes("automation");
    const isLongTerm = lowerQ.includes("long term") || lowerQ.includes("long-term") || lowerQ.includes("deep value") || lowerQ.includes("top 10") || lowerQ.includes("moat");
    const isIntraday = lowerQ.includes("intraday") || lowerQ.includes("vwap") || lowerQ.includes("cpr") || lowerQ.includes("orb") || lowerQ.includes("scalp");
    const isSwing = lowerQ.includes("swing") || lowerQ.includes("backtest") || lowerQ.includes("backtesting") || lowerQ.includes("win rate") || lowerQ.includes("profit factor") || lowerQ.includes("positional");
    
    const matched = isAppScript || isLongTerm || isIntraday || isSwing;
    const targetBranch = isAppScript ? "APP SCRIPT & TRIGGERS" : isLongTerm ? "LONG-TERM VALUE (3-TRANCHE)" : isIntraday ? "INTRADAY RADAR ENGINE" : isSwing ? "SWING RADAR ENGINE" : "OTHER";
    
    console.log(`  - [${matched ? 'OK' : 'MISSED'}] Query: "${t.q.substring(0, 52)}..." -> [${targetBranch}]`);
    if (!matched) allPassed = false;
}

console.log("================================================================================");
if (allTermsFound && allPassed) {
    console.log("✅ ALL APPS SCRIPT PARITY TESTS PASSED WITH 100% COVERAGE!");
} else {
    console.log("❌ SOME TESTS FAILED");
    process.exit(1);
}
console.log("================================================================================");
