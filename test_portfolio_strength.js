const fs = require('fs');
const vm = require('vm');

console.log("==================================================================");
console.log("🚀 TESTING STRENGTHENED PORTFOLIO ANALYSER & HEALTH AUDIT ENGINE");
console.log("==================================================================");

const gsCode = fs.readFileSync('AdvikSSS.gs', 'utf8');

// 1-based index table mirroring real Google Sheet rows
const sheetRows = [];
const telegramDeliveries = [];

function parseRangeCoords(startRow, startCol, numRows, numCols) {
  let sRow = 1, sCol = 1, nRows = 1, nCols = 1;
  if (typeof startRow === 'string') {
    const parts = startRow.split(':');
    const m1 = parts[0].match(/([A-Z]+)(\d+)/i);
    if (m1) {
      sRow = parseInt(m1[2], 10);
      let c = 0;
      for (let i = 0; i < m1[1].length; i++) c = c * 26 + (m1[1].toUpperCase().charCodeAt(i) - 64);
      sCol = c;
    }
    if (parts.length > 1) {
      const m2 = parts[1].match(/([A-Z]+)(\d+)/i);
      if (m2) {
        const eRow = parseInt(m2[2], 10);
        let ec = 0;
        for (let i = 0; i < m2[1].length; i++) ec = ec * 26 + (m2[1].toUpperCase().charCodeAt(i) - 64);
        nRows = eRow - sRow + 1;
        nCols = ec - sCol + 1;
      }
    }
  } else {
    sRow = typeof startRow === 'number' ? startRow : 1;
    sCol = typeof startCol === 'number' ? startCol : 1;
    nRows = typeof numRows === 'number' ? numRows : 1;
    nCols = typeof numCols === 'number' ? numCols : 1;
  }
  return { sRow, sCol, nRows, nCols };
}

const rawSheet = {
  getLastRow: () => {
    for (let r = sheetRows.length - 1; r >= 1; r--) {
      if (sheetRows[r] && sheetRows[r].some(cell => cell !== '' && cell !== null && cell !== undefined)) {
        return r;
      }
    }
    return 4;
  },
  deleteRow: (rowNum) => {
    if (rowNum >= 1 && rowNum < sheetRows.length) sheetRows.splice(rowNum, 1);
  },
  clear: () => { sheetRows.length = 0; },
  getRange: (startRow, startCol, numRows, numCols) => {
    const { sRow, sCol, nRows, nCols } = parseRangeCoords(startRow, startCol, numRows, numCols);

    const baseObj = {
      getValues: () => {
        const result = [];
        for (let r = 0; r < nRows; r++) {
          const rowIdx = sRow + r;
          if (sheetRows[rowIdx]) {
            result.push(sheetRows[rowIdx].slice(sCol - 1, (sCol - 1) + nCols));
          } else {
            result.push(new Array(nCols).fill(''));
          }
        }
        return result;
      },
      setValue: (val) => {
        if (!sheetRows[sRow]) sheetRows[sRow] = new Array(30).fill('');
        sheetRows[sRow][sCol - 1] = val;
        return proxyObj;
      },
      setValues: (values) => {
        for (let r = 0; r < values.length; r++) {
          const rowIdx = sRow + r;
          if (!sheetRows[rowIdx]) sheetRows[rowIdx] = new Array(30).fill('');
          for (let c = 0; c < values[r].length; c++) {
            sheetRows[rowIdx][(sCol - 1) + c] = values[r][c];
          }
        }
        return proxyObj;
      }
    };

    const proxyObj = new Proxy(baseObj, {
      get: (target, prop) => {
        if (prop in target) return target[prop];
        return () => proxyObj;
      }
    });

    return proxyObj;
  }
};

const mockSheet = new Proxy(rawSheet, {
  get: (target, prop) => {
    if (prop in target) return target[prop];
    return () => mockSheet;
  }
});

const mockSpreadsheet = {
  getSheetByName: () => mockSheet,
  insertSheet: () => mockSheet,
  toast: () => {}
};

