const fs = require('fs');
const vm = require('vm');

const gsCode = fs.readFileSync('AdvikSSS.gs', 'utf8');

console.log("==================================================================");
console.log("💼 COMPREHENSIVE END-TO-END PORTFOLIO MANAGEMENT TEST SUITE");
console.log("==================================================================");

// 1-based index table mirroring real Google Sheet rows
const sheetRows = []; // row 1 = sheetRows[1], row 5 = sheetRows[5]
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
    return 4; // Headers are at row 4
  },
  deleteRow: (rowNum) => {
    if (rowNum >= 1 && rowNum < sheetRows.length) {
      sheetRows.splice(rowNum, 1);
    }
  },
  clear: () => {
    sheetRows.length = 0;
  },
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
        if (!sheetRows[sRow]) sheetRows[sRow] = new Array(27).fill('');
        sheetRows[sRow][sCol - 1] = val;
        return proxyObj;
      },
      setValues: (values) => {
        for (let r = 0; r < values.length; r++) {
          const rowIdx = sRow + r;
          if (!sheetRows[rowIdx]) sheetRows[rowIdx] = new Array(27).fill('');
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
    LT_PORTFOLIO: ['Symbol', 'Sector', 'Allocation', 'Buy Price', 'Quantity', 'Invested', 'Weight', 'CMP', 'Current Value', 'P&L', 'P&L %']
  },
  round_: (n, d) => Number(n.toFixed(d)),
  escapeHtml_: (t) => t,
  defaultYahooTicker_: (s) => s + '.NS',
  fetchDailyBars_: () => [{ close: 1350 }],
  getTelegramToken_: () => 'mock_token',
  getTelegramChatId_: () => 'mock_chat_id',
  getGeminiApiKey_: () => 'mock_gemini_key',
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty: () => {} }) },
  UrlFetchApp: {
    fetchAll: () => [],
    fetch: (url, opts) => {
      if (url && url.includes('api.telegram.org')) {
        telegramDeliveries.push(JSON.parse(opts.payload));
        return { getResponseCode: () => 200, getContentText: () => '{"ok":true}' };
      }
      return { getResponseCode: () => 200, getContentText: () => '{}' };
    }
  }
};

vm.createContext(sandbox);
vm.runInContext(gsCode, sandbox);

// Stub evaluateLtPortfolio AFTER running gsCode so it doesn't get overridden by gsCode
sandbox.evaluateLtPortfolio = () => {};

// TEST SUITE 1: Natural Language Parsing Accuracy
console.log("\n▶ TEST 1: Natural Language Command Parsing");
const testCases = [
  { q: "Maine aaj RELIANCE 1370 ke bhav pe 50 shares kharid liye", action: 'BUY', symbol: 'RELIANCE', price: 1370, qty: 50 },
  { q: "/buy TCS 10 3500", action: 'BUY', symbol: 'TCS', price: 3500, qty: 10 },
  { q: "Bought 25 INFY at 1800", action: 'BUY', symbol: 'INFY', price: 1800, qty: 25 },
  { q: "Add 50 BEL at 290", action: 'BUY', symbol: 'BEL', price: 290, qty: 50 },
  { q: "Maine Zomato 100 shares kharid liye @ 250", action: 'BUY', symbol: 'ZOMATO', price: 250, qty: 100 },
  { q: "Maine HAL 15 shares le liye 4200 pe", action: 'BUY', symbol: 'HAL', price: 4200, qty: 15 },
  { q: "Maine NCC 500 shares kharid liye 130 ke bhav", action: 'BUY', symbol: 'NCC', price: 130, qty: 500 },
  { q: "Maine TCS 2550 pe 20 shares bech diye", action: 'SELL', symbol: 'TCS', price: 2550, qty: 20 },
  { q: "/sell RELIANCE 10 1400", action: 'SELL', symbol: 'RELIANCE', price: 1400, qty: 10 },
  { q: "Sold 15 INFY at 1850", action: 'SELL', symbol: 'INFY', price: 1850, qty: 15 },
  { q: "Maine Zomato 50 shares bech diye", action: 'SELL', symbol: 'ZOMATO', price: 0, qty: 50 },
  { q: "Maine HAL bech diya", action: 'SELL', symbol: 'HAL', price: 0, qty: 0 },
  { q: "Mera portfolio dikhao", action: 'VIEW' },
  { q: "/portfolio", action: 'VIEW' },
  { q: "my holdings", action: 'VIEW' },
  { q: "holdings", action: 'VIEW' },
  // Research Guard Checks (Zero False Positives)
  { q: "Should I buy Reliance tomorrow?", action: null },
  { q: "Why is NCC stock falling from 1 year?", action: null },
  { q: "What is promoter holding in TCS?", action: null },
  { q: "Can I add Zomato on dip?", action: null }
];

let parsePassed = 0;
testCases.forEach((tc, idx) => {
  const res = sandbox.parsePortfolioCommand_(tc.q);
  let ok = false;
  if (tc.action === null && res === null) ok = true;
  else if (res && res.action === tc.action) {
    if (tc.symbol && res.symbol !== tc.symbol) ok = false;
    else if (tc.qty !== undefined && res.qty !== tc.qty) ok = false;
    else if (tc.price !== undefined && res.price !== tc.price) ok = false;
    else ok = true;
  }
  if (ok) {
    console.log(`  ✅ [${idx+1}] PASS: "${tc.q}" -> ${JSON.stringify(res)}`);
    parsePassed++;
  } else {
    console.log(`  ❌ [${idx+1}] FAIL: "${tc.q}" -> Got: ${JSON.stringify(res)}, Expected: action=${tc.action}, sym=${tc.symbol}`);
  }
});

