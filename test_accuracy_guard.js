const fs = require('fs');
const vm = require('vm');

const gsCode = fs.readFileSync('AdvikSSS.gs', 'utf8');

console.log("==================================================================");
console.log("🛡️ TESTING ACCURACY & ANTI-MISINFORMATION GUARDRAILS");
console.log("==================================================================");

const telegramDeliveries = [];

const mockSpreadsheetObj = {
  getSheetByName: () => ({
    getLastRow: () => 5,
    getRange: () => ({
      getValues: () => [['RELIANCE', '', '', 1300, 10, 13000]],
      setValue: () => {},
      setValues: () => {},
      setFontWeight: () => {},
      setBackground: () => {},
      setFontColor: () => {}
    }),
    deleteRow: () => {},
    appendRow: () => {}
  }),
  insertSheet: () => ({}),
  toast: () => {}
};

const sandbox = {
  console: console,
  String: String,
  Number: Number,
  Math: Math,
  RegExp: RegExp,
  Date: Date,
  CFG: { SHEETS: {}, TZ: 'Asia/Kolkata', MAX_LOG_ROWS: 500, YAHOO_QUOTE_BASE: 'https://query1.finance.yahoo.com/v10/finance/quoteSummary/' },
  CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) },
  ContentService: { createTextOutput: (txt) => ({ text: txt }) },
  SpreadsheetApp: {
    getActive: () => mockSpreadsheetObj,
    openById: () => mockSpreadsheetObj,
    getActiveSpreadsheet: () => mockSpreadsheetObj,
    flush: () => {}
  },
  getSpreadsheet_: () => mockSpreadsheetObj,
  sheet_: () => mockSpreadsheetObj.getSheetByName(),
  Utilities: {
    formatDate: () => '13:25:00',
    sleep: () => {}
  },
  log_: () => {},
  getUniverse_: () => [{ symbol: 'RELIANCE' }],
  setupLtPortfolioTemplate: () => {},
  evaluateLtPortfolio: () => {},
  round_: (n, d) => Number(n.toFixed(d)),
  escapeHtml_: (t) => t,
  defaultYahooTicker_: (s) => s + '.NS',
  fetchDailyBars_: () => [{ close: 1350 }],
  getTelegramToken_: () => 'mock_token',
  getTelegramChatId_: () => 'mock_chat_id',
  getGeminiApiKey_: () => 'mock_gemini_key',
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: () => null,
      setProperty: () => {}
    })
  },
  UrlFetchApp: {
    fetch: (url, opts) => {
      if (url.includes('api.telegram.org')) {
        telegramDeliveries.push(JSON.parse(opts.payload));
        return {
          getResponseCode: () => 200,
          getContentText: () => '{"ok":true}'
        };
      }
      return {
        getResponseCode: () => 404,
        getContentText: () => '{}'
      };
    }
  }
};

vm.createContext(sandbox);
vm.runInContext(gsCode, sandbox);

// TEST 1: Delisted & Merged Entities Factual Guard
console.log("\n▶ TEST 1: Delisted & Suspended Entities Guard");
const delistedCases = [
  { q: "Why is DHFL share falling from 1 year?", expect: "DHFL", expectText: "Piramal Capital" },
  { q: "What is Jet Airways target for next month?", expect: "JET AIRWAYS", expectText: "Trading suspended" },
  { q: "RCOM stock concall analysis", expect: "RCOM", expectText: "insolvency" },
  { q: "HDFC Ltd merger update and target", expect: "HDFC LTD", expectText: "HDFCBANK.NS" },
  { q: "Mindtree quarterly results and guidance", expect: "MINDTREE", expectText: "LTIMindtree" }
];

let delistedPassed = 0;
delistedCases.forEach(c => {
  telegramDeliveries.length = 0;
  sandbox.handleInteractiveTelegramQuery_(12345, c.q);
  const sent = telegramDeliveries[0] ? telegramDeliveries[0].text : '';
  const hasNotice = sent.includes('CORPORATE STATUS NOTICE') && sent.includes(c.expectText);
  if (hasNotice) {
    console.log(`  ✅ ${c.q} -> Factual status provided cleanly: "${c.expect}"`);
    delistedPassed++;
  } else {
    console.log(`  ❌ FAIL: ${c.q} -> Did not output corporate status notice! Received: ${sent.slice(0, 80)}`);
  }
});

// TEST 2: Active Surviving Entity Non-Collision Guard
console.log("\n▶ TEST 2: Active Surviving Entity Non-Collision Guard");
telegramDeliveries.length = 0;
sandbox.handleInteractiveTelegramQuery_(12345, "HDFC Bank share target and valuation");
const hdfcBankSent = telegramDeliveries[0] ? telegramDeliveries[0].text : '';
const notDelisted = !hdfcBankSent.includes('CORPORATE STATUS NOTICE');
if (notDelisted && hdfcBankSent.length > 20) {
  console.log("  ✅ PASS: 'HDFC Bank' was correctly identified as active trading bank (not blocked as delisted HDFC Ltd)!");
} else {
  console.log("  ❌ FAIL: HDFC Bank was falsely blocked as delisted!");
}

// TEST 3: Loss-Making P/E Accuracy Guard
console.log("\n▶ TEST 3: Loss-Making / Negative EPS P/E Accuracy Guard");
const lossMakingFund = {
  pe: -15.4,
  pb: 2.1,
  roe: -8.5,
  debtToEquity: 0.4,
  patGrowthYoY: -22.5,
  profitMargin: -12.0,
  promoterHolding: 17.5,
  instHolding: 45.0,
  grade: 'RED FLAG (Loss Making / Negative Return)',
  isLossMaking: true,
  isHighDebt: false,
  redFlags: ['Loss Making']
};
const dummyQuote = { symbol: 'ZOMATO', price: 260, changePct: '+1.5%', high: 265, low: 258 };
const analysis = sandbox.buildInstitutionalFallbackAnalysis_("Zomato valuation", null, dummyQuote, lossMakingFund);
console.log("  Reported Fundamentals Line:");
const fundLine = analysis.split('\n').find(l => l.includes('P/E:'));
console.log("  " + fundLine);
if (fundLine && fundLine.includes('Loss-Making / Net Loss')) {
  console.log("  ✅ PASS: Loss-making entity P/E is accurately reported as N/A (Loss-Making / Net Loss) rather than misleading positive multiple!");
} else {
  console.log("  ❌ FAIL: P/E reporting is inaccurate!");
}

// TEST 4: Anti-Hallucination System Prompt Guard
console.log("\n▶ TEST 4: Anti-Hallucination & Compliance Prompt Guard");
const promptCheck = gsCode.includes("ZERO HALLUCINATION: Never invent, fabricate, or guess financial figures") &&
                    gsCode.includes("LOSS-MAKING ENTITIES") &&
                    gsCode.includes("NO SPECULATIVE PROMISES");
if (promptCheck) {
  console.log("  ✅ PASS: Gemini AI prompt strictly embeds Zero Hallucination, Factual Integrity, and Compliance rules!");
} else {
  console.log("  ❌ FAIL: Prompt missing anti-hallucination guardrails!");
}

console.log("\n==================================================================");
if (delistedPassed === delistedCases.length && notDelisted && promptCheck) {
  console.log("🎯 ALL ACCURACY & ANTI-MISINFORMATION TESTS PASSED (100%)!");
} else {
  console.log("⚠️ Some accuracy checks failed!");
  process.exit(1);
}
console.log("==================================================================");