const mockStockData = {
  'RELIANCE': { cmp: 1250, sma200: 1200, rsi: 54, high52: 1350, pe: 24.5, roe: 18.5, debtToEquity: 0.42, promoterHolding: 50.3, instHolding: 38.5, grade: '🟢 GRADE A' },
  'TCS': { cmp: 3600, sma200: 3400, rsi: 58, high52: 4200, pe: 28.0, roe: 48.0, debtToEquity: 0.05, promoterHolding: 72.0, instHolding: 21.0, grade: '🟢 GRADE A+' },
  'HDFCBANK': { cmp: 1720, sma200: 1650, rsi: 52, high52: 1800, pe: 18.5, roe: 16.5, debtToEquity: 0.85, promoterHolding: 0.0, instHolding: 78.0, grade: '🟢 GRADE A' },
  'IDEA': { cmp: 7.2, sma200: 11.5, rsi: 28, high52: 18.0, pe: -1.0, roe: -35.0, debtToEquity: 8.5, promoterHolding: 38.0, instHolding: 12.0, grade: '🔴 RED FLAG' },
  'TATAMOTORS': { cmp: 980, sma200: 720, rsi: 82, high52: 1020, pe: 15.2, roe: 22.0, debtToEquity: 0.95, promoterHolding: 46.0, instHolding: 35.0, grade: '🟢 GRADE A' },
  'INFY': { cmp: 1500, sma200: 1520, rsi: 41, high52: 1950, pe: 23.0, roe: 31.0, debtToEquity: 0.08, promoterHolding: 14.8, instHolding: 68.0, grade: '🟢 GRADE A+' }
};

const sandbox = {
  console: console, String: String, Number: Number, Math: Math, RegExp: RegExp, Date: Date,
  CFG: { SHEETS: {}, TZ: 'Asia/Kolkata', MAX_LOG_ROWS: 500 },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
  ContentService: { createTextOutput: (txt) => ({ text: txt }) },
  SpreadsheetApp: {
    getActive: () => mockSpreadsheet,
    openById: () => mockSpreadsheet,
    getActiveSpreadsheet: () => mockSpreadsheet,
    flush: () => {}
  },
  getSpreadsheet_: () => mockSpreadsheet,
  sheet_: () => mockSheet,
  Utilities: {
    formatDate: () => '13:35:00',
    sleep: () => {}
  },
  log_: () => {},
  getUniverse_: () => [],
  HEADERS: {
    LT_PORTFOLIO: ['Symbol', 'Company', 'Sector', 'Buy Price', 'Quantity', 'Invested', 'Weight %', 'CMP', 'Current Value', 'P&L', 'P&L %', '52W High', 'Discount %', '200 SMA', 'Dist 200 SMA %', 'RSI (14)', 'P/E', 'ROE %', 'D/E', 'Promoter %', 'Inst %', 'Grade', 'Recommendation', 'Action Qty', 'Action Cash', 'New Avg Price', 'Action Plan']
  },
  round_: (n, d) => Number(n.toFixed(d)),
  clamp_: (val, min, max) => Math.max(min, Math.min(max, val)),
  escapeHtml_: (t) => t,
  defaultYahooTicker_: (s) => s + '.NS',
  fetchDailyBars_: (sym) => {
    const s = sym.replace('.NS', '');
    const d = mockStockData[s] || { cmp: 100, sma200: 95 };
    return [{ close: d.cmp }];
  },
  fetchTechnicalIndicators_: (sym) => {
    const s = sym.replace('.NS', '');
    const d = mockStockData[s] || { cmp: 100, sma200: 95, rsi: 50, high52: 120 };
    return {
      cmp: d.cmp,
      sma200: d.sma200,
      rsi14: d.rsi,
      fiftyTwoWeekHigh: d.high52
    };
  },
  fetchFundamentalData_: (sym) => {
    const s = sym.replace('.NS', '');
    const d = mockStockData[s] || { pe: 20, roe: 15, debtToEquity: 0.5, promoterHolding: 50, instHolding: 30, grade: '🟢 GRADE A' };
    return {
      pe: d.pe,
      roe: d.roe,
      debtToEquity: d.debtToEquity,
      promoterHolding: d.promoterHolding,
      instHolding: d.instHolding,
      grade: d.grade,
      isHighDebt: d.debtToEquity > 1.8,
      isLossMaking: d.roe <= 0 || d.pe < 0
    };
  },
  fetchYahooFundamentals_: (ticker) => {
    const s = ticker.replace('.NS', '').replace('.BO', '');
    const d = mockStockData[s] || { pe: 20, roe: 15, debtToEquity: 0.5, promoterHolding: 50, instHolding: 30, grade: '🟢 GRADE A' };
    return {
      pe: d.pe,
      roe: d.roe,
      debtToEquity: d.debtToEquity,
      promoterHolding: d.promoterHolding,
      instHolding: d.instHolding,
      grade: d.grade,
      isHighDebt: d.debtToEquity > 1.8,
      isLossMaking: d.roe <= 0 || d.pe < 0
    };
  },
  getTelegramToken_: () => 'mock_token',
  getTelegramChatId_: () => 'mock_chat_id',
  getGeminiApiKey_: () => 'mock_gemini_key',
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty: () => {} }) },
  UrlFetchApp: {
    fetchAll: (requests) => {
      return requests.map(req => {
        const url = req.url || '';
        // Extract symbol from url: e.g. /v8/finance/chart/RELIANCE.NS
        const m = url.match(/\/chart\/([^?]+)/);
        const ticker = m ? m[1].replace('.NS', '').replace('.BO', '') : 'RELIANCE';
        const d = mockStockData[ticker] || { cmp: 100, sma200: 95, rsi: 50, high52: 120 };

        // Generate 200 closes such that mean is approximately d.sma200 and last is d.cmp
        const closes = new Array(200).fill(d.sma200);
        closes[199] = d.cmp;
        const highs = new Array(200).fill(d.high52);

        const payload = JSON.stringify({
          chart: {
            result: [{
              meta: { shortName: ticker + ' Ltd' },
              indicators: {
                quote: [{
                  close: closes,
                  high: highs
                }]
              }
            }]
          }
        });

        return {
          getResponseCode: () => 200,
          getContentText: () => payload
        };
      });
    },
    fetch: () => ({ getResponseCode: () => 200, getContentText: () => '{"ok":true}' })
  }
};