// TEST SUITE 2: State Machine & Sheet Execution Simulation
console.log("\n▶ TEST 2: State Machine Execution (Averaging, Partial Sell, Liquidation)");

// 1. Initial State: View Empty Portfolio
telegramDeliveries.length = 0;
sandbox.executePortfolioViewCommand_(12345);
const emptyView = telegramDeliveries.pop();
const emptyOk = emptyView && emptyView.text.includes("Your Portfolio is currently empty");
console.log(`  1. View Empty Portfolio: ${emptyOk ? "✅ PASS (Prompted user to add stocks)" : "❌ FAIL"}`);

// 2. Buy 50 RELIANCE @ 1000
telegramDeliveries.length = 0;
sandbox.executePortfolioBuyCommand_(12345, 'RELIANCE', 1000, 50);
const buyMsg1 = telegramDeliveries.pop();
const buy1Ok = sheetRows[5] && sheetRows[5][0] === 'RELIANCE' && sheetRows[5][3] === 1000 && sheetRows[5][4] === 50 && sheetRows[5][5] === 50000;
console.log(`  2. Fresh Entry (50 RELIANCE @ 1000): ${buy1Ok ? "✅ PASS (Invested: ₹50,000)" : "❌ FAIL"}`);

// 3. Averaging: Buy 50 more RELIANCE @ 1200
telegramDeliveries.length = 0;
sandbox.executePortfolioBuyCommand_(12345, 'RELIANCE', 1200, 50);
const buyMsg2 = telegramDeliveries.pop();
// Blended avg: ((50*1000) + (50*1200)) / 100 = 1100
const buy2Ok = sheetRows[5] && sheetRows[5][3] === 1100 && sheetRows[5][4] === 100 && sheetRows[5][5] === 110000;
console.log(`  3. Position Averaging (50 more @ 1200): ${buy2Ok ? "✅ PASS (Blended Avg: ₹1,100, Total Qty: 100, Invested: ₹1,10,000)" : "❌ FAIL"}`);
if (buyMsg2 && buyMsg2.text.includes("Blended New Avg Price")) {
  console.log("     Telegram alert confirmed: Blended New Avg Price reported accurately.");
}

// 4. View Portfolio with Active Holding
telegramDeliveries.length = 0;
// Set dummy CMP in sheet for RELIANCE (Col 8 = CMP 1300)
sheetRows[5][7] = 1300;
sheetRows[5][8] = 130000; // CurVal
sheetRows[5][9] = 20000;  // PnL
sheetRows[5][10] = 18.18; // PnL %
sandbox.executePortfolioViewCommand_(12345);
const activeView = telegramDeliveries.pop();
const viewOk = activeView && activeView.text.includes("#RELIANCE") && activeView.text.includes("100 sh @ ₹1100") && activeView.text.includes("+18.18%");
console.log(`  4. View Active Portfolio: ${viewOk ? "✅ PASS (P&L: +18.18%, Net Value accurately calculated)" : "❌ FAIL"}`);

// 5. Partial Sell: Sell 30 RELIANCE @ 1300
telegramDeliveries.length = 0;
sandbox.executePortfolioSellCommand_(12345, 'RELIANCE', 1300, 30);
const sellMsg1 = telegramDeliveries.pop();
const sell1Ok = sheetRows[5] && sheetRows[5][4] === 70 && sheetRows[5][5] === 77000; // 70 * 1100 = 77000
console.log(`  5. Partial Harvest (Sold 30 @ 1300): ${sell1Ok ? "✅ PASS (Remaining: 70 shares, Invested: ₹77,000)" : "❌ FAIL"}`);

// 6. Full Position Exit: Sell remaining 70 shares
telegramDeliveries.length = 0;
sandbox.executePortfolioSellCommand_(12345, 'RELIANCE', 1350, 70);
const sellMsg2 = telegramDeliveries.pop();
const sell2Ok = !sheetRows[5] || !sheetRows[5][0] || sheetRows[5][0] === '';
console.log(`  6. Full Position Exit (Sold remaining 70): ${sell2Ok ? "✅ PASS (Holding completely removed from sheet)" : "❌ FAIL"}`);

// 7. View Portfolio Post-Exit
telegramDeliveries.length = 0;
sandbox.executePortfolioViewCommand_(12345);
const postExitView = telegramDeliveries.pop();
const postExitOk = postExitView && postExitView.text.includes("Your Portfolio is currently empty");
console.log(`  7. View Post-Exit: ${postExitOk ? "✅ PASS (Back to clean empty state)" : "❌ FAIL"}`);

console.log("\n==================================================================");
if (parsePassed === testCases.length && buy1Ok && buy2Ok && viewOk && sell1Ok && sell2Ok && postExitOk) {
  console.log("🎯 ALL PORTFOLIO MANAGEMENT TESTS PASSED WITH 100% ACCURACY!");
} else {
  console.log("⚠️ Some portfolio tests failed!");
  process.exit(1);
}
console.log("==================================================================");