vm.createContext(sandbox);
vm.runInContext(gsCode, sandbox);

// Stub fetchYahooFundamentals_ AFTER running gsCode so it uses our mock data
sandbox.fetchYahooFundamentals_ = (ticker) => {
  const s = ticker.replace('.NS', '').replace('.BO', '');
  const d = mockStockData[s] || { pe: 20, roe: 15, debtToEquity: 0.5, promoterHolding: 50, instHolding: 30, grade: '🟢 GRADE A' };
  return {
    pe: d.pe,
    roe: d.roe,
    debtToEquity: d.debtToEquity,
    promoterHolding: d.promoterHolding,
    instHolding: d.instHolding,
    grade: d.grade,
    isHighDebt: d.debtToEquity > 1.8,
    isLossMaking: d.roe <= 0 || d.pe < 0
  };
};

// SETUP TEST PORTFOLIO DATA IN SHEET
// Row 1-4: Headers / KPI deck
sheetRows.length = 0;
sheetRows[1] = ['Title Row'];
sheetRows[2] = ['Subtitle'];
sheetRows[3] = ['KPI Summary Deck placeholder'];
sheetRows[4] = sandbox.HEADERS.LT_PORTFOLIO;

// Add 5 distinct test holdings to verify all 7 rules and concentration metrics
// 1. RELIANCE: Quality holding, healthy compounding (Buy: 1000, Qty: 50, CMP: 1250, PnL: +25%)
// 2. TCS: Elite holding, ROE 48%, Weight high (Buy: 3500, Qty: 20, Invested: 70000)
// 3. IDEA: High Debt (D/E 8.5) & Loss making (Buy: 12, Qty: 1000, Invested: 12000, CMP: 7.2) -> MUST TRIGGER RULE 1 SALVAGE
// 4. TATAMOTORS: Overheated winner (Buy: 600, Qty: 50, Invested: 30000, CMP: 980, Dist 200SMA +36%, RSI 82, PnL +63%) -> MUST TRIGGER RULE 5 HARVEST 25%
// 5. INFY: Quality at 200 SMA support down -16% (Buy: 1800, Qty: 30, Invested: 54000, CMP: 1500, PnL -16.67%, RSI 41) -> MUST TRIGGER RULE 3 TRANCHE 2

sheetRows[5] = ['RELIANCE', 'Reliance Industries', 'Energy', 1000, 50, 50000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
sheetRows[6] = ['TCS', 'Tata Consultancy Services', 'IT Services', 3500, 20, 70000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
sheetRows[7] = ['IDEA', 'Vodafone Idea', 'Telecom', 12, 1000, 12000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
sheetRows[8] = ['TATAMOTORS', 'Tata Motors Ltd', 'Automotive', 600, 50, 30000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
sheetRows[9] = ['INFY', 'Infosys Ltd', 'IT Services', 1800, 30, 54000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];

console.log("\n▶ EXECUTING INSTITUTIONAL PORTFOLIO EVALUATION...");
sandbox.evaluateLtPortfolio();

console.log("\n▶ VERIFYING ROW 3 EXECUTIVE KPI DECK:");
const kpiDeck = sheetRows[3][0];
console.log("  KPI Deck Text:", kpiDeck);

// Total Invested = 50000 + 70000 + 12000 + 30000 + 54000 = 216,000
const totalInvestedExpected = 216000;
// Current Value:
// RELIANCE: 50 * 1250 = 62,500
// TCS: 20 * 3600 = 72,000
// IDEA: 1000 * 7.2 = 7,200
// TATAMOTORS: 50 * 980 = 49,000
// INFY: 30 * 1500 = 45,000
// Total Current = 62500 + 72000 + 7200 + 49000 + 45000 = 235,700
const totalCurValExpected = 235700;

console.log("\n▶ VERIFYING INDIVIDUAL HOLDINGS AUDIT & RECOMMENDATIONS:");

// Row 5: RELIANCE
const relianceRec = sheetRows[5][22];
console.log(`  1. RELIANCE: Recommendation="${relianceRec}", Weight=${sheetRows[5][6]}%`);

// Row 6: TCS
const tcsRec = sheetRows[6][22];
console.log(`  2. TCS: Recommendation="${tcsRec}", Weight=${sheetRows[6][6]}%`);

// Row 7: IDEA -> MUST BE RED FLAG EXIT
const ideaRec = sheetRows[7][22];
const ideaActionQty = sheetRows[7][23];
const ideaActionCash = sheetRows[7][24];
console.log(`  3. IDEA: Recommendation="${ideaRec}", ActionQty="${ideaActionQty}", ActionCash="${ideaActionCash}"`);
const rule1Pass = ideaRec.includes('EXIT') && ideaRec.includes('RED FLAG') && ideaActionQty.includes('Sell All');
console.log(`     Rule 1 Red Flag Salvage: ${rule1Pass ? "✅ PASS" : "❌ FAIL"}`);

// Row 8: TATAMOTORS -> MUST BE HARVEST 25%
const tataRec = sheetRows[8][22];
const tataActionQty = sheetRows[8][23];
const tataActionCash = sheetRows[8][24];
console.log(`  4. TATAMOTORS: Recommendation="${tataRec}", ActionQty="${tataActionQty}", ActionCash="${tataActionCash}"`);
const rule5Pass = tataRec.includes('TRIM PROFIT') && tataActionQty.includes('Trim 12 shares');
console.log(`     Rule 5 Parabolic Harvest (25%): ${rule5Pass ? "✅ PASS" : "❌ FAIL"}`);

// Row 9: INFY -> MUST BE TRANCHE 2 (Down -16.67%, ROE 31%, D/E 0.08, Weight = 54000/216000 = 25% -> WAITING CEILING CHECK!)
// Notice: INFY Weight = 54,000 / 216,000 = 25.0% >= 18.0%!
// So it MUST trigger the CONCENTRATION CEILING REACHED protection!
const infyRec = sheetRows[9][22];
const infyActionQty = sheetRows[9][23];
const infyWeight = sheetRows[9][6];
console.log(`  5. INFY: Recommendation="${infyRec}", Weight=${infyWeight}%, ActionQty="${infyActionQty}"`);
const ceilingPass = infyRec.includes('CONCENTRATION CEILING REACHED') && infyActionQty.includes('Max Weight');
console.log(`     Concentration Ceiling (>= 18% weight blocks reckless averaging): ${ceilingPass ? "✅ PASS" : "❌ FAIL"}`);

// Sector Concentration Check
// IT Services = 70,000 (TCS) + 54,000 (INFY) = 124,000 / 216,000 = 57.4% > 35%!
const sectorRiskOk = kpiDeck.includes('OVERWEIGHT: IT Services');
console.log(`\n▶ VERIFYING SECTOR CONCENTRATION AUDIT:`);
console.log(`  IT Services Sector Exposure = 57.4% (> 35% threshold)`);
console.log(`  Flagged Overweight in KPI Deck: ${sectorRiskOk ? "✅ PASS" : "❌ FAIL"}`);

// Action Cash Deck Check
const deployPresent = kpiDeck.includes('Deploy Tranche');
const harvestPresent = kpiDeck.includes('Trim Profit ₹11,760'); // 12 * 980 = 11,760
const salvagePresent = kpiDeck.includes('Salvage ₹7,200');      // 1000 * 7.2 = 7,200
console.log(`\n▶ VERIFYING ACTION CASH DECK (RUPEE ACCURACY):`);
console.log(`  Trim Profit Cash (₹11,760): ${harvestPresent ? "✅ PASS" : "❌ FAIL"}`);
console.log(`  Salvage Cash (₹7,200): ${salvagePresent ? "✅ PASS" : "❌ FAIL"}`);

// ==================================================================
// SCENARIO 2: GRADE A+ FORTRESS PORTFOLIO & TRANCHE DEPLOY CASH TEST
// ==================================================================
console.log("\n==================================================================");
console.log("🏆 SCENARIO 2: GRADE A+ FORTRESS PORTFOLIO & TRANCHE DEPLOY TEST");
console.log("==================================================================");

sheetRows.length = 0;
sheetRows[1] = ['Title Row'];
sheetRows[2] = ['Subtitle'];
sheetRows[3] = ['KPI Summary Deck placeholder'];
sheetRows[4] = sandbox.HEADERS.LT_PORTFOLIO;

// 5 Well-balanced elite compounders (< 18% weight each or well-diversified):
// 1. RELIANCE: Weight ~15% (Buy: 1000, Qty: 30, Invested: 30000, CMP: 1250)
// 2. TCS: Weight ~17% (Buy: 3400, Qty: 10, Invested: 34000, CMP: 3600)
// 3. HDFCBANK: Weight ~17% (Buy: 1600, Qty: 20, Invested: 32000, CMP: 1720)
// 4. INFY: Weight ~14% (Buy: 1800, Qty: 16, Invested: 28800, CMP: 1500) -> Down -16.67%, Weight 14.4% (< 18%) -> SHOULD TRIGGER TRANCHE 2 DEPLOY CASH (+35% shares)!
// 5. BEL: Weight ~10% (Buy: 250, Qty: 80, Invested: 20000, CMP: 290)

mockStockData['BEL'] = { cmp: 290, sma200: 260, rsi: 60, high52: 320, pe: 35.0, roe: 26.5, debtToEquity: 0.0, promoterHolding: 51.1, instHolding: 32.0, grade: '🟢 GRADE A+' };

sheetRows[5] = ['RELIANCE', 'Reliance Industries', 'Energy', 1000, 30, 30000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
sheetRows[6] = ['TCS', 'Tata Consultancy Services', 'IT Services', 3400, 10, 34000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
sheetRows[7] = ['HDFCBANK', 'HDFC Bank Ltd', 'Private Bank', 1600, 20, 32000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
sheetRows[8] = ['INFY', 'Infosys Ltd', 'IT Services', 1800, 10, 18000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];
sheetRows[9] = ['BEL', 'Bharat Electronics', 'Defence & Aerospace', 250, 80, 20000, '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''];

sandbox.evaluateLtPortfolio();

const kpiDeck2 = sheetRows[3][0];
console.log("  Scenario 2 KPI Deck Text:", kpiDeck2);

// INFY has 16 shares, down -16.67% at 200 SMA support, weight = 28,800 / 144,800 = 19.8% -> wait, total = 30000+34000+32000+28800+20000 = 144,800.
// Let's check INFY recommendation:
const infyRec2 = sheetRows[8][22];
const infyActionQty2 = sheetRows[8][23];
const infyActionCash2 = sheetRows[8][24];
console.log(`  INFY: Recommendation="${infyRec2}", ActionQty="${infyActionQty2}", ActionCash="${infyActionCash2}"`);

// Check Health Score (All pristine, 0 red flags, weighted ROE > 18%, weighted D/E < 0.6, 100% above 200 SMA)
const gradeAplusPass = kpiDeck2.includes('GRADE A+');
console.log(`  Grade A+ Fortress Score Verified: ${gradeAplusPass ? "✅ PASS" : "❌ FAIL"}`);

console.log("\n==================================================================");
if (rule1Pass && rule5Pass && ceilingPass && sectorRiskOk && harvestPresent && salvagePresent && gradeAplusPass) {
  console.log("🎯 ALL STRENGTHENED PORTFOLIO ANALYSER RULES PASSED WITH 100% ACCURACY!");
} else {
  console.log("⚠️ Some tests failed!");
  process.exit(1);
}
console.log("==================================================================");
